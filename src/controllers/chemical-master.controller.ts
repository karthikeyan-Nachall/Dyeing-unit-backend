import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response} from '@loopback/rest';
import {ChemicalMaster} from '../models';
import {ChemicalMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class ChemicalMasterController {
  constructor(
    @repository(ChemicalMasterRepository)
    public chemicalMasterRepository: ChemicalMasterRepository,
  ) {}

  @post('/api/chemical-masters')
  @response(200, {description: 'ChemicalMaster model instance', content: {'application/json': {schema: getModelSchemaRef(ChemicalMaster)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ChemicalMaster, {title: 'NewChemical', exclude: ['chemicalId']})}}})
    chemical: Omit<ChemicalMaster, 'chemicalId'>,
  ): Promise<ChemicalMaster> {
    return this.chemicalMasterRepository.create(chemical);
  }

  @get('/api/chemical-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(ChemicalMaster) where?: Where<ChemicalMaster>): Promise<Count> {
    return this.chemicalMasterRepository.count(where);
  }

  @get('/api/chemical-masters')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(ChemicalMaster)}}}})
  async find(@param.filter(ChemicalMaster) filter?: Filter<ChemicalMaster>): Promise<ChemicalMaster[]> {
    return this.chemicalMasterRepository.find(filter);
  }

  @patch('/api/chemical-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ChemicalMaster, {partial: true})}}})
    chemical: ChemicalMaster,
    @param.where(ChemicalMaster) where?: Where<ChemicalMaster>,
  ): Promise<Count> {
    return this.chemicalMasterRepository.updateAll(chemical, where);
  }

  @get('/api/chemical-masters/{id}')
  @response(200, {description: 'ChemicalMaster', content: {'application/json': {schema: getModelSchemaRef(ChemicalMaster)}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(ChemicalMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<ChemicalMaster>,
  ): Promise<ChemicalMaster> {
    return this.chemicalMasterRepository.findById(id, filter);
  }

  @patch('/api/chemical-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ChemicalMaster, {partial: true})}}})
    chemical: ChemicalMaster,
  ): Promise<void> {
    await this.chemicalMasterRepository.updateById(id, chemical);
  }

  @put('/api/chemical-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() chemical: ChemicalMaster): Promise<void> {
    await this.chemicalMasterRepository.replaceById(id, chemical);
  }

  @del('/api/chemical-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.chemicalMasterRepository.deleteById(id);
  }
}
