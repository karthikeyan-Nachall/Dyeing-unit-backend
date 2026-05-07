import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response} from '@loopback/rest';
import { FinishRoute } from '../models/finish-route.model';
import { FinishRouteRepository } from '../repositories/finish-route.repository';
import {authenticate} from '@loopback/authentication';


@authenticate('jwt')
export class FinishRouteController {
  constructor(
    @repository(FinishRouteRepository)
    public finishRouteRepository: FinishRouteRepository,
  ) {}

  @post('/api/finish-routes')
  @response(200, {description: 'FinishRoute model instance', content: {'application/json': {schema: getModelSchemaRef(FinishRoute)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(FinishRoute, {title: 'NewFinishRoute', exclude: ['routeId']})}}})
    finishRoute: Omit<FinishRoute, 'routeId'>,
  ): Promise<FinishRoute> {
    return this.finishRouteRepository.create(finishRoute);
  }

  @get('/api/finish-routes/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(FinishRoute) where?: Where<FinishRoute>): Promise<Count> {
    return this.finishRouteRepository.count(where);
  }

  @get('/api/finish-routes')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(FinishRoute)}}}})
  async find(@param.filter(FinishRoute) filter?: Filter<FinishRoute>): Promise<FinishRoute[]> {
    return this.finishRouteRepository.find(filter);
  }

  @get('/api/finish-routes/{id}')
  @response(200, {description: 'FinishRoute', content: {'application/json': {schema: getModelSchemaRef(FinishRoute  )}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(FinishRoute, {exclude: 'where'}) filter?: FilterExcludingWhere< FinishRoute>,
  ): Promise<FinishRoute> {
    return this.finishRouteRepository.findById(id, filter);
  }

  @patch('/api/finish-routes/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(FinishRoute, {partial: true})}}})
    finishRoute: FinishRoute,
  ): Promise<void> {
    await this.finishRouteRepository.updateById(id, finishRoute);
  }

  @del('/api/finish-routes/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.finishRouteRepository.deleteById(id);
  }
}
