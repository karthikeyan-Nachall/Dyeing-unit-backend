import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {
  BatchRepository,
  BatchRouteProgressRepository,
  EnquiryItemRepository,
  EnquiryItemStatusHistoryRepository,
  EnquiryRepository,
} from '../repositories';

/** Numeric ENQUIRY_STATUS code that represents "Delivered" on the workflow timeline. */
const ENQUIRY_ITEM_STATUS_DELIVERED = 11;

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

export type DeliveryCascadeResult = {
  batchDelivered: boolean;
  enquiryItemDelivered: boolean;
  enquiryDelivered: boolean;
};

/**
 * Centralized completion-check + status-cascade for the production workflow.
 *
 * Layered transition rules:
 *   1. A batch is "Delivered" once every process and finish stage row has
 *      `status = 'completed'` and the row count matches the workflow length.
 *   2. An enquiry-item moves to status 11 (Delivered) when every batch under
 *      it is `Delivered`.
 *   3. The parent enquiry header moves to status 11 (Delivered) when every
 *      enquiry-item belonging to it is at status 11.
 *
 * Each layer is idempotent — invoking the cascade when the entity is already
 * at the target value is a no-op. Designed to be safe to call from any flow
 * (route-progress completion, manual batch status patch, …).
 */
@injectable({scope: BindingScope.TRANSIENT})
export class DeliveryStatusService {
  constructor(
    @repository(BatchRepository)
    private readonly batchRepository: BatchRepository,
    @repository(BatchRouteProgressRepository)
    private readonly batchRouteProgressRepository: BatchRouteProgressRepository,
    @repository(EnquiryItemRepository)
    private readonly enquiryItemRepository: EnquiryItemRepository,
    @repository(EnquiryRepository)
    private readonly enquiryRepository: EnquiryRepository,
    @repository(EnquiryItemStatusHistoryRepository)
    private readonly enquiryItemStatusHistoryRepository: EnquiryItemStatusHistoryRepository,
  ) {}

  /**
   * Cascade Delivered state up from a single batch through its enquiry-item
   * and enquiry header. Call this any time a stage completes, a finish stage
   * completes, or a batch's status field is updated.
   */
  async cascade(
    batchInternalId: number,
    enquiryItemId: number,
    enquiryId: number,
    changedBy = 'system',
  ): Promise<DeliveryCascadeResult> {
    const result: DeliveryCascadeResult = {
      batchDelivered: false,
      enquiryItemDelivered: false,
      enquiryDelivered: false,
    };

    const enquiryItem = await this.enquiryItemRepository.findById(enquiryItemId);
    const totalSteps =
      parseRouteIds(enquiryItem.processRouteIds).length +
      parseRouteIds(enquiryItem.finishRouteIds).length;

    // 1️⃣  Layer 1 — does THIS batch satisfy the "all stages completed" rule?
    let thisBatchDelivered = false;
    if (totalSteps > 0) {
      const batchRows = await this.batchRouteProgressRepository.find({
        where: {batchInternalId} as object,
      });
      const allRowsCompleted =
        batchRows.length === totalSteps &&
        batchRows.every(r => r.status === 'completed');

      if (allRowsCompleted) {
        const batch = await this.batchRepository.findById(batchInternalId);
        const st = String(batch.status || '').toLowerCase();
        const wasDelivered = st === 'delivered';
        const wasProductionComplete = st === 'production complete';
        const wasReady = st === 'ready for delivery';
        if (!wasDelivered && !wasReady) {
          const nextStatus = wasProductionComplete ? batch.status : 'Production Complete';
          if (st !== 'production complete') {
            await this.batchRepository.updateById(batchInternalId, {
              status: 'Production Complete',
              updatedAt: new Date().toISOString(),
            });
          }
        }
        thisBatchDelivered = wasDelivered;
      }
    } else {
      // No workflow configured — treat the batch as already delivered if its
      // stored status is already Delivered (nothing else to do).
      const batch = await this.batchRepository.findById(batchInternalId);
      thisBatchDelivered =
        String(batch.status || '').toLowerCase() === 'delivered';
    }

    if (!thisBatchDelivered) {
      return result;
    }

    // 2️⃣  Layer 2 — every batch under this enquiry-item must be Delivered.
    const siblings = await this.batchRepository.find({
      where: {enquiryItemId} as object,
    });

    const everyBatchDelivered =
      siblings.length > 0 &&
      siblings.every(b => {
        if (Number(b.id) === Number(batchInternalId)) {
          // we just flipped it (or it was already Delivered) above
          return true;
        }
        return String(b.status || '').toLowerCase() === 'delivered';
      });

    if (!everyBatchDelivered) {
      return result;
    }

    const previousItemStatus = Number(enquiryItem.status ?? 1);
    if (previousItemStatus !== ENQUIRY_ITEM_STATUS_DELIVERED) {
      await this.enquiryItemRepository.updateById(enquiryItemId, {
        status: ENQUIRY_ITEM_STATUS_DELIVERED,
        updatedAt: new Date().toISOString(),
      });
      try {
        await this.enquiryItemStatusHistoryRepository.create({
          enquiryId,
          enquiryItemId,
          previousStatus: String(previousItemStatus),
          newStatus: String(ENQUIRY_ITEM_STATUS_DELIVERED),
          changedBy: changedBy || 'system',
          changedAt: new Date().toISOString(),
          remarks: 'auto_delivery_cascade',
        });
      } catch {
        /* status history is best-effort — the cascade itself must not fail */
      }
      result.enquiryItemDelivered = true;
    }

    // 3️⃣  Layer 3 — every line on this enquiry must be Delivered.
    const items = await this.enquiryItemRepository.find({
      where: {enquiryId} as object,
      fields: {id: true, status: true} as object,
    });
    const everyItemDelivered =
      items.length > 0 &&
      items.every(i => {
        if (Number(i.id) === Number(enquiryItemId)) return true;
        return Number(i.status ?? 1) === ENQUIRY_ITEM_STATUS_DELIVERED;
      });

    if (everyItemDelivered) {
      const enquiry = await this.enquiryRepository.findById(enquiryId);
      if (Number(enquiry.status ?? 1) !== ENQUIRY_ITEM_STATUS_DELIVERED) {
        await this.enquiryRepository.updateById(enquiryId, {
          status: ENQUIRY_ITEM_STATUS_DELIVERED,
          updatedAt: new Date().toISOString(),
        });
        result.enquiryDelivered = true;
      }
    }

    return result;
  }
}
