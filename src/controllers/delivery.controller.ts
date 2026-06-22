import {inject} from '@loopback/core';
import {get, param, post, requestBody, response} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {getModelSchemaRef} from '@loopback/openapi-v3';
import {DeliveryInvoice} from '../models';
import {DeliveryInvoiceService} from '../services/delivery-invoice.service';
import {BatchProductionService} from '../services/batch-production.service';

@authenticate('jwt')
export class DeliveryController {
  constructor(
    @inject('services.DeliveryInvoiceService')
    private deliveryInvoiceService: DeliveryInvoiceService,
    @inject('services.BatchProductionService')
    private batchProductionService: BatchProductionService,
  ) {}

  @get('/api/delivery/context')
  @response(200, {
    description: 'Delivery batches + invoice context for an enquiry line',
  })
  async getContext(
    @param.query.number('enquiryId') enquiryId: number,
    @param.query.number('enquiryItemId') enquiryItemId: number,
  ) {
    const data = await this.deliveryInvoiceService.getDeliveryContext(
      enquiryId,
      enquiryItemId,
    );
    return {success: true, data};
  }

  @post('/api/delivery/invoices')
  @response(200, {
    description: 'Generate delivery invoice when all batches are delivered',
    content: {'application/json': {schema: getModelSchemaRef(DeliveryInvoice)}},
  })
  async generateInvoice(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['enquiryId', 'enquiryItemId'],
            properties: {
              enquiryId: {type: 'number'},
              enquiryItemId: {type: 'number'},
            },
          },
        },
      },
    })
    body: {enquiryId: number; enquiryItemId: number},
  ): Promise<{success: boolean; data: DeliveryInvoice; context: unknown}> {
    const invoice = await this.deliveryInvoiceService.generateInvoice(
      body.enquiryId,
      body.enquiryItemId,
    );
    const context = await this.deliveryInvoiceService.getDeliveryContext(
      body.enquiryId,
      body.enquiryItemId,
    );
    return {success: true, data: invoice, context};
  }

  @get('/api/delivery/batches')
  @response(200, {description: 'Batches in delivery queue'})
  async listDeliveryBatches(
    @param.query.number('enquiryId') enquiryId?: number,
    @param.query.number('enquiryItemId') enquiryItemId?: number,
  ) {
    const data = await this.batchProductionService.listDeliveryQueue({
      enquiryId,
      enquiryItemId,
    });
    return {success: true, data};
  }
}
