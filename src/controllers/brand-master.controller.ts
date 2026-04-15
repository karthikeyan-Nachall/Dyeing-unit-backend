import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response} from '@loopback/rest';
import {BrandMaster} from '../models';
import {BrandMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class BrandMasterController {
  constructor(
    @repository(BrandMasterRepository)
    public brandMasterRepository: BrandMasterRepository,
  ) {}

  @post('/api/brand-masters')
  @response(200, {description: 'BrandMaster model instance', content: {'application/json': {schema: getModelSchemaRef(BrandMaster)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(BrandMaster, {title: 'NewBrand', exclude: ['brandId']})}}})
    brand: Omit<BrandMaster, 'brandId'>,
  ): Promise<BrandMaster> {
    return this.brandMasterRepository.create(brand);
  }

  @get('/api/brand-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(BrandMaster) where?: Where<BrandMaster>): Promise<Count> {
    return this.brandMasterRepository.count(where);
  }

  @get('/api/brand-masters')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(BrandMaster)}}}})
  async find(@param.filter(BrandMaster) filter?: Filter<BrandMaster>): Promise<BrandMaster[]> {
    return this.brandMasterRepository.find(filter);
  }

  @patch('/api/brand-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(BrandMaster, {partial: true})}}})
    brand: BrandMaster,
    @param.where(BrandMaster) where?: Where<BrandMaster>,
  ): Promise<Count> {
    return this.brandMasterRepository.updateAll(brand, where);
  }

  @get('/api/brand-masters/{id}')
  @response(200, {description: 'BrandMaster', content: {'application/json': {schema: getModelSchemaRef(BrandMaster)}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(BrandMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<BrandMaster>,
  ): Promise<BrandMaster> {
    return this.brandMasterRepository.findById(id, filter);
  }

  @patch('/api/brand-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(BrandMaster, {partial: true})}}})
    brand: BrandMaster,
  ): Promise<void> {
    await this.brandMasterRepository.updateById(id, brand);
  }

  @put('/api/brand-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() brand: BrandMaster): Promise<void> {
    await this.brandMasterRepository.replaceById(id, brand);
  }

  @del('/api/brand-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.brandMasterRepository.deleteById(id);
  }
}
