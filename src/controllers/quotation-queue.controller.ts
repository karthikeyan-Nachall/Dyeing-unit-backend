import {inject} from '@loopback/core';
import {get, param, response, HttpErrors} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {
  QuotationQueueService,
  QuotationQueueListRow,
} from '../services/quotation-queue.service';
import {QuotationWorkflowService} from '../services/quotation-workflow.service';
import {Order} from '../models';

@authenticate('jwt')
export class QuotationQueueController {
  constructor(
    @inject('services.QuotationQueueService')
    private readonly quotationQueueService: QuotationQueueService,
    @inject('services.QuotationWorkflowService')
    private readonly quotationWorkflowService: QuotationWorkflowService,
  ) {}

  @get('/api/quotation-queue')
  @response(200, {
    description: 'Quotation queue rows (enquiry_item level)',
  })
  async list(
    @param.query.number('skip') skip = 0,
    @param.query.number('limit') limit = 20,
    @param.query.string('search') search?: string,
    @param.query.string('lotStatus') lotStatus?: string,
    @param.query.number('itemStatus') itemStatus?: number,
    @param.query.string('sortOrder') sortOrder?: 'ASC' | 'DESC',
    @param.query.number('enquiryId') enquiryId?: number,
    @param.query.number('enquiryItemId') enquiryItemId?: number,
  ): Promise<{success: boolean; data: {rows: QuotationQueueListRow[]; total: number}}> {
    const st = Number(itemStatus);
    const allowed = [5, 6, 7, 10, 11, 12];
    if (!allowed.includes(st)) {
      throw new HttpErrors.BadRequest(
        `Query itemStatus must be one of: ${allowed.join(', ')}`,
      );
    }
    const data = await this.quotationQueueService.findQueueList({
      skip,
      limit,
      search,
      lotStatus,
      itemStatus: st,
      sortOrder,
      enquiryId,
      enquiryItemId,
    });
    return {success: true, data};
  }

  @get('/api/quotation-queue/versions/{enquiryItemId}')
  @response(200, {
    description: 'All quotation order versions for an enquiry line',
  })
  async versions(
    @param.path.number('enquiryItemId') enquiryItemId: number,
  ): Promise<{success: boolean; data: Order[]}> {
    const rows =
      await this.quotationWorkflowService.listVersionsForEnquiryItem(
        enquiryItemId,
      );
    return {success: true, data: rows};
  }
}
