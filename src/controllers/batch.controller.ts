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

@authenticate('jwt')
export class BatchController {
  constructor(
    @repository(BatchRepository)
    public batchRepository : BatchRepository,
    @repository(EnquiryItemRepository)
    public enquiryItemRepository : EnquiryItemRepository,
    @inject('services.DeliveryStatusService')
    private readonly deliveryStatusService: DeliveryStatusService,
  ) {}

  @post('/api/batches')
  @response(200, {
    description: 'Batch model instance',
    content: {'application/json': {schema: getModelSchemaRef(Batch)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Batch, {
            title: 'NewBatch',
            exclude: ['id', 'batchId', 'createdAt', 'updatedAt'],
          }),
        },
      },
    })
    batch: Omit<Batch, 'id'>,
  ): Promise<Batch> {
    // Generate Unique Batch ID: BT-{EnquiryNo}-{Sequence}
    const ei = await this.enquiryItemRepository.findById(batch.enquiryItemId);
    const enqNo = 10000 + ei.enquiryId;
    const count = await this.batchRepository.count({enquiryItemId: batch.enquiryItemId});
    const uniquePart = (count.count + 1).toString().padStart(4, '0');
    const batchId = `BT-${enqNo}-${uniquePart}`;

    return this.batchRepository.create({
      ...batch,
      batchId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  @get('/api/batches/count')
  @response(200, {
    description: 'Batch model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(Batch) where?: Where<Batch>,
  ): Promise<Count> {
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
  async find(
    @param.filter(Batch) filter?: Filter<Batch>,
  ): Promise<Batch[]> {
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
    @param.filter(Batch, {exclude: 'where'}) filter?: FilterExcludingWhere<Batch>
  ): Promise<Batch> {
    return this.batchRepository.findById(id, filter);
  }

  @patch('/api/batches/{id}')
  @response(204, {
    description: 'Batch PATCH success',
  })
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

    // When a batch's status is touched (e.g. an admin marks it Delivered
    // manually), re-evaluate the enquiry-item / enquiry layers so the change
    // propagates upward through the same centralized rules used by stage
    // completion.
    if (
      typeof batch.status === 'string' &&
      String(batch.status).toLowerCase() === 'delivered'
    ) {
      try {
        const stored = await this.batchRepository.findById(id);
        const ei = await this.enquiryItemRepository.findById(stored.enquiryItemId);
        const changedBy =
          currentUser?.username || currentUser?.name || 'system';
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
  @response(204, {
    description: 'Batch DELETE success',
  })
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.batchRepository.deleteById(id);
  }
}
