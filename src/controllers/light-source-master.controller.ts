import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response} from '@loopback/rest';
import {LightSourceMaster} from '../models';
import {LightSourceMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class LightSourceMasterController {
  constructor(
    @repository(LightSourceMasterRepository)
    public lightSourceMasterRepository: LightSourceMasterRepository,
  ) {}

  @post('/api/light-source-masters')
  @response(200, {description: 'LightSourceMaster model instance', content: {'application/json': {schema: getModelSchemaRef(LightSourceMaster)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(LightSourceMaster, {title: 'NewLightSource', exclude: ['lightSourceId']})}}})
    lightSource: Omit<LightSourceMaster, 'lightSourceId'>,
  ): Promise<LightSourceMaster> {
    return this.lightSourceMasterRepository.create(lightSource);
  }

  @get('/api/light-source-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(LightSourceMaster) where?: Where<LightSourceMaster>): Promise<Count> {
    return this.lightSourceMasterRepository.count(where);
  }

  @get('/api/light-source-masters')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(LightSourceMaster)}}}})
  async find(@param.filter(LightSourceMaster) filter?: Filter<LightSourceMaster>): Promise<LightSourceMaster[]> {
    return this.lightSourceMasterRepository.find(filter);
  }

  @patch('/api/light-source-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(LightSourceMaster, {partial: true})}}})
    lightSource: LightSourceMaster,
    @param.where(LightSourceMaster) where?: Where<LightSourceMaster>,
  ): Promise<Count> {
    return this.lightSourceMasterRepository.updateAll(lightSource, where);
  }

  @get('/api/light-source-masters/{id}')
  @response(200, {description: 'LightSourceMaster', content: {'application/json': {schema: getModelSchemaRef(LightSourceMaster)}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(LightSourceMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<LightSourceMaster>,
  ): Promise<LightSourceMaster> {
    return this.lightSourceMasterRepository.findById(id, filter);
  }

  @patch('/api/light-source-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(LightSourceMaster, {partial: true})}}})
    lightSource: LightSourceMaster,
  ): Promise<void> {
    await this.lightSourceMasterRepository.updateById(id, lightSource);
  }

  @put('/api/light-source-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() lightSource: LightSourceMaster): Promise<void> {
    await this.lightSourceMasterRepository.replaceById(id, lightSource);
  }

  @del('/api/light-source-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.lightSourceMasterRepository.deleteById(id);
  }
}
