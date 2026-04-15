import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response} from '@loopback/rest';
import {LabMaster} from '../models';
import {LabMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class LabMasterController {
  constructor(
    @repository(LabMasterRepository)
    public labMasterRepository: LabMasterRepository,
  ) {}

  @post('/api/lab-masters')
  @response(200, {description: 'LabMaster model instance', content: {'application/json': {schema: getModelSchemaRef(LabMaster)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(LabMaster, {title: 'NewLab', exclude: ['labMasterId']})}}})
    lab: Omit<LabMaster, 'labMasterId'>,
  ): Promise<LabMaster> {
    return this.labMasterRepository.create(lab);
  }

  @get('/api/lab-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(LabMaster) where?: Where<LabMaster>): Promise<Count> {
    return this.labMasterRepository.count(where);
  }

  @get('/api/lab-masters')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(LabMaster, {includeRelations: true})}}}})
  async find(@param.filter(LabMaster) filter?: Filter<LabMaster>): Promise<LabMaster[]> {
    return this.labMasterRepository.find(filter);
  }

  @patch('/api/lab-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(LabMaster, {partial: true})}}})
    lab: LabMaster,
    @param.where(LabMaster) where?: Where<LabMaster>,
  ): Promise<Count> {
    return this.labMasterRepository.updateAll(lab, where);
  }

  @get('/api/lab-masters/{id}')
  @response(200, {description: 'LabMaster', content: {'application/json': {schema: getModelSchemaRef(LabMaster, {includeRelations: true})}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(LabMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<LabMaster>,
  ): Promise<LabMaster> {
    return this.labMasterRepository.findById(id, filter);
  }

  @patch('/api/lab-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(LabMaster, {partial: true})}}})
    lab: LabMaster,
  ): Promise<void> {
    await this.labMasterRepository.updateById(id, lab);
  }

  @put('/api/lab-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() lab: LabMaster): Promise<void> {
    await this.labMasterRepository.replaceById(id, lab);
  }

  @del('/api/lab-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.labMasterRepository.deleteById(id);
  }
}
