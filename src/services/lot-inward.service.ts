import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {Lot, Order} from '../models';
import {
  EnquiryItemRepository,
  EnquiryRepository,
  LotRepository,
  OrderRepository,
} from '../repositories';

@injectable({scope: BindingScope.TRANSIENT})
export class LotInwardService {
  constructor(
    @repository(EnquiryItemRepository)
    private enquiryItemRepository: EnquiryItemRepository,
    @repository(EnquiryRepository)
    private enquiryRepository: EnquiryRepository,
    @repository(LotRepository)
    private lotRepository: LotRepository,
    @repository(OrderRepository)
    private orderRepository: OrderRepository,
  ) {}

  /** Link lot to production order + enquiry line; auto Lot In when mapping is complete. */
  async mapProductionOrder(
    lotId: number,
    body: {
      productionOrderId: number;
      enquiryId?: number;
      enquiryItemId?: number;
    },
  ): Promise<Lot> {
    const lot = await this.lotRepository.findById(lotId);
    const productionOrderId = Number(body.productionOrderId);
    if (!productionOrderId || Number.isNaN(productionOrderId)) {
      throw new HttpErrors.BadRequest('productionOrderId is required');
    }

    const prodOrder = await this.orderRepository.findById(productionOrderId);
    if ((prodOrder.orderType || '').toUpperCase() !== 'ORDER') {
      throw new HttpErrors.BadRequest('productionOrderId must reference a production order');
    }

    const enquiryId = Number(body.enquiryId ?? lot.enquiryId ?? prodOrder.enquiryId);
    const enquiryItemId = Number(
      body.enquiryItemId ?? lot.enquiryItemId ?? prodOrder.enquiryItemId,
    );
    if (!enquiryId || Number.isNaN(enquiryId)) {
      throw new HttpErrors.BadRequest('enquiryId is required to complete lot mapping');
    }
    if (!enquiryItemId || Number.isNaN(enquiryItemId)) {
      throw new HttpErrors.BadRequest('enquiryItemId is required to complete lot mapping');
    }

    const mappingComplete =
      Boolean(productionOrderId) && Boolean(enquiryId) && Boolean(enquiryItemId);

    await this.lotRepository.updateById(lotId, {
      productionOrderId,
      enquiryId,
      enquiryItemId,
      lotStatus: mappingComplete ? 'Lot In' : lot.lotStatus,
      updatedAt: new Date().toISOString(),
    });

    if (mappingComplete) {
      await this.applyLotStatusChange(enquiryId, enquiryItemId, 'Lot In', {
        inwardDcNumber: lot.inwardDcNumber,
        inwardWeight: lot.inwardWeight,
      });
    }

    return this.lotRepository.findById(lotId);
  }

  async applyLotStatusChange(
    enquiryId: number,
    itemId: number,
    lotStatus: string,
    inward?: {inwardDcNumber?: string; inwardWeight?: number},
  ): Promise<void> {
    const existing = await this.enquiryItemRepository.findOne({
      where: {id: itemId, enquiryId} as object,
    });
    if (!existing) {
      throw new HttpErrors.NotFound('Enquiry line not found');
    }

    const updateData: Record<string, unknown> = {
      lotStatus,
      updatedAt: new Date().toISOString(),
    };
    if (lotStatus === 'Lot In') {
      updateData.status = 9;
    }
    await this.enquiryItemRepository.updateById(itemId, updateData);
    await this.enquiryRepository.updateById(enquiryId, {
      updatedAt: new Date().toISOString(),
    });

    if (lotStatus !== 'Lot In') {
      return;
    }

    const inwardDc = inward?.inwardDcNumber?.trim();
    const inwardWeight = Number(inward?.inwardWeight);
    if (!inwardDc) {
      throw new HttpErrors.BadRequest('Inward DC number is required when lot status is Lot In');
    }
    if (!inwardWeight || inwardWeight <= 0) {
      throw new HttpErrors.BadRequest('Inward weight (kg) is required when lot status is Lot In');
    }

    const productionOrders = await this.orderRepository.find({
      where: {enquiryItemId: itemId, orderType: 'ORDER'} as object,
      order: ['id DESC'],
      limit: 1,
    });
    const prodOrder = productionOrders[0];
    if (prodOrder?.id) {
      await this.orderRepository.updateById(prodOrder.id, {
        inwardDcNumber: inwardDc,
        inwardWeight,
        updatedAt: new Date().toISOString(),
      });
    }

    const existingLots = await this.lotRepository.find({
      where: {enquiryItemId: itemId} as object,
      order: ['id DESC'],
      limit: 1,
    });
    const lotPayload: Partial<Lot> = {
      enquiryId,
      enquiryItemId: itemId,
      lotStatus: 'Lot In',
      lotFrom: 'Direct',
      inwardDcNumber: inwardDc,
      inwardWeight,
      usedLot: existingLots[0]?.usedLot ?? 0,
      updatedAt: new Date().toISOString(),
    };

    if (existingLots[0]?.id) {
      await this.lotRepository.updateById(existingLots[0].id, lotPayload);
    } else {
      await this.lotRepository.create(
        new Lot({
          ...lotPayload,
          lotStatus: 'Lot In',
          lotFrom: 'Direct',
          createdAt: new Date().toISOString(),
        } as Omit<Lot, 'id'>),
      );
    }
  }
}
