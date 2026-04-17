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
  put,
  del,
  requestBody,
  response,
} from '@loopback/rest';
import {MlrMaster} from '../models';
import {MlrMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class MlrMasterController {
  constructor(
    @repository(MlrMasterRepository)
    public mlrMasterRepository: MlrMasterRepository,
  ) {}

  @post('/api/mlr-masters')
  @response(200, {
    description: 'MlrMaster model instance',
    content: {'application/json': {schema: getModelSchemaRef(MlrMaster)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(MlrMaster, {
            title: 'NewMlrMaster',
            exclude: ['id'],
            optional: ['mlrCode']
          }),
        },
      },
    })
    mlrMaster: Omit<MlrMaster, 'id'>,
  ): Promise<MlrMaster> {
    // Generate MLR Code safely (RCxxxxx format) - Color specific sequence
    if (!mlrMaster.mlrCode) {
      console.log('DEBUG: Generating MLR Code for colorMasterId:', mlrMaster.colorMasterId);
      
      // Find the latest RC number for this specific color
      const lastMlrForColor = await this.mlrMasterRepository.find({
        where: { colorMasterId: mlrMaster.colorMasterId },
        order: ['id DESC'],
        limit: 1
      });

      console.log('DEBUG: Last MLR found for color:', lastMlrForColor);

      let nextId = 10001;
      if (lastMlrForColor.length > 0) {
        const lastCode = lastMlrForColor[0].mlrCode;
        if (lastCode && lastCode.startsWith('RC')) {
          const numPart = parseInt(lastCode.replace('RC', ''), 10);
          console.log('DEBUG: Last numPart found:', numPart);
          if (!isNaN(numPart)) {
            nextId = numPart + 1;
          }
        }
      }
      mlrMaster.mlrCode = `RC${nextId}`;
      console.log('DEBUG: Generated mlrCode:', mlrMaster.mlrCode);
    }
    return this.mlrMasterRepository.create(mlrMaster);
  }

  @get('/api/mlr-masters/count')
  @response(200, {
    description: 'MlrMaster model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(MlrMaster) where?: Where<MlrMaster>,
  ): Promise<Count> {
    return this.mlrMasterRepository.count(where);
  }

  @get('/api/mlr-masters')
  @response(200, {
    description: 'Array of MlrMaster model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(MlrMaster, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(MlrMaster) filter?: Filter<MlrMaster>,
  ): Promise<MlrMaster[]> {
    return this.mlrMasterRepository.find(filter);
  }

  @patch('/api/mlr-masters')
  @response(200, {
    description: 'MlrMaster PATCH success count',
    content: {'application/json': {schema: CountSchema}},
  })
  async updateAll(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(MlrMaster, {partial: true}),
        },
      },
    })
    mlrMaster: MlrMaster,
    @param.where(MlrMaster) where?: Where<MlrMaster>,
  ): Promise<Count> {
    return this.mlrMasterRepository.updateAll(mlrMaster, where);
  }

  @get('/api/mlr-masters/{id}')
  @response(200, {
    description: 'MlrMaster model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(MlrMaster, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(MlrMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<MlrMaster>,
  ): Promise<MlrMaster> {
    return this.mlrMasterRepository.findById(id, filter);
  }

  @patch('/api/mlr-masters/{id}')
  @response(204, {
    description: 'MlrMaster PATCH success',
  })
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(MlrMaster, {partial: true}),
        },
      },
    })
    mlrMaster: MlrMaster,
  ): Promise<void> {
    await this.mlrMasterRepository.updateById(id, mlrMaster);
  }

  @put('/api/mlr-masters/{id}')
  @response(204, {
    description: 'MlrMaster PUT success',
  })
  async replaceById(
    @param.path.number('id') id: number,
    @requestBody() mlrMaster: MlrMaster,
  ): Promise<void> {
    await this.mlrMasterRepository.replaceById(id, mlrMaster);
  }

  @del('/api/mlr-masters/{id}')
  @response(204, {
    description: 'MlrMaster DELETE success',
  })
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.mlrMasterRepository.deleteById(id);
  }
}
