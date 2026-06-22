import {
  Count,
  CountSchema,
  Filter,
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
import {Lot} from '../models';
import {LotRepository, EnquiryItemRepository} from '../repositories';
import {LotInwardService} from '../services/lot-inward.service';
import {authenticate} from '@loopback/authentication';
import {inject} from '@loopback/core';

@authenticate('jwt')
export class LotController {
  constructor(
    @repository(LotRepository)
    public lotRepository : LotRepository,
    @repository(EnquiryItemRepository)
    public enquiryItemRepository: EnquiryItemRepository,
    @inject('services.LotInwardService')
    public lotInwardService: LotInwardService,
  ) {}

  @post('/api/lots')
  @response(200, {
    description: 'Lot model instance',
    content: {'application/json': {schema: getModelSchemaRef(Lot)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Lot, {
            title: 'NewLot',
            exclude: ['id'],
          }),
        },
      },
    })
    lot: Omit<Lot, 'id'>,
  ): Promise<Lot> {
    const res = await this.lotRepository.create(lot);
    
    // Propagate lotStatus to linked Enquiry Item
    if (lot.enquiryItemId && lot.lotStatus) {
      const updateData: any = { lotStatus: lot.lotStatus };
      
      // If lot is received, update the main status to 'Lot Received' (9)
      if (lot.lotStatus === 'Lot In') {
        updateData.status = 9;
      }
      
      await this.enquiryItemRepository.updateById(lot.enquiryItemId, updateData);
    }
    
    return res;
  }

  @get('/api/lots/count')
  @response(200, {
    description: 'Lot model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(Lot) where?: Where<Lot>,
  ): Promise<Count> {
    return this.lotRepository.count(where);
  }

  @get('/api/lots')
  @response(200, {
    description: 'Array of Lot model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Lot, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(Lot) filter?: Filter<Lot>,
  ): Promise<Lot[]> {
    return this.lotRepository.find(filter);
  }

  @patch('/api/lots')
  @response(200, {
    description: 'Lot PATCH success count',
    content: {'application/json': {schema: CountSchema}},
  })
  async updateAll(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Lot, {partial: true}),
        },
      },
    })
    lot: Lot,
    @param.where(Lot) where?: Where<Lot>,
  ): Promise<Count> {
    return this.lotRepository.updateAll(lot, where);
  }

  @get('/api/lots/{id}')
  @response(200, {
    description: 'Lot model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Lot, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(Lot, {exclude: 'where'}) filter?: Filter<Lot>
  ): Promise<Lot> {
    return this.lotRepository.findById(id, filter);
  }

  @patch('/api/lots/{id}')
  @response(204, {
    description: 'Lot PATCH success',
  })
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Lot, {partial: true}),
        },
      },
    })
    lot: Lot,
  ): Promise<void> {
    await this.lotRepository.updateById(id, lot);

    // Propagate lotStatus to linked Enquiry Item
    if (lot.lotStatus) {
      const existing = await this.lotRepository.findById(id);
      if (existing.enquiryItemId) {
        const updateData: any = { lotStatus: lot.lotStatus };
        
        // If lot is received, update the main status to 'Lot Received' (9)
        if (lot.lotStatus === 'Lot In') {
          updateData.status = 9;
        }
        
        await this.enquiryItemRepository.updateById(existing.enquiryItemId, updateData);
      }
    }
  }

  @patch('/api/lots/{id}/map-production-order')
  @response(200, {
    description: 'Lot mapped to production order and enquiry line',
    content: {'application/json': {schema: getModelSchemaRef(Lot)}},
  })
  async mapProductionOrder(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['productionOrderId'],
            properties: {
              productionOrderId: {type: 'number'},
              enquiryId: {type: 'number'},
              enquiryItemId: {type: 'number'},
            },
          },
        },
      },
    })
    body: {productionOrderId: number; enquiryId?: number; enquiryItemId?: number},
  ): Promise<Lot> {
    return this.lotInwardService.mapProductionOrder(id, body);
  }

  @del('/api/lots/{id}')
  @response(204, {
    description: 'Lot DELETE success',
  })
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.lotRepository.deleteById(id);
  }
}
