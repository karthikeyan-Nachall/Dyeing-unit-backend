import {
  Count,
  CountSchema,
  Filter,
  FilterExcludingWhere,
  repository,
  Where,
} from '@loopback/repository';
import {
  post,
  param,
  get,
  getModelSchemaRef,
  patch,
  del,
  requestBody,
  response,
} from '@loopback/rest';
import {Batch} from '../models';
import {BatchRepository, EnquiryItemRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';
import {inject} from '@loopback/core';
import {SecurityBindings, UserProfile} from '@loopback/security';
import {DeliveryStatusService} from '../services/delivery-status.service';
import {BatchWorkflowService} from '../services/batch-workflow.service';
import {BatchProductionService} from '../services/batch-production.service';

@authenticate('jwt')
export class BatchController {
  constructor(
    @repository(BatchRepository)
    public batchRepository: BatchRepository,
    @repository(EnquiryItemRepository)
    public enquiryItemRepository: EnquiryItemRepository,
    @inject('services.DeliveryStatusService')
    private readonly deliveryStatusService: DeliveryStatusService,
    @inject('services.BatchWorkflowService')
    private readonly batchWorkflowService: BatchWorkflowService,
    @inject('services.BatchProductionService')
    private readonly batchProductionService: BatchProductionService,
  ) {}

  @get('/api/batches/machine-load')
  @response(200, {
    description: 'Active kg loaded on machine for same fabric (cross-enquiry)',
  })
  async getMachineLoad(
    @param.query.number('machineMasterId') machineMasterId: number,
    @param.query.string('fabricName') fabricName?: string,
  ): Promise<{loadKg: number; maxCapacity?: number | null}> {
    const loadKg = await this.batchWorkflowService.getMachineActiveLoadKg(
      machineMasterId,
      fabricName,
    );
    return {loadKg};
  }

  @get('/api/batches/summary/line/{enquiryItemId}')
  @response(200, {description: 'Batch summaries with status and machine hours'})
  async listSummariesForLine(
    @param.path.number('enquiryItemId') enquiryItemId: number,
  ) {
    const data = await this.batchProductionService.listSummariesForLine(enquiryItemId);
    return {success: true, data};
  }

  @post('/api/batches/{id}/move-to-delivery')
  @response(200, {description: 'Move completed batch to delivery queue'})
  async moveToDelivery(@param.path.number('id') id: number) {
    const data = await this.batchProductionService.moveToDelivery(id);
    return {success: true, data};
  }

  @post('/api/batches/{id}/mark-delivered')
  @response(200, {description: 'Mark batch as delivered from delivery section'})
  async markDelivered(
    @param.path.number('id') id: number,
    @inject(SecurityBindings.USER, {optional: true}) currentUser?: UserProfile,
  ) {
    const data = await this.batchProductionService.markDelivered(id);
    try {
      const batch = await this.batchRepository.findById(id);
      const ei = await this.enquiryItemRepository.findById(batch.enquiryItemId);
      const changedBy = currentUser?.username || currentUser?.name || 'system';
      await this.deliveryStatusService.cascade(
        id,
        batch.enquiryItemId,
        ei.enquiryId,
        changedBy,
      );
    } catch (err) {
      console.error('Delivery cascade failed:', err);
    }
    return {success: true, data};
  }

  @post('/api/batches')
  @response(200, {
    description: 'Batch model instance',
    content: {'application/json': {schema: getModelSchemaRef(Batch)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['enquiryItemId', 'quantity', 'machineMasterId'],
            properties: {
              enquiryItemId: {type: 'number'},
              quantity: {type: 'number'},
              remarks: {type: 'string'},
              machineMasterId: {type: 'number'},
            },
          },
        },
      },
    })
    batch: {
      enquiryItemId: number;
      quantity: number;
      remarks?: string;
      machineMasterId: number;
    },
  ): Promise<Batch> {
    return this.batchWorkflowService.createBatch(batch);
  }

  @get('/api/batches/count')
  @response(200, {
    description: 'Batch model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(@param.where(Batch) where?: Where<Batch>): Promise<Count> {
    return this.batchRepository.count(where);
  }

  @get('/api/batches')
  @response(200, {
    description: 'Array of Batch model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Batch, {includeRelations: true}),
        },
      },
    },
  })
  async find(@param.filter(Batch) filter?: Filter<Batch>): Promise<Batch[]> {
    return this.batchRepository.find(filter);
  }

  @patch('/api/batches')
  @response(200, {
    description: 'Batch PATCH success count',
    content: {'application/json': {schema: CountSchema}},
  })
  async updateAll(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Batch, {partial: true}),
        },
      },
    })
    batch: Batch,
    @param.where(Batch) where?: Where<Batch>,
  ): Promise<Count> {
    return this.batchRepository.updateAll(batch, where);
  }

  @get('/api/batches/{id}')
  @response(200, {
    description: 'Batch model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Batch, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(Batch, {exclude: 'where'}) filter?: FilterExcludingWhere<Batch>,
  ): Promise<Batch> {
    return this.batchRepository.findById(id, filter);
  }

  @patch('/api/batches/{id}')
  @response(204, {description: 'Batch PATCH success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Batch, {partial: true}),
        },
      },
    })
    batch: Batch,
    @inject(SecurityBindings.USER, {optional: true}) currentUser?: UserProfile,
  ): Promise<void> {
    await this.batchRepository.updateById(id, {
      ...batch,
      updatedAt: new Date().toISOString(),
    });

    if (
      typeof batch.status === 'string' &&
      String(batch.status).toLowerCase() === 'delivered'
    ) {
      try {
        const stored = await this.batchRepository.findById(id);
        const ei = await this.enquiryItemRepository.findById(stored.enquiryItemId);
        const changedBy = currentUser?.username || currentUser?.name || 'system';
        await this.deliveryStatusService.cascade(
          id,
          stored.enquiryItemId,
          ei.enquiryId,
          changedBy,
        );
      } catch (err) {
        console.error('Delivery cascade failed (manual batch update):', err);
      }
    }
  }

  @del('/api/batches/{id}')
  @response(204, {description: 'Batch DELETE success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.batchWorkflowService.deleteBatch(id);
  }
}
