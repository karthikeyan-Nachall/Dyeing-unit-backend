import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {Batch, Lot, Order} from '../models';
import {
  BatchRepository,
  EnquiryItemRepository,
  LotRepository,
  MachineMasterRepository,
  OrderRepository,
  BatchRouteProgressRepository,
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

/** Statuses where the batch no longer occupies machine capacity. */
const MACHINE_RELEASED_STATUSES = new Set([
  'production complete',
  'ready for delivery',
  'delivered',
]);

function fabricNameMatches(a?: string | null, b?: string | null): boolean {
  const aa = (a ?? '').trim().toLowerCase();
  const bb = (b ?? '').trim().toLowerCase();
  if (!aa || !bb) return true;
  return aa === bb;
}

@injectable({scope: BindingScope.TRANSIENT})
export class BatchWorkflowService {
  constructor(
    @repository(BatchRepository)
    private batchRepository: BatchRepository,
    @repository(EnquiryItemRepository)
    private enquiryItemRepository: EnquiryItemRepository,
    @repository(LotRepository)
    private lotRepository: LotRepository,
    @repository(OrderRepository)
    private orderRepository: OrderRepository,
    @repository(MachineMasterRepository)
    private machineMasterRepository: MachineMasterRepository,
    @repository(BatchRouteProgressRepository)
    private batchRouteProgressRepository: BatchRouteProgressRepository,
  ) {}

  /** True while the batch is actively using (or reserved on) the machine. */
  private async batchHoldsMachineCapacity(batch: Batch): Promise<boolean> {
    const st = String(batch.status ?? 'Pending').trim().toLowerCase();
    if (MACHINE_RELEASED_STATUSES.has(st)) {
      return false;
    }

    if (!batch.id) {
      return true;
    }

    const item = await this.enquiryItemRepository.findById(batch.enquiryItemId);
    const procIds = parseRouteIds(item.processRouteIds);
    const finIds = parseRouteIds(item.finishRouteIds);
    const routesTotal = procIds.length + finIds.length;
    if (routesTotal === 0) {
      return true;
    }

    const progress = await this.batchRouteProgressRepository.find({
      where: {batchInternalId: batch.id} as object,
    });
    const routesCompleted = progress.filter(p => p.status === 'completed').length;
    return routesCompleted < routesTotal;
  }

  private async nextDeliveryChallanNo(): Promise<string> {
    const latest = await this.batchRepository.findOne({
      where: {deliveryChallanNo: {like: 'OUT-DC%'}} as object,
      order: ['id DESC'],
    });
    let nextNum = 10001;
    if (latest?.deliveryChallanNo) {
      const match = latest.deliveryChallanNo.match(/^OUT-DC(\d+)/);
      if (match?.[1]) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }
    return `OUT-DC${nextNum}`;
  }

  /** Active kg on a machine for the same fabric — excludes completed/delivered batches. */
  async getMachineActiveLoadKg(
    machineMasterId: number,
    jobFabric?: string | null,
  ): Promise<number> {
    const batches = await this.batchRepository.find({
      where: {machineMasterId} as object,
    });
    if (!batches.length) return 0;

    let load = 0;
    for (const b of batches) {
      if (!(await this.batchHoldsMachineCapacity(b))) {
        continue;
      }
      const item = await this.enquiryItemRepository.findById(b.enquiryItemId, {
        include: [{relation: 'fabric'}],
      });
      const batchFabric = (item as {fabric?: {fabricName?: string}}).fabric?.fabricName;
      if (fabricNameMatches(jobFabric, batchFabric)) {
        load += Number(b.quantity ?? 0);
      }
    }
    return load;
  }

  private async getPrimaryLot(enquiryItemId: number): Promise<Lot> {
    const lots = await this.lotRepository.find({
      where: {enquiryItemId} as object,
      order: ['id DESC'],
      limit: 1,
    });
    const lot = lots[0];
    if (!lot) {
      throw new HttpErrors.BadRequest(
        'No lot record found. Set lot status to Lot In with inward DC first.',
      );
    }
    if ((lot.lotStatus || '') !== 'Lot In') {
      throw new HttpErrors.BadRequest('Lot must be in Lot In status before creating batches.');
    }
    const inward = Number(lot.inwardWeight ?? 0);
    if (inward <= 0) {
      throw new HttpErrors.BadRequest('Lot inward weight is not set.');
    }
    return lot;
  }

  private async getProductionOrder(enquiryItemId: number): Promise<Order | null> {
    const orders = await this.orderRepository.find({
      where: {enquiryItemId, orderType: 'ORDER'} as object,
      order: ['id DESC'],
      limit: 1,
    });
    return orders[0] ?? null;
  }

  private async nextBatchId(enquiryId: number, lineNo: number, enquiryItemId: number): Promise<string> {
    const enqNo = 10000 + enquiryId;
    const prefix = `BT-${enqNo}-${lineNo}-`;
    const existing = await this.batchRepository.find({
      where: {enquiryItemId} as object,
      order: ['id DESC'],
    });
    let maxSeq = 0;
    for (const row of existing) {
      const match = String(row.batchId ?? '').match(
        new RegExp(`^BT-${enqNo}-${lineNo}-(\\d+)$`),
      );
      if (match?.[1]) {
        maxSeq = Math.max(maxSeq, parseInt(match[1], 10));
      }
    }
    return `${prefix}${(maxSeq + 1).toString().padStart(4, '0')}`;
  }

  async createBatch(input: {
    enquiryItemId: number;
    quantity: number;
    remarks?: string;
    machineMasterId?: number;
  }): Promise<Batch> {
    const qty = Number(input.quantity);
    if (!qty || qty <= 0) {
      throw new HttpErrors.BadRequest('Batch quantity must be greater than zero');
    }
    if (!input.machineMasterId) {
      throw new HttpErrors.BadRequest('Machine assignment is required');
    }

    const machine = await this.machineMasterRepository.findById(input.machineMasterId);
    const minCap = machine.minCapacity != null ? Number(machine.minCapacity) : null;
    const maxCap = machine.maxCapacity != null ? Number(machine.maxCapacity) : null;

    const ei = await this.enquiryItemRepository.findById(input.enquiryItemId, {
      include: [{relation: 'fabric'}],
    });
    const jobFabric = (ei as {fabric?: {fabricName?: string}}).fabric?.fabricName;
    const lineNo = ei.lineNo ?? 1;

    if (minCap != null && qty < minCap - 0.001) {
      throw new HttpErrors.BadRequest(
        `Batch quantity must be at least ${minCap} kg for machine ${machine.machineCode}`,
      );
    }

    const machineLoad = await this.getMachineActiveLoadKg(
      input.machineMasterId,
      jobFabric,
    );
    if (maxCap != null && machineLoad + qty > maxCap + 0.001) {
      const remainingCap = Math.max(0, maxCap - machineLoad);
      throw new HttpErrors.BadRequest(
        `Machine ${machine.machineCode} has ${machineLoad.toFixed(2)} kg loaded (${maxCap} kg max). ` +
          `This batch (${qty.toFixed(2)} kg) would exceed capacity` +
          (remainingCap > 0 ? ` — ${remainingCap.toFixed(2)} kg remaining on machine` : '.'),
      );
    }

    const lot = await this.getPrimaryLot(input.enquiryItemId);
    const used = Number(lot.usedLot ?? 0);
    const inward = Number(lot.inwardWeight ?? 0);
    const remaining = inward - used;
    if (qty > remaining + 0.001) {
      throw new HttpErrors.BadRequest(
        `Batch quantity exceeds remaining lot (${remaining.toFixed(2)} kg available)`,
      );
    }

    if (
      machine.fabricType?.trim() &&
      jobFabric?.trim() &&
      !fabricNameMatches(machine.fabricType, jobFabric)
    ) {
      throw new HttpErrors.BadRequest(
        `Machine ${machine.machineCode} is for ${machine.fabricType}, not ${jobFabric}`,
      );
    }
    if (minCap != null && remaining < minCap - 0.001) {
      throw new HttpErrors.BadRequest(
        `Remaining lot (${remaining.toFixed(2)} kg) is below machine minimum (${minCap} kg)`,
      );
    }

    const productionOrder = await this.getProductionOrder(input.enquiryItemId);
    const batchId = await this.nextBatchId(ei.enquiryId, lineNo, input.enquiryItemId);
    const deliveryChallanNo = await this.nextDeliveryChallanNo();
    const inwardDc =
      lot.inwardDcNumber ??
      productionOrder?.inwardDcNumber ??
      undefined;

    const created = await this.batchRepository.create(
      new Batch({
        batchId,
        enquiryItemId: input.enquiryItemId,
        enquiryId: ei.enquiryId,
        quantity: qty,
        remarks: input.remarks,
        machineMasterId: input.machineMasterId,
        deliveryChallanNo,
        orderId: productionOrder?.id,
        lotId: lot.id,
        inwardDcNumber: inwardDc,
        status: 'Pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
    );

    await this.lotRepository.updateById(lot.id!, {
      usedLot: used + qty,
      updatedAt: new Date().toISOString(),
    });

    return created;
  }

  async deleteBatch(id: number): Promise<void> {
    const batch = await this.batchRepository.findById(id);
    if (batch.lotId && batch.quantity) {
      try {
        const lot = await this.lotRepository.findById(batch.lotId);
        const used = Math.max(0, Number(lot.usedLot ?? 0) - Number(batch.quantity));
        await this.lotRepository.updateById(batch.lotId, {
          usedLot: used,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        // lot may have been removed
      }
    }
    await this.batchRepository.deleteById(id);
  }
}
