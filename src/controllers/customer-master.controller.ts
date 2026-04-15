import {
  Count,
  CountSchema,
  Filter,
  FilterExcludingWhere,
  repository,
  Where,
} from '@loopback/repository';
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
} from '@loopback/rest';
import {CustomerMaster} from '../models';
import {CustomerMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class CustomerMasterController {
  constructor(
    @repository(CustomerMasterRepository)
    public customerMasterRepository: CustomerMasterRepository,
  ) {}

  @post('/api/customer-masters')
  @response(200, {
    description: 'CustomerMaster model instance',
    content: {'application/json': {schema: getModelSchemaRef(CustomerMaster)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(CustomerMaster, {
            title: 'NewCustomerMaster',
            exclude: ['customerId'],
          }),
        },
      },
    })
    customerMaster: Omit<CustomerMaster, 'customerId'>,
  ): Promise<CustomerMaster> {
    return this.customerMasterRepository.create(customerMaster);
  }

  @get('/api/customer-masters/count')
  @response(200, {description: 'CustomerMaster model count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(CustomerMaster) where?: Where<CustomerMaster>): Promise<Count> {
    return this.customerMasterRepository.count(where);
  }

  @get('/api/customer-masters')
  @response(200, {
    description: 'Array of CustomerMaster model instances',
    content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(CustomerMaster, {includeRelations: true})}}},
  })
  async find(@param.filter(CustomerMaster) filter?: Filter<CustomerMaster>): Promise<CustomerMaster[]> {
    return this.customerMasterRepository.find(filter);
  }

  @patch('/api/customer-masters')
  @response(200, {description: 'CustomerMaster PATCH success count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(CustomerMaster, {partial: true})}}})
    customerMaster: CustomerMaster,
    @param.where(CustomerMaster) where?: Where<CustomerMaster>,
  ): Promise<Count> {
    return this.customerMasterRepository.updateAll(customerMaster, where);
  }

  @get('/api/customer-masters/{id}')
  @response(200, {
    description: 'CustomerMaster model instance',
    content: {'application/json': {schema: getModelSchemaRef(CustomerMaster, {includeRelations: true})}},
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(CustomerMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<CustomerMaster>,
  ): Promise<CustomerMaster> {
    return this.customerMasterRepository.findById(id, filter);
  }

  @patch('/api/customer-masters/{id}')
  @response(204, {description: 'CustomerMaster PATCH success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(CustomerMaster, {partial: true})}}})
    customerMaster: CustomerMaster,
  ): Promise<void> {
    await this.customerMasterRepository.updateById(id, customerMaster);
  }

  @put('/api/customer-masters/{id}')
  @response(204, {description: 'CustomerMaster PUT success'})
  async replaceById(
    @param.path.number('id') id: number,
    @requestBody() customerMaster: CustomerMaster,
  ): Promise<void> {
    await this.customerMasterRepository.replaceById(id, customerMaster);
  }

  @del('/api/customer-masters/{id}')
  @response(204, {description: 'CustomerMaster DELETE success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.customerMasterRepository.deleteById(id);
  }
}
