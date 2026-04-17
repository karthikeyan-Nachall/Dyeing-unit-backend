import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response, HttpErrors} from '@loopback/rest';
import {ColorMaster} from '../models';
import {ColorMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class ColorMasterController {
  constructor(
    @repository(ColorMasterRepository)
    public colorMasterRepository: ColorMasterRepository,
  ) {}

  @post('/api/color-masters')
  @response(200, {description: 'ColorMaster model instance', content: {'application/json': {schema: getModelSchemaRef(ColorMaster)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ColorMaster, {title: 'NewColor', exclude: ['colorMasterId']})}}})
    color: Omit<ColorMaster, 'colorMasterId'>,
  ): Promise<ColorMaster> {
    return this.colorMasterRepository.create(color);
  }

  @get('/api/color-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(ColorMaster) where?: Where<ColorMaster>): Promise<Count> {
    return this.colorMasterRepository.count(where);
  }

  @get('/api/color-masters')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(ColorMaster)}}}})
  async find(@param.filter(ColorMaster) filter?: Filter<ColorMaster>): Promise<ColorMaster[]> {
    return this.colorMasterRepository.find(filter);
  }

  @patch('/api/color-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ColorMaster, {partial: true})}}})
    color: ColorMaster,
    @param.where(ColorMaster) where?: Where<ColorMaster>,
  ): Promise<Count> {
    return this.colorMasterRepository.updateAll(color, where);
  }

  @get('/api/color-masters/{id}')
  @response(200, {description: 'ColorMaster', content: {'application/json': {schema: getModelSchemaRef(ColorMaster, {includeRelations: true})}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(ColorMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<ColorMaster>,
  ): Promise<ColorMaster> {
    return this.colorMasterRepository.findById(id, filter);
  }

  @patch('/api/color-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ColorMaster, {partial: true})}}})
    color: ColorMaster,
  ): Promise<void> {
    await this.colorMasterRepository.updateById(id, color);
  }

  @put('/api/color-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() color: ColorMaster): Promise<void> {
    await this.colorMasterRepository.replaceById(id, color);
  }

  @del('/api/color-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    const mlrRecords = await this.colorMasterRepository.mlrMasters(id).find();
    if (mlrRecords && mlrRecords.length > 0) {
      throw new HttpErrors.Conflict('Cannot delete ColorMaster because it has associated MlrMasters.');
    }
    await this.colorMasterRepository.deleteById(id);
  }
}
