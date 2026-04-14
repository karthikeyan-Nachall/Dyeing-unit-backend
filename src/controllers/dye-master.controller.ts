import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response} from '@loopback/rest';
import {DyeMaster} from '../models';
import {DyeMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class DyeMasterController {
  constructor(
    @repository(DyeMasterRepository)
    public dyeMasterRepository: DyeMasterRepository,
  ) {}

  @post('/dye-masters')
  @response(200, {description: 'DyeMaster model instance', content: {'application/json': {schema: getModelSchemaRef(DyeMaster)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(DyeMaster, {title: 'NewDye', exclude: ['dyeId']})}}})
    dye: Omit<DyeMaster, 'dyeId'>,
  ): Promise<DyeMaster> {
    return this.dyeMasterRepository.create(dye);
  }

  @get('/dye-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(DyeMaster) where?: Where<DyeMaster>): Promise<Count> {
    return this.dyeMasterRepository.count(where);
  }

  @get('/dye-masters')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(DyeMaster)}}}})
  async find(@param.filter(DyeMaster) filter?: Filter<DyeMaster>): Promise<DyeMaster[]> {
    return this.dyeMasterRepository.find(filter);
  }

  @patch('/dye-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(DyeMaster, {partial: true})}}})
    dye: DyeMaster,
    @param.where(DyeMaster) where?: Where<DyeMaster>,
  ): Promise<Count> {
    return this.dyeMasterRepository.updateAll(dye, where);
  }

  @get('/dye-masters/{id}')
  @response(200, {description: 'DyeMaster', content: {'application/json': {schema: getModelSchemaRef(DyeMaster)}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(DyeMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<DyeMaster>,
  ): Promise<DyeMaster> {
    return this.dyeMasterRepository.findById(id, filter);
  }

  @patch('/dye-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(DyeMaster, {partial: true})}}})
    dye: DyeMaster,
  ): Promise<void> {
    await this.dyeMasterRepository.updateById(id, dye);
  }

  @put('/dye-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() dye: DyeMaster): Promise<void> {
    await this.dyeMasterRepository.replaceById(id, dye);
  }

  @del('/dye-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.dyeMasterRepository.deleteById(id);
  }
}
