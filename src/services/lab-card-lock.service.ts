import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {EnquiryItemRepository, LabCardRepository} from '../repositories';

export const LAB_CARD_LOCK_MESSAGE =
  'This Enquiry Sub ID has an approved Lab Card and is locked for further Rate Calculations.';

export const LAB_CARD_CREATE_LOCK_MESSAGE =
  'Selected Lab Card already exists for this Enquiry Sub ID.';

export const RATE_CALC_LOCK_MESSAGE =
  'Selected Lab Card exists. Rate Calculation is locked.';

@injectable({scope: BindingScope.TRANSIENT})
export class LabCardLockService {
  constructor(
    @repository(EnquiryItemRepository)
    private readonly enquiryItemRepository: EnquiryItemRepository,
    @repository(LabCardRepository)
    private readonly labCardRepository: LabCardRepository,
  ) {}

  async isLineLocked(enquiryItemId: number): Promise<boolean> {
    const item = await this.enquiryItemRepository.findById(enquiryItemId);
    if (item.selectedLabCardId) return true;
    const selected = await this.labCardRepository.findOne({
      where: {enquiryItemId, status: 'Selected'} as object,
    });
    return !!selected;
  }

  async assertLineNotLocked(
    enquiryItemId: number,
    message = RATE_CALC_LOCK_MESSAGE,
  ): Promise<void> {
    if (await this.isLineLocked(enquiryItemId)) {
      throw new HttpErrors.BadRequest(message);
    }
  }

  async assertCanCreateLabCard(enquiryItemId: number): Promise<void> {
    await this.assertLineNotLocked(enquiryItemId, LAB_CARD_CREATE_LOCK_MESSAGE);
  }

  async getLineLockInfo(enquiryItemId: number): Promise<{
    locked: boolean;
    selectedLabCardId: number | null;
    labCardStatus: string | null;
    message: string | null;
  }> {
    const item = await this.enquiryItemRepository.findById(enquiryItemId);
    let selectedId = item.selectedLabCardId ?? null;
    let labCardStatus: string | null = null;

    if (selectedId) {
      try {
        const card = await this.labCardRepository.findById(selectedId);
        labCardStatus = card.status ?? 'Selected';
      } catch {
        selectedId = null;
      }
    }

    if (!selectedId) {
      const selected = await this.labCardRepository.findOne({
        where: {enquiryItemId, status: 'Selected'} as object,
      });
      if (selected?.id) {
        selectedId = selected.id;
        labCardStatus = selected.status ?? 'Selected';
      }
    }

    if (!labCardStatus && selectedId) {
      labCardStatus = 'Selected';
    }

    const locked = !!selectedId || labCardStatus === 'Selected';
    return {
      locked,
      selectedLabCardId: selectedId,
      labCardStatus,
      message: locked ? LAB_CARD_LOCK_MESSAGE : null,
    };
  }

  async getStatusMapForItems(
    enquiryItemIds: number[],
  ): Promise<Record<number, string | null>> {
    const ids = [...new Set(enquiryItemIds.filter(id => id > 0))];
    const result: Record<number, string | null> = {};
    ids.forEach(id => {
      result[id] = null;
    });
    if (ids.length === 0) return result;

    for (const id of ids) {
      const info = await this.getLineLockInfo(id);
      if (info.locked) {
        result[id] = 'Selected';
        continue;
      }
      const latest = await this.labCardRepository.findOne({
        where: {enquiryItemId: id} as object,
        order: ['updatedAt DESC', 'id DESC'],
      });
      result[id] = latest?.status ?? null;
    }
    return result;
  }
}
