import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response} from '@loopback/rest';
import {ProcessRoute} from '../models';
import {ProcessRouteRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class ProcessRouteController {
  constructor(
    @repository(ProcessRouteRepository)
    public processRouteRepository: ProcessRouteRepository,
  ) {}

  @post('/api/process-routes')
  @response(200, {description: 'ProcessRoute model instance', content: {'application/json': {schema: getModelSchemaRef(ProcessRoute)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ProcessRoute, {title: 'NewProcessRoute', exclude: ['routeId']})}}})
    processRoute: Omit<ProcessRoute, 'routeId'>,
  ): Promise<ProcessRoute> {
    return this.processRouteRepository.create(processRoute);
  }

  @get('/api/process-routes/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(ProcessRoute) where?: Where<ProcessRoute>): Promise<Count> {
    return this.processRouteRepository.count(where);
  }

  @get('/api/process-routes')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(ProcessRoute)}}}})
  async find(@param.filter(ProcessRoute) filter?: Filter<ProcessRoute>): Promise<ProcessRoute[]> {
    return this.processRouteRepository.find(filter);
  }

  @get('/api/process-routes/{id}')
  @response(200, {description: 'ProcessRoute', content: {'application/json': {schema: getModelSchemaRef(ProcessRoute)}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(ProcessRoute, {exclude: 'where'}) filter?: FilterExcludingWhere<ProcessRoute>,
  ): Promise<ProcessRoute> {
    return this.processRouteRepository.findById(id, filter);
  }

  @patch('/api/process-routes/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ProcessRoute, {partial: true})}}})
    processRoute: ProcessRoute,
  ): Promise<void> {
    await this.processRouteRepository.updateById(id, processRoute);
  }

  @del('/api/process-routes/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.processRouteRepository.deleteById(id);
  }
}
