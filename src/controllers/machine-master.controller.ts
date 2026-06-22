import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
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
import {MachineMaster} from '../models';
import {MachineMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class MachineMasterController {
  constructor(
    @repository(MachineMasterRepository)
    public machineMasterRepository: MachineMasterRepository,
  ) {}

  private async nextMachineCode(): Promise<string> {
    const latest = await this.machineMasterRepository.findOne({
      order: ['machineMasterId DESC'],
    });
    let nextNum = 10001;
    if (latest?.machineCode) {
      const match = latest.machineCode.match(/^MA(\d+)/);
      if (match?.[1]) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }
    return `MA${nextNum}`;
  }

  @post('/api/machine-masters')
  @response(200, {
    description: 'MachineMaster model instance',
    content: {'application/json': {schema: getModelSchemaRef(MachineMaster)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(MachineMaster, {
            title: 'NewMachineMaster',
            exclude: ['machineMasterId', 'machineCode', 'createdAt', 'updatedAt'],
          }),
        },
      },
    })
    machine: Omit<MachineMaster, 'machineMasterId'>,
  ): Promise<MachineMaster> {
    if (!machine.machineName?.trim()) {
      throw new HttpErrors.BadRequest('Machine name is required');
    }
    machine.machineCode = await this.nextMachineCode();
    machine.isActive = machine.isActive ?? true;
    return this.machineMasterRepository.create(machine);
  }

  @get('/api/machine-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(MachineMaster) where?: Where<MachineMaster>): Promise<Count> {
    return this.machineMasterRepository.count(where);
  }

  @get('/api/machine-masters')
  @response(200, {
    description: 'Array of MachineMaster model instances',
    content: {
      'application/json': {
        schema: {type: 'array', items: getModelSchemaRef(MachineMaster, {includeRelations: true})},
      },
    },
  })
  async find(@param.filter(MachineMaster) filter?: Filter<MachineMaster>): Promise<MachineMaster[]> {
    return this.machineMasterRepository.find(filter);
  }

  @patch('/api/machine-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({
      content: {'application/json': {schema: getModelSchemaRef(MachineMaster, {partial: true})}},
    })
    machine: MachineMaster,
    @param.where(MachineMaster) where?: Where<MachineMaster>,
  ): Promise<Count> {
    return this.machineMasterRepository.updateAll(machine, where);
  }

  @get('/api/machine-masters/{id}')
  @response(200, {
    description: 'MachineMaster model instance',
    content: {'application/json': {schema: getModelSchemaRef(MachineMaster, {includeRelations: true})}},
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(MachineMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<MachineMaster>,
  ): Promise<MachineMaster> {
    return this.machineMasterRepository.findById(id, filter);
  }

  @patch('/api/machine-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({
      content: {'application/json': {schema: getModelSchemaRef(MachineMaster, {partial: true})}},
    })
    machine: MachineMaster,
  ): Promise<void> {
    machine.updatedAt = new Date().toISOString();
    await this.machineMasterRepository.updateById(id, machine);
  }

  @put('/api/machine-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(
    @param.path.number('id') id: number,
    @requestBody() machine: MachineMaster,
  ): Promise<void> {
    await this.machineMasterRepository.replaceById(id, machine);
  }

  @del('/api/machine-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.machineMasterRepository.deleteById(id);
  }
}
