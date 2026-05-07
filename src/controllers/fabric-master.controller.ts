import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response} from '@loopback/rest';
import {FabricMaster} from '../models';
import {FabricMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class FabricMasterController {
  constructor(
    @repository(FabricMasterRepository)
    public fabricMasterRepository: FabricMasterRepository,
  ) {}

  @post('/api/fabric-masters')
  @response(200, {description: 'FabricMaster model instance', content: {'application/json': {schema: getModelSchemaRef(FabricMaster)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(FabricMaster, {title: 'NewFabric', exclude: ['fabricId']})}}})
    fabric: Omit<FabricMaster, 'fabricId'>,
  ): Promise<FabricMaster> {
    return this.fabricMasterRepository.create(fabric);
  }

  @get('/api/fabric-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(FabricMaster) where?: Where<FabricMaster>): Promise<Count> {
    return this.fabricMasterRepository.count(where);
  }

  @get('/api/fabric-masters')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(FabricMaster)}}}})
  async find(@param.filter(FabricMaster) filter?: Filter<FabricMaster>): Promise<FabricMaster[]> {
    return this.fabricMasterRepository.find(filter);
  }

  @patch('/api/fabric-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(FabricMaster, {partial: true})}}})
    fabric: FabricMaster,
    @param.where(FabricMaster) where?: Where<FabricMaster>,
  ): Promise<Count> {
    return this.fabricMasterRepository.updateAll(fabric, where);
  }

  @get('/api/fabric-masters/{id}')
  @response(200, {description: 'FabricMaster', content: {'application/json': {schema: getModelSchemaRef(FabricMaster)}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(FabricMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<FabricMaster>,
  ): Promise<FabricMaster> {
    return this.fabricMasterRepository.findById(id, filter);
  }

  @patch('/api/fabric-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(FabricMaster, {partial: true})}}})
    fabric: FabricMaster,
  ): Promise<void> {
    await this.fabricMasterRepository.updateById(id, fabric);
  }

  @put('/api/fabric-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() fabric: FabricMaster): Promise<void> {
    await this.fabricMasterRepository.replaceById(id, fabric);
  }

  @del('/api/fabric-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.fabricMasterRepository.deleteById(id);
  }
}
