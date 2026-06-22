import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {
  BatchRepository,
  BatchRouteProgressRepository,
  EnquiryItemRepository,
  MachineMasterRepository,
} from '../repositories';

function parseRouteIds(raw: unknown): number[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) {
    return raw.map(x => Number(x)).filter(x => !Number.isNaN(x));
  }
  if (typeof raw === 'string') {
    try {
      const j = JSON.parse(raw);
      return Array.isArray(j)
        ? j.map((x: unknown) => Number(x)).filter((x: number) => !Number.isNaN(x))
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

function hoursFromProgress(
  rows: Array<{processStartTime?: string; processEndTime?: string}>,
): number {
  let totalMs = 0;
  for (const r of rows) {
    if (r.processStartTime && r.processEndTime) {
      const start = new Date(r.processStartTime).getTime();
      const end = new Date(r.processEndTime).getTime();
      if (end > start) totalMs += end - start;
    }
  }
  return Math.round((totalMs / (1000 * 60 * 60)) * 100) / 100;
}

export type BatchSummaryRow = {
  id: number;
  batchId: string;
  enquiryId?: number;
  enquiryItemId: number;
  quantity: number;
  status: string;
  displayStatus: 'Pending' | 'In Progress' | 'Production Complete' | 'Ready for Delivery' | 'Delivered';
  deliveryChallanNo?: string;
  machineMasterId?: number;
  machineCode?: string;
  machineName?: string;
  runHours: number;
  routesCompleted: number;
  routesTotal: number;
  canMoveToDelivery: boolean;
  createdAt?: string;
};

@injectable({scope: BindingScope.TRANSIENT})
export class BatchProductionService {
  constructor(
    @repository(BatchRepository)
    private batchRepository: BatchRepository,
    @repository(BatchRouteProgressRepository)
    private batchRouteProgressRepository: BatchRouteProgressRepository,
    @repository(EnquiryItemRepository)
    private enquiryItemRepository: EnquiryItemRepository,
    @repository(MachineMasterRepository)
    private machineMasterRepository: MachineMasterRepository,
  ) {}

  private deriveDisplayStatus(
    storedStatus: string,
    routesCompleted: number,
    routesTotal: number,
    anyStarted: boolean,
  ): BatchSummaryRow['displayStatus'] {
    const s = storedStatus.trim().toLowerCase();
    if (s === 'delivered') return 'Delivered';
    if (s === 'ready for delivery') return 'Ready for Delivery';
    if (s === 'production complete') return 'Production Complete';
    if (routesTotal > 0 && routesCompleted >= routesTotal) return 'Production Complete';
    if (anyStarted || s === 'in progress') return 'In Progress';
    return 'Pending';
  }

  async summarizeBatch(batchInternalId: number): Promise<BatchSummaryRow> {
    const batch = await this.batchRepository.findById(batchInternalId);
    const item = await this.enquiryItemRepository.findById(batch.enquiryItemId);
    const procIds = parseRouteIds(item.processRouteIds);
    const finIds = parseRouteIds(item.finishRouteIds);
    const routesTotal = procIds.length + finIds.length;

    const progress = await this.batchRouteProgressRepository.find({
      where: {batchInternalId} as object,
    });
    const routesCompleted = progress.filter(p => p.status === 'completed').length;
    const anyStarted = progress.some(
      p => p.processStartTime || p.status === 'in_progress' || p.status === 'completed',
    );
    const runHours = hoursFromProgress(progress);
    const storedStatus = String(batch.status ?? 'Pending');
    const displayStatus = this.deriveDisplayStatus(
      storedStatus,
      routesCompleted,
      routesTotal,
      anyStarted,
    );

    let machineCode: string | undefined;
    let machineName: string | undefined;
    if (batch.machineMasterId) {
      try {
        const m = await this.machineMasterRepository.findById(batch.machineMasterId);
        machineCode = m.machineCode;
        machineName = m.machineName;
      } catch {
        /* ignore */
      }
    }

    return {
      id: batch.id!,
      batchId: batch.batchId,
      enquiryId: batch.enquiryId,
      enquiryItemId: batch.enquiryItemId,
      quantity: Number(batch.quantity ?? 0),
      status: storedStatus,
      displayStatus,
      deliveryChallanNo: batch.deliveryChallanNo,
      machineMasterId: batch.machineMasterId,
      machineCode,
      machineName,
      runHours,
      routesCompleted,
      routesTotal,
      canMoveToDelivery:
        displayStatus === 'Production Complete' &&
        storedStatus.toLowerCase() !== 'ready for delivery' &&
        storedStatus.toLowerCase() !== 'delivered',
      createdAt: batch.createdAt,
    };
  }

  async listSummariesForLine(enquiryItemId: number): Promise<BatchSummaryRow[]> {
    const batches = await this.batchRepository.find({
      where: {enquiryItemId} as object,
      order: ['id ASC'],
    });
    const out: BatchSummaryRow[] = [];
    for (const b of batches) {
      if (b.id) out.push(await this.summarizeBatch(b.id));
    }
    return out;
  }

  async listDeliveryQueue(filters?: {
    enquiryId?: number;
    enquiryItemId?: number;
  }): Promise<BatchSummaryRow[]> {
    const where: Record<string, unknown> = {};
    if (filters?.enquiryItemId) where.enquiryItemId = filters.enquiryItemId;
    if (filters?.enquiryId) where.enquiryId = filters.enquiryId;

    const batches = await this.batchRepository.find({
      where: Object.keys(where).length ? (where as object) : undefined,
      order: ['id DESC'],
    });

    const out: BatchSummaryRow[] = [];
    for (const b of batches) {
      if (!b.id) continue;
      const summary = await this.summarizeBatch(b.id);
      if (
        summary.displayStatus === 'Ready for Delivery' ||
        summary.displayStatus === 'Delivered' ||
        String(b.status ?? '').toLowerCase() === 'ready for delivery'
      ) {
        out.push(summary);
      }
    }
    return out;
  }

  async moveToDelivery(batchInternalId: number): Promise<BatchSummaryRow> {
    const summary = await this.summarizeBatch(batchInternalId);
    if (!summary.canMoveToDelivery && summary.displayStatus !== 'Production Complete') {
      throw new HttpErrors.BadRequest(
        'Complete all process and finish routes before moving to delivery',
      );
    }
    await this.batchRepository.updateById(batchInternalId, {
      status: 'Ready for Delivery',
      updatedAt: new Date().toISOString(),
    });
    return {...summary, status: 'Ready for Delivery', displayStatus: 'Ready for Delivery', canMoveToDelivery: false};
  }

  async markDelivered(batchInternalId: number): Promise<BatchSummaryRow> {
    const batch = await this.batchRepository.findById(batchInternalId);
    const st = String(batch.status ?? '').toLowerCase();
    if (st !== 'ready for delivery') {
      throw new HttpErrors.BadRequest('Batch must be Ready for Delivery first');
    }
    await this.batchRepository.updateById(batchInternalId, {
      status: 'Delivered',
      updatedAt: new Date().toISOString(),
    });
    return this.summarizeBatch(batchInternalId);
  }
}
