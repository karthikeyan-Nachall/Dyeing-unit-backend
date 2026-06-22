import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {Order} from '../models';
import {OrderRepository, EnquiryItemRepository} from '../repositories';

function arraysShallowEqual(a?: number[], b?: number[]): boolean {
  const aa = a ?? [];
  const bb = b ?? [];
  if (aa.length !== bb.length) return false;
  return aa.every((v, i) => Number(v) === Number(bb[i]));
}

function serializeRouteRates(
  rows?: Array<{kind?: string; routeId?: number; confirmedRate?: number | null}>,
): string {
  const norm = (rows ?? []).map(r => ({
    k: String(r.kind ?? ''),
    i: Number(r.routeId),
    c: Number(r.confirmedRate ?? 0),
  }));
  norm.sort((a, b) => a.k.localeCompare(b.k) || a.i - b.i);
  return JSON.stringify(norm);
}

@injectable({scope: BindingScope.TRANSIENT})
export class QuotationWorkflowService {
  constructor(
    @repository(OrderRepository)
    private readonly orderRepository: OrderRepository,
    @repository(EnquiryItemRepository)
    private readonly enquiryItemRepository: EnquiryItemRepository,
  ) {}

  private async nextQuotationSequenceNo(customerId: number): Promise<string> {
    const cid = Number(customerId);
    const prefix = 'QUT';
    const latestOrder = await this.orderRepository.findOne({
      where: {
        customerId: isNaN(cid) ? undefined : cid,
        orderNo: {like: `${prefix}%`},
      } as object,
      order: ['id DESC'],
    });
    let nextNum = 10001;
    if (latestOrder?.orderNo) {
      const match = latestOrder.orderNo.match(new RegExp(`^${prefix}(\\d+)`));
      if (match?.[1]) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }
    return `${prefix}${nextNum}`;
  }

  /**
   * Update quotation commercial fields. If the linked enquiry line is
   * "Quotation Sent" (6), persist changes as a NEW quotation version row.
   */
  async patchQuotationLineFields(
    orderId: number,
    body: {
      confirmedRate?: number;
      processRouteIds?: number[];
      finishRouteIds?: number[];
      quotationRouteConfirmedRates?: Array<{
        kind: string;
        routeId: number;
        confirmedRate?: number | null;
      }>;
      mlrId?: number;
      recipe?: object[];
      costBreakdown?: object[];
      totalCost?: number;
      calculatedRate?: number;
      colorMasterIds?: number[];
      purchaseOrderNumber?: string;
      forceNewVersion?: boolean;
    },
    updatedByUserId?: number,
  ): Promise<Order> {
    const existing = await this.orderRepository.findById(orderId);
    if ((existing.orderType || '').toUpperCase() !== 'QUOTATION') {
      throw new HttpErrors.BadRequest('Order is not a quotation');
    }

    const nextConfirmed =
      body.confirmedRate !== undefined
        ? Number(body.confirmedRate)
        : undefined;
    const nextProcess =
      body.processRouteIds !== undefined ? body.processRouteIds : undefined;
    const nextFinish =
      body.finishRouteIds !== undefined ? body.finishRouteIds : undefined;
    const nextRates =
      body.quotationRouteConfirmedRates !== undefined
        ? body.quotationRouteConfirmedRates
        : undefined;
    const nextMlr = body.mlrId !== undefined ? Number(body.mlrId) : undefined;

    const itemId = existing.enquiryItemId;
    if (itemId == null) {
      const patch: Partial<Order> = {
        updatedAt: new Date().toISOString(),
        quotationUpdatedBy: updatedByUserId,
      };
      if (nextConfirmed !== undefined && !Number.isNaN(nextConfirmed)) {
        patch.confirmedRate = nextConfirmed;
      }
      if (nextProcess !== undefined) patch.processRouteIds = nextProcess;
      if (nextFinish !== undefined) patch.finishRouteIds = nextFinish;
      if (nextRates !== undefined) patch.quotationRouteConfirmedRates = nextRates;
      if (nextMlr !== undefined && !Number.isNaN(nextMlr)) patch.mlrId = nextMlr;
      if (body.recipe !== undefined) patch.recipe = body.recipe;
      if (body.costBreakdown !== undefined) patch.costBreakdown = body.costBreakdown;
      if (body.totalCost !== undefined) patch.totalCost = body.totalCost;
      if (body.calculatedRate !== undefined) patch.calculatedRate = body.calculatedRate;
      if (body.colorMasterIds !== undefined) patch.colorMasterIds = body.colorMasterIds;
      if (body.purchaseOrderNumber !== undefined) {
        patch.purchaseOrderNumber = body.purchaseOrderNumber.trim() || undefined;
      }
      await this.orderRepository.updateById(orderId, patch);
      return this.orderRepository.findById(orderId);
    }

    const item = await this.enquiryItemRepository.findById(itemId);
    const itemStatus = Number(item.status ?? 0);

    const curConfirmed = Number(
      existing.confirmedRate ?? existing.calculatedRate ?? existing.totalCost ?? 0,
    );
    const curProcess = (existing.processRouteIds ?? []) as number[];
    const curFinish = (existing.finishRouteIds ?? []) as number[];
    const curRatesSer = serializeRouteRates(existing.quotationRouteConfirmedRates);
    const nextRatesSer =
      nextRates !== undefined ? serializeRouteRates(nextRates) : curRatesSer;
    const curMlr = Number(existing.mlrId ?? 0);
    const targetMlr =
      nextMlr !== undefined && !Number.isNaN(nextMlr) ? nextMlr : curMlr;

    const targetConfirmed =
      nextConfirmed !== undefined && !Number.isNaN(nextConfirmed)
        ? nextConfirmed
        : curConfirmed;
    const targetProcess =
      nextProcess !== undefined ? nextProcess : curProcess;
    const targetFinish = nextFinish !== undefined ? nextFinish : curFinish;

    const recipeChanged =
      body.recipe !== undefined &&
      JSON.stringify(body.recipe) !== JSON.stringify(existing.recipe ?? []);

    const changed =
      (nextConfirmed !== undefined && targetConfirmed !== curConfirmed) ||
      (nextProcess !== undefined && !arraysShallowEqual(targetProcess, curProcess)) ||
      (nextFinish !== undefined && !arraysShallowEqual(targetFinish, curFinish)) ||
      nextRatesSer !== curRatesSer ||
      (nextMlr !== undefined && targetMlr !== curMlr) ||
      recipeChanged ||
      (body.costBreakdown !== undefined &&
        JSON.stringify(body.costBreakdown) !==
          JSON.stringify(existing.costBreakdown ?? [])) ||
      (body.totalCost !== undefined &&
        Number(body.totalCost) !== Number(existing.totalCost ?? 0)) ||
      (body.calculatedRate !== undefined &&
        Number(body.calculatedRate) !==
          Number(existing.calculatedRate ?? existing.totalCost ?? 0)) ||
      (body.colorMasterIds !== undefined &&
        JSON.stringify(body.colorMasterIds) !==
          JSON.stringify(existing.colorMasterIds ?? [])) ||
      (body.purchaseOrderNumber !== undefined &&
        (body.purchaseOrderNumber.trim() || '') !==
          (existing.purchaseOrderNumber?.trim() || ''));

    if (itemStatus !== 6 && !body.forceNewVersion) {
      if (!changed) {
        return existing;
      }
      const patch: Partial<Order> = {
        updatedAt: new Date().toISOString(),
        quotationUpdatedBy: updatedByUserId,
      };
      if (nextConfirmed !== undefined && !Number.isNaN(nextConfirmed)) {
        patch.confirmedRate = nextConfirmed;
      }
      if (nextProcess !== undefined) patch.processRouteIds = nextProcess;
      if (nextFinish !== undefined) patch.finishRouteIds = nextFinish;
      if (nextRates !== undefined) patch.quotationRouteConfirmedRates = nextRates;
      if (nextMlr !== undefined && !Number.isNaN(nextMlr)) patch.mlrId = nextMlr;
      if (body.recipe !== undefined) patch.recipe = body.recipe;
      if (body.costBreakdown !== undefined) patch.costBreakdown = body.costBreakdown;
      if (body.totalCost !== undefined) patch.totalCost = body.totalCost;
      if (body.calculatedRate !== undefined) patch.calculatedRate = body.calculatedRate;
      if (body.colorMasterIds !== undefined) patch.colorMasterIds = body.colorMasterIds;
      if (body.purchaseOrderNumber !== undefined) {
        patch.purchaseOrderNumber = body.purchaseOrderNumber.trim() || undefined;
      }
      await this.orderRepository.updateById(orderId, patch);
      return this.orderRepository.findById(orderId);
    }

    // Quotation Sent or explicit new-version edit — fork instead of overwrite.
    if (!changed) {
      return existing;
    }

    const allForItem = await this.orderRepository.find({
      where: {enquiryItemId: itemId, orderType: 'QUOTATION'} as object,
    });
    const maxVer = Math.max(
      1,
      ...allForItem.map(o => Number(o.quotationVersion ?? 1)),
    );

    const calcSnap = Number(
      existing.calculatedRate ?? existing.totalCost ?? 0,
    );
    const computedCalc =
      body.calculatedRate !== undefined && !Number.isNaN(Number(body.calculatedRate))
        ? Number(body.calculatedRate)
        : calcSnap;

    const targetRates =
      nextRates !== undefined
        ? nextRates
        : (existing.quotationRouteConfirmedRates ?? []);

    const newRow = await this.orderRepository.create(
      new Order({
        customerId: existing.customerId,
        orderNo: await this.nextQuotationSequenceNo(existing.customerId),
        mlrId: targetMlr,
        colorMasterIds:
          body.colorMasterIds !== undefined
            ? body.colorMasterIds
            : existing.colorMasterIds,
        totalCost:
          body.totalCost !== undefined ? body.totalCost : existing.totalCost,
        calculatedRate: computedCalc,
        confirmedRate: targetConfirmed,
        costBreakdown:
          body.costBreakdown !== undefined
            ? body.costBreakdown
            : existing.costBreakdown,
        recipe: body.recipe !== undefined ? body.recipe : existing.recipe,
        orderType: 'QUOTATION',
        status: existing.status,
        quantity: existing.quantity,
        weight: existing.weight,
        fabricType: existing.fabricType,
        custDcNo: existing.custDcNo,
        enquiryId: existing.enquiryId,
        enquiryItemId: existing.enquiryItemId,
        labCardId: existing.labCardId,
        purchaseOrderNumber:
          body.purchaseOrderNumber !== undefined
            ? body.purchaseOrderNumber.trim() || undefined
            : existing.purchaseOrderNumber,
        quotationVersion: maxVer + 1,
        parentQuotationOrderId: orderId,
        processRouteIds: [...targetProcess],
        finishRouteIds: [...targetFinish],
        quotationRouteConfirmedRates: [...(targetRates ?? [])],
        quotationUpdatedBy: updatedByUserId,
      } as Omit<Order, 'id'>),
    );

    return newRow;
  }

  async listVersionsForEnquiryItem(enquiryItemId: number): Promise<Order[]> {
    return this.orderRepository.find({
      where: {enquiryItemId, orderType: 'QUOTATION'} as object,
      order: ['quotationVersion ASC', 'id ASC'],
    });
  }
}
