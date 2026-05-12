import {inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {get, HttpErrors, param, post, requestBody, response} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {SecurityBindings, UserProfile} from '@loopback/security';
import {BatchRouteProgress} from '../models';
import {
  BatchRouteProgressRepository,
  BatchRepository,
  EnquiryItemRepository,
  FinishRouteRepository,
  ProcessRouteRepository,
  UserManagementRepository,
} from '../repositories';
import {DeliveryStatusService} from '../services/delivery-status.service';

type RouteKind = 'process' | 'finish';

function parseRouteIds(raw: unknown): number[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) return raw.map((x) => Number(x)).filter((x) => !Number.isNaN(x));
  if (typeof raw === 'string') {
    try {
      const j = JSON.parse(raw);
      return Array.isArray(j) ? j.map((x: unknown) => Number(x)).filter((x: number) => !Number.isNaN(x)) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizeRouteName(name: string): string {
  return String(name || '')
    .trim()
    .toLowerCase();
}

export type WorkflowStepDef = {
  stepSequence: number;
  routeKind: RouteKind;
  routeId: number;
};

function buildWorkflowSteps(processIds: number[], finishIds: number[]): WorkflowStepDef[] {
  const steps: WorkflowStepDef[] = [];
  let seq = 0;
  for (const routeId of processIds) {
    steps.push({stepSequence: seq++, routeKind: 'process', routeId});
  }
  for (const routeId of finishIds) {
    steps.push({stepSequence: seq++, routeKind: 'finish', routeId});
  }
  return steps;
}

function parseOptionalNumber(v: unknown): number | undefined {
  if (v === '' || v === null || v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function parseOptionalBool(v: unknown): boolean | undefined {
  if (v === '' || v === null || v === undefined) return undefined;
  if (typeof v === 'boolean') return v;
  if (v === 'yes' || v === 'true' || v === '1') return true;
  if (v === 'no' || v === 'false' || v === '0') return false;
  return undefined;
}

@authenticate('jwt')
export class BatchRouteProgressController {
  constructor(
    @repository(BatchRouteProgressRepository)
    public batchRouteProgressRepository: BatchRouteProgressRepository,
    @repository(BatchRepository)
    public batchRepository: BatchRepository,
    @repository(EnquiryItemRepository)
    public enquiryItemRepository: EnquiryItemRepository,
    @repository(ProcessRouteRepository)
    public processRouteRepository: ProcessRouteRepository,
    @repository(FinishRouteRepository)
    public finishRouteRepository: FinishRouteRepository,
    @repository(UserManagementRepository)
    public userManagementRepository: UserManagementRepository,
    @inject('services.DeliveryStatusService')
    private readonly deliveryStatusService: DeliveryStatusService,
  ) {}

  private async routeDisplayName(kind: RouteKind, routeId: number): Promise<string> {
    if (kind === 'process') {
      const r = await this.processRouteRepository.findById(routeId);
      return r.routeName || '';
    }
    const r = await this.finishRouteRepository.findById(routeId);
    return r.routeName || '';
  }

  private isStepUnlocked(stepSequence: number, bySeq: Map<number, {status: string}>): boolean {
    if (stepSequence <= 0) return true;
    const prev = bySeq.get(stepSequence - 1);
    return prev?.status === 'completed';
  }

  @get('/api/batches/{batchInternalId}/route-progress')
  @response(200, {
    description: 'Batch route progress rows with attended-by names',
  })
  async listByBatch(
    @param.path.number('batchInternalId') batchInternalId: number,
  ): Promise<{progress: Record<string, unknown>[]}> {
    await this.batchRepository.findById(batchInternalId);
    const rows = await this.batchRouteProgressRepository.find({
      where: {batchInternalId},
      order: ['stepSequence ASC'],
    });
    const userIds = [
      ...new Set(rows.map((r) => r.attendedByUserId).filter((x): x is number => x != null)),
    ];
    const users =
      userIds.length > 0
        ? await this.userManagementRepository.find({where: {id: {inq: userIds}}})
        : [];
    const userMap = new Map(users.map((u) => [u.id!, u.username]));
    return {
      progress: rows.map((r) => ({
        ...r,
        attendedByUsername: r.attendedByUserId != null ? userMap.get(r.attendedByUserId) ?? null : null,
      })),
    };
  }

  @post('/api/batches/{batchInternalId}/route-progress')
  @response(200, {
    description: 'Upsert route progress (save draft or complete)',
  })
  async upsert(
    @param.path.number('batchInternalId') batchInternalId: number,
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['action', 'routeKind', 'routeId', 'stepSequence', 'enquiryId', 'enquiryItemId'],
            properties: {
              action: {type: 'string', enum: ['save', 'complete']},
              routeKind: {type: 'string', enum: ['process', 'finish']},
              routeId: {type: 'number'},
              stepSequence: {type: 'number'},
              enquiryId: {type: 'number'},
              enquiryItemId: {type: 'number'},
              quotationOrderId: {type: 'number'},
              enquiryItemSavedMlrId: {type: 'number'},
              inWeight: {},
              outWeight: {},
              processStartTime: {type: 'string'},
              processEndTime: {type: 'string'},
              attendedByUserId: {type: 'number'},
              mrsMatch: {},
              additionalDyesColor: {},
              ghsAchievable: {},
            },
          },
        },
      },
    })
    body: Record<string, unknown>,
    @inject(SecurityBindings.USER, {optional: true}) currentUser?: UserProfile,
  ): Promise<BatchRouteProgress> {
    const action = body.action === 'complete' ? 'complete' : 'save';
    const routeKind = body.routeKind === 'finish' ? 'finish' : 'process';
    const routeId = Number(body.routeId);
    const stepSequence = Number(body.stepSequence);
    const enquiryId = Number(body.enquiryId);
    const enquiryItemId = Number(body.enquiryItemId);

    if (!Number.isFinite(routeId) || !Number.isFinite(stepSequence)) {
      throw new HttpErrors.BadRequest('Invalid route or step');
    }

    const batch = await this.batchRepository.findById(batchInternalId);
    if (batch.enquiryItemId !== enquiryItemId) {
      throw new HttpErrors.BadRequest('Batch does not match enquiry line');
    }

    const enquiryItem = await this.enquiryItemRepository.findById(enquiryItemId);
    if (enquiryItem.enquiryId !== enquiryId) {
      throw new HttpErrors.BadRequest('Enquiry line mismatch');
    }

    const steps = buildWorkflowSteps(
      parseRouteIds(enquiryItem.processRouteIds),
      parseRouteIds(enquiryItem.finishRouteIds),
    );
    const stepDef = steps.find(
      (s) => s.stepSequence === stepSequence && s.routeKind === routeKind && s.routeId === routeId,
    );
    if (!stepDef) {
      throw new HttpErrors.BadRequest('Route step not found on this enquiry line');
    }

    const allRows = await this.batchRouteProgressRepository.find({
      where: {batchInternalId},
    });
    const bySeq = new Map(allRows.map((r) => [r.stepSequence, r]));

    const existing =
      routeKind === 'process'
        ? await this.batchRouteProgressRepository.findOne({
            where: {batchInternalId, routeKind: 'process', processRouteId: routeId},
          })
        : await this.batchRouteProgressRepository.findOne({
            where: {batchInternalId, routeKind: 'finish', finishRouteId: routeId},
          });

    if (existing?.status === 'completed') {
      throw new HttpErrors.BadRequest('Route already completed; use view only');
    }

    if (!this.isStepUnlocked(stepSequence, bySeq as Map<number, {status: string}>)) {
      throw new HttpErrors.BadRequest('This route is locked until the previous step is completed');
    }

    const routeName = await this.routeDisplayName(routeKind, routeId);
    const rn = normalizeRouteName(routeName);

    const inWeight = parseOptionalNumber(body.inWeight);
    const outWeight = parseOptionalNumber(body.outWeight);
    const attendedByUserId = parseOptionalNumber(body.attendedByUserId);
    const processStartTime =
      typeof body.processStartTime === 'string' && body.processStartTime.trim() !== ''
        ? new Date(body.processStartTime).toISOString()
        : undefined;
    const processEndTime =
      typeof body.processEndTime === 'string' && body.processEndTime.trim() !== ''
        ? new Date(body.processEndTime).toISOString()
        : undefined;

    const mrsMatch = parseOptionalBool(body.mrsMatch);
    const additionalDyesColor = parseOptionalBool(body.additionalDyesColor);
    const ghsAchievable = parseOptionalBool(body.ghsAchievable);

    const quotationOrderId = parseOptionalNumber(body.quotationOrderId);
    const enquiryItemSavedMlrId = parseOptionalNumber(body.enquiryItemSavedMlrId);

    const merge = {
      batchInternalId,
      enquiryId,
      enquiryItemId,
      quotationOrderId: quotationOrderId ?? existing?.quotationOrderId,
      enquiryItemSavedMlrId: enquiryItemSavedMlrId ?? existing?.enquiryItemSavedMlrId,
      routeKind,
      processRouteId: routeKind === 'process' ? routeId : undefined,
      finishRouteId: routeKind === 'finish' ? routeId : undefined,
      stepSequence,
      inWeight: inWeight ?? existing?.inWeight,
      outWeight: outWeight ?? existing?.outWeight,
      processStartTime: processStartTime ?? existing?.processStartTime,
      processEndTime: processEndTime ?? existing?.processEndTime,
      attendedByUserId: attendedByUserId ?? existing?.attendedByUserId,
      mrsMatch: mrsMatch !== undefined ? mrsMatch : existing?.mrsMatch,
      additionalDyesColor:
        additionalDyesColor !== undefined ? additionalDyesColor : existing?.additionalDyesColor,
      ghsAchievable: ghsAchievable !== undefined ? ghsAchievable : existing?.ghsAchievable,
      updatedAt: new Date().toISOString(),
    };

    if (action === 'save') {
      if (existing?.id != null) {
        await this.batchRouteProgressRepository.updateById(existing.id, {
          ...merge,
          status: 'in_progress',
        });
        return this.batchRouteProgressRepository.findById(existing.id);
      }
      const created = await this.batchRouteProgressRepository.create({
        ...merge,
        status: 'in_progress',
        createdAt: new Date().toISOString(),
      });
      return this.batchRouteProgressRepository.findById(created.id!);
    }

    // complete
    const wIn = merge.inWeight;
    const wOut = merge.outWeight;
    const start = merge.processStartTime;
    const end = merge.processEndTime;
    const att = merge.attendedByUserId;

    if (wIn == null || wOut == null || !start || !end || att == null) {
      throw new HttpErrors.BadRequest('All mandatory fields are required to complete this route');
    }
    if (wIn <= 0 || wOut <= 0) {
      throw new HttpErrors.BadRequest('In weight and out weight must be greater than zero');
    }
    const t0 = new Date(start).getTime();
    const t1 = new Date(end).getTime();
    if (!Number.isFinite(t0) || !Number.isFinite(t1) || t1 <= t0) {
      throw new HttpErrors.BadRequest('Process end time must be after start time');
    }

    try {
      await this.userManagementRepository.findById(att);
    } catch {
      throw new HttpErrors.BadRequest('Invalid attended-by user');
    }

    if (rn === normalizeRouteName('Dyeing')) {
      if (merge.mrsMatch === undefined || merge.additionalDyesColor === undefined) {
        throw new HttpErrors.BadRequest('MRS Match and Additional Dyes Color are required for Dyeing');
      }
    }
    if (rn === normalizeRouteName('Compacting')) {
      if (merge.ghsAchievable === undefined) {
        throw new HttpErrors.BadRequest('GHS Achievable is required for Compacting');
      }
    }

    let completed: BatchRouteProgress;
    if (existing?.id) {
      await this.batchRouteProgressRepository.updateById(existing.id, {
        ...merge,
        status: 'completed',
      });
      completed = await this.batchRouteProgressRepository.findById(existing.id);
    } else {
      const created = await this.batchRouteProgressRepository.create({
        ...merge,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      completed = await this.batchRouteProgressRepository.findById(created.id!);
    }

    // Centralized delivery cascade: this stage completion may flip the batch
    // → Delivered, the parent enquiry-item → status 11, and the enquiry header
    // → status 11. The service is idempotent and best-effort.
    try {
      const changedBy =
        currentUser?.username || currentUser?.name || 'system';
      await this.deliveryStatusService.cascade(
        batchInternalId,
        enquiryItemId,
        enquiryId,
        changedBy,
      );
    } catch (err) {
      // Cascade failures must never break the stage completion the user just
      // performed. Surface them in the server log only.
      console.error('Delivery cascade failed:', err);
    }

    return completed;
  }
}
