import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {DeliveryInvoice} from '../models';
import {
  amountInWordsInr,
  type DeliveryBatchRow,
  type DeliveryContextPayload,
} from '../utils/amount-in-words';
import {
  BatchRepository,
  CompanySettingsRepository,
  CustomerMasterRepository,
  DeliveryInvoiceRepository,
  EnquiryItemRepository,
  EnquiryRepository,
  FinishRouteRepository,
  LabCardRepository,
  OrderRepository,
  ProcessRouteRepository,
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

function routeNames(ids: number[], routes: Array<{routeId?: number; routeName?: string}>): string {
  if (!ids.length) return '—';
  const names = ids
    .map(id => routes.find(r => Number(r.routeId) === Number(id))?.routeName)
    .filter(Boolean) as string[];
  return names.length ? names.join(' → ') : '—';
}

@injectable({scope: BindingScope.TRANSIENT})
export class DeliveryInvoiceService {
  constructor(
    @repository(EnquiryRepository)
    private enquiryRepository: EnquiryRepository,
    @repository(EnquiryItemRepository)
    private enquiryItemRepository: EnquiryItemRepository,
    @repository(BatchRepository)
    private batchRepository: BatchRepository,
    @repository(OrderRepository)
    private orderRepository: OrderRepository,
    @repository(LabCardRepository)
    private labCardRepository: LabCardRepository,
    @repository(CustomerMasterRepository)
    private customerMasterRepository: CustomerMasterRepository,
    @repository(CompanySettingsRepository)
    private companySettingsRepository: CompanySettingsRepository,
    @repository(ProcessRouteRepository)
    private processRouteRepository: ProcessRouteRepository,
    @repository(FinishRouteRepository)
    private finishRouteRepository: FinishRouteRepository,
    @repository(DeliveryInvoiceRepository)
    private deliveryInvoiceRepository: DeliveryInvoiceRepository,
  ) {}

  private async nextInvoiceNo(): Promise<string> {
    const latest = await this.deliveryInvoiceRepository.findOne({
      order: ['id DESC'],
    });
    let nextNum = 10001;
    if (latest?.invoiceNo) {
      const match = latest.invoiceNo.match(/^INV(\d+)/);
      if (match?.[1]) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }
    return `INV${nextNum}`;
  }

  async getDeliveryContext(
    enquiryId: number,
    enquiryItemId: number,
  ): Promise<DeliveryContextPayload> {
    const enquiry = await this.enquiryRepository.findById(enquiryId);
    const item = await this.enquiryItemRepository.findById(enquiryItemId, {
      include: [{relation: 'fabric'}, {relation: 'color'}],
    });
    if (Number(item.enquiryId) !== Number(enquiryId)) {
      throw new HttpErrors.NotFound('Enquiry line not found');
    }

    const [batches, processRoutes, finishRoutes, company] = await Promise.all([
      this.batchRepository.find({
        where: {enquiryItemId} as object,
        order: ['id ASC'],
      }),
      this.processRouteRepository.find(),
      this.finishRouteRepository.find(),
      this.companySettingsRepository.getSingleton(),
    ]);

    const orders = await this.orderRepository.find({
      where: {enquiryItemId, orderType: 'ORDER'} as object,
      order: ['id DESC'],
      limit: 1,
    });
    const productionOrder = orders[0];

    let labCardNo: string | undefined;
    let labCardId: number | undefined;
    if (item.selectedLabCardId) {
      try {
        const lc = await this.labCardRepository.findById(item.selectedLabCardId);
        labCardNo = lc.labCardNo;
        labCardId = lc.id;
      } catch {
        /* ignore */
      }
    }
    if (!labCardNo) {
      const cards = await this.labCardRepository.find({
        where: {enquiryItemId, status: 'Selected'} as object,
        order: ['id DESC'],
        limit: 1,
      });
      if (cards[0]) {
        labCardNo = cards[0].labCardNo;
        labCardId = cards[0].id;
      }
    }

    let customerAddress = enquiry.companyAddress?.trim();
    let customerName = enquiry.companyName || enquiry.customerName;
    if (enquiry.customerMasterId) {
      try {
        const cust = await this.customerMasterRepository.findById(enquiry.customerMasterId);
        customerName = cust.customerName || customerName;
        customerAddress = cust.address?.trim() || customerAddress;
      } catch {
        /* ignore */
      }
    }

    const procIds = parseRouteIds(item.processRouteIds);
    const finIds = parseRouteIds(item.finishRouteIds);
    const fabricType =
      (item as {fabric?: {fabricName?: string}}).fabric?.fabricName ||
      productionOrder?.fabricType;
    const colorName = (item as {color?: {colorName?: string}}).color?.colorName;
    const rate = Number(
      productionOrder?.calculatedRate ??
        productionOrder?.totalCost ??
        productionOrder?.confirmedRate ??
        0,
    );
    const weight = Number(item.weight ?? 0);
    const totalAmount = Math.round(rate * weight * 100) / 100;

    const batchRows: DeliveryBatchRow[] = batches.map(b => ({
      batchId: b.batchId,
      deliveryChallanNo: b.deliveryChallanNo,
      quantity: Number(b.quantity ?? 0),
      status: b.status,
      fabricType,
      colorName,
      processRoutes: routeNames(procIds, processRoutes),
      finishRoutes: routeNames(finIds, finishRoutes),
      lineAmount: Math.round(rate * Number(b.quantity ?? 0) * 100) / 100,
    }));

    const allBatchesDelivered =
      batches.length > 0 &&
      batches.every(x => String(x.status ?? '').toLowerCase() === 'delivered');

    const deliveryChallanNumbers = batches
      .map(b => b.deliveryChallanNo)
      .filter(Boolean)
      .join(', ');

    const lineNo = item.lineNo ?? 1;
    const existingInvoice = await this.deliveryInvoiceRepository.findOne({
      where: {enquiryItemId} as object,
    });

    return {
      enquiryId,
      enquiryItemId,
      enquiryRef: `ENQ${10000 + enquiryId}`,
      enquirySubRef: `ENQ${10000 + enquiryId}-${lineNo}`,
      orderId: productionOrder?.id,
      orderNo: productionOrder?.orderNo,
      labCardNo,
      purchaseOrderNumber: productionOrder?.purchaseOrderNumber,
      customerName,
      customerAddress,
      companyName: company.companyName,
      companyAddress: company.address,
      companyEmail: company.email,
      companyPhone: company.phone,
      fabricType,
      colorName,
      processRoutes: routeNames(procIds, processRoutes),
      finishRoutes: routeNames(finIds, finishRoutes),
      totalAmount,
      amountInWords: amountInWordsInr(totalAmount),
      deliveryChallanNumbers,
      allBatchesDelivered,
      batches: batchRows,
      invoice: existingInvoice
        ? {
            id: existingInvoice.id,
            invoiceNo: existingInvoice.invoiceNo,
            createdAt: existingInvoice.createdAt,
          }
        : null,
    };
  }

  async generateInvoice(
    enquiryId: number,
    enquiryItemId: number,
  ): Promise<DeliveryInvoice> {
    const ctx = await this.getDeliveryContext(enquiryId, enquiryItemId);
    if (!ctx.allBatchesDelivered) {
      throw new HttpErrors.BadRequest(
        'All batches must be delivered before generating an invoice',
      );
    }

    const existing = await this.deliveryInvoiceRepository.findOne({
      where: {enquiryItemId} as object,
    });
    if (existing) {
      return existing;
    }

    let labCardId: number | undefined;
    const item = await this.enquiryItemRepository.findById(enquiryItemId);
    if (item.selectedLabCardId) {
      labCardId = item.selectedLabCardId;
    }

    return this.deliveryInvoiceRepository.create(
      new DeliveryInvoice({
        invoiceNo: await this.nextInvoiceNo(),
        enquiryId,
        enquiryItemId,
        orderId: ctx.orderId,
        labCardId,
        labCardNo: ctx.labCardNo,
        purchaseOrderNumber: ctx.purchaseOrderNumber,
        totalAmount: ctx.totalAmount,
        amountInWords: ctx.amountInWords,
        deliveryChallanNumbers: ctx.deliveryChallanNumbers,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
    );
  }
}
