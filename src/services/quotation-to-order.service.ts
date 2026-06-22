import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {Order} from '../models';
import {
  EnquiryItemRepository,
  OrderRepository,
} from '../repositories';

@injectable({scope: BindingScope.TRANSIENT})
export class QuotationToOrderService {
  constructor(
    @repository(OrderRepository)
    private orderRepository: OrderRepository,
    @repository(EnquiryItemRepository)
    private enquiryItemRepository: EnquiryItemRepository,
  ) {}

  /** Create production order from latest quotation when line is approved (idempotent). */
  async convertApprovedQuotationToOrder(
    enquiryId: number,
    enquiryItemId: number,
  ): Promise<Order> {
    const existing = await this.orderRepository.findOne({
      where: {enquiryItemId, orderType: 'ORDER'} as object,
    });
    if (existing) {
      return existing;
    }

    const quotations = await this.orderRepository.find({
      where: {enquiryItemId, orderType: 'QUOTATION'} as object,
      order: ['quotationVersion DESC', 'id DESC'],
      limit: 1,
    });
    const quotation = quotations[0];
    if (!quotation) {
      throw new HttpErrors.BadRequest(
        'No quotation found for this enquiry line. Complete quotation workflow before approval.',
      );
    }

    const item = await this.enquiryItemRepository.findById(enquiryItemId, {
      include: [{relation: 'fabric'}],
    });
    if (Number(item.enquiryId) !== Number(enquiryId)) {
      throw new HttpErrors.NotFound('Enquiry line not found');
    }

    const fabricName =
      (item as {fabric?: {fabricName?: string}}).fabric?.fabricName ??
      quotation.fabricType;

    const customerId = Number(quotation.customerId);
    const orderNo = await this.generateCustomerSequence('ORD', customerId);
    const custDcNo = await this.generateGlobalSequence('DC', 'custDcNo');
    const purchaseOrderNumber = await this.generateGlobalSequence(
      'PO',
      'purchaseOrderNumber',
    );

    return this.orderRepository.create(
      new Order({
        customerId,
        orderNo,
        orderType: 'ORDER',
        status: 'PENDING',
        mlrId: quotation.mlrId,
        colorMasterIds: quotation.colorMasterIds ?? [],
        totalCost: quotation.totalCost,
        calculatedRate: quotation.calculatedRate ?? quotation.totalCost,
        confirmedRate: quotation.confirmedRate ?? quotation.calculatedRate,
        costBreakdown: quotation.costBreakdown,
        recipe: quotation.recipe,
        processRouteIds: quotation.processRouteIds ?? [],
        finishRouteIds: quotation.finishRouteIds ?? [],
        quotationRouteConfirmedRates: quotation.quotationRouteConfirmedRates,
        enquiryId,
        enquiryItemId,
        labCardId: quotation.labCardId,
        parentQuotationOrderId: quotation.id,
        quantity: item.weight,
        weight: item.weight,
        fabricType: fabricName,
        custDcNo,
        purchaseOrderNumber,
      } as Omit<Order, 'id'>),
    );
  }

  private async generateCustomerSequence(
    prefix: string,
    customerId: number,
  ): Promise<string> {
    const cid = Number(customerId);
    const latestOrder = await this.orderRepository.findOne({
      where: {
        customerId: Number.isNaN(cid) ? undefined : cid,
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

  private async generateGlobalSequence(
    prefix: string,
    field: 'custDcNo' | 'purchaseOrderNumber',
  ): Promise<string> {
    const rows = await this.orderRepository.find({
      where: {
        [field]: {like: `${prefix}%`},
      } as object,
      order: ['id DESC'],
      limit: 1,
    });
    const latest = rows[0]?.[field];

    let nextNum = 10001;
    if (latest) {
      const match = String(latest).match(new RegExp(`^${prefix}(\\d+)`));
      if (match?.[1]) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }
    return `${prefix}${nextNum}`;
  }
}
