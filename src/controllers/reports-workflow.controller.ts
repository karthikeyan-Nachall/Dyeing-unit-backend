import {inject} from '@loopback/core';
import {get, param, response} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {ReportsService} from '../services/reports.service';

@authenticate('jwt')
export class ReportsWorkflowController {
  constructor(
    @inject('services.ReportsService')
    private reportsService: ReportsService,
  ) {}

  @get('/api/reports/machine-usage')
  @response(200, {description: 'Machine usage summary for charts'})
  async machineUsage() {
    const data = await this.reportsService.getMachineUsageReport();
    return {success: true, data};
  }

  @get('/api/reports/line/{enquiryId}/{enquiryItemId}')
  @response(200, {description: 'Lab card, quotation, invoice bundle for a line'})
  async lineBundle(
    @param.path.number('enquiryId') enquiryId: number,
    @param.path.number('enquiryItemId') enquiryItemId: number,
  ) {
    const data = await this.reportsService.getLineReportBundle(enquiryId, enquiryItemId);
    return {success: true, data};
  }
}
