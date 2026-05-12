import {inject} from '@loopback/core';
import {
  get,
  param,
  HttpErrors,
  response,
} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {
  RateCalculatorQueueService,
  DEFAULT_QUEUE_ITEM_STATUS,
} from '../services/rate-calculator-queue.service';

/**
 * Derived rate queue: one row per enquiry_item filtered by item workflow status.
 */
@authenticate('jwt')
export class RateCalculatorQueueController {
  constructor(
    @inject('services.RateCalculatorQueueService')
    private readonly queueService: RateCalculatorQueueService,
  ) {}

  @get('/api/rate-calculator-queue')
  @response(200, {
    description: 'Derived queue rows (enquiry × lines)',
  })
  async list(
    @param.query.number('skip') skip?: number,
    @param.query.number('limit') limit?: number,
    @param.query.string('search') search?: string,
    /** Filter by enquiry_item.lot_status */
    @param.query.string('lotStatus') lotStatus?: string,
    /** Filter by enquiry_item.status (e.g. 3 = Forwarded to Rate Calculation, 4 = Rate Calculated) */
    @param.query.number('itemStatus') itemStatus?: number,
    @param.query.string('sortOrder') sortOrder?: 'ASC' | 'DESC',
  ): Promise<{success: boolean; data: unknown}> {
    const st =
      itemStatus != null && !Number.isNaN(Number(itemStatus))
        ? Number(itemStatus)
        : DEFAULT_QUEUE_ITEM_STATUS;
    const result = await this.queueService.findQueueList({
      skip,
      limit,
      search,
      lotStatus,
      itemStatus: st,
      sortOrder: sortOrder === 'ASC' ? 'ASC' : 'DESC',
    });
    return {success: true, data: result};
  }

  @get('/api/rate-calculator-queue/context')
  @response(200, {description: 'Calculator context for one enquiry line'})
  async calculatorContext(
    @param.query.number('enquiryId') enquiryId?: number,
    @param.query.number('enquiryItemId') enquiryItemId?: number,
  ): Promise<{success: boolean; data: unknown}> {
    if (enquiryId == null || enquiryItemId == null) {
      throw new HttpErrors.BadRequest(
        'Query params enquiryId and enquiryItemId are required',
      );
    }
    const data = await this.queueService.getCalculatorContext(
      enquiryId,
      enquiryItemId,
    );
    return {success: true, data};
  }
}
