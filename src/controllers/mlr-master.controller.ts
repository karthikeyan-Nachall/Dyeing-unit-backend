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
  HttpErrors,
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
    // Generate MLR Code safely (MLRxxxxx format) - Color specific sequence
    if (!mlrMaster.mlrCode) {
      try {
        const colorId = Number(mlrMaster.colorMasterId);
        if (isNaN(colorId)) {
          throw new HttpErrors.BadRequest('Valid colorMasterId is required for MLR generation');
        }


        
        // Find the latest MLR number for this specific color
        const latestMlr = await this.mlrMasterRepository.findOne({
          where: { colorMasterId: colorId },
          order: ['id DESC'],
        });

        

        let nextId = 10001;
        if (latestMlr) {
          const lastCode = latestMlr.mlrCode;
          if (lastCode && (lastCode.startsWith('MLR') || lastCode.startsWith('RC'))) {
            // Support both MLR and legacy RC numbers for incrementing
            const numPart = parseInt(lastCode.replace('MLR', '').replace('RC', ''), 10);
            if (!isNaN(numPart)) {
              nextId = numPart + 1;
            }
          }
        }
        
        mlrMaster.mlrCode = `MLR${nextId}`;
        

      } catch (err: any) {
        console.error('ERROR during MLR generation:', err);
        if (err instanceof HttpErrors.HttpError) throw err;
        throw new HttpErrors.InternalServerError(`Failed to generate MLR code: ${err.message}`);
      }
    }
    
    try {
      return await this.mlrMasterRepository.create(mlrMaster);
    } catch (err: any) {
      console.error('ERROR creating MlrMaster:', err);
      throw new HttpErrors.InternalServerError(`Database error creating MLR: ${err.message}`);
    }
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
