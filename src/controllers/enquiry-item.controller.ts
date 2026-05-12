import {
  repository,
  Filter,
  FilterExcludingWhere,
} from '@loopback/repository';
import {
  param,
  get,
  getModelSchemaRef,
  response,
} from '@loopback/rest';
import {EnquiryItem} from '../models';
import {EnquiryItemRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class EnquiryItemController {
  constructor(
    @repository(EnquiryItemRepository)
    public enquiryItemRepository : EnquiryItemRepository,
  ) {}

  @get('/api/enquiry-items')
  @response(200, {
    description: 'Array of EnquiryItem model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(EnquiryItem, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(EnquiryItem) filter?: Filter<EnquiryItem>,
  ): Promise<EnquiryItem[]> {
    return this.enquiryItemRepository.find(filter);
  }

  @get('/api/enquiry-items/{id}')
  @response(200, {
    description: 'EnquiryItem model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(EnquiryItem, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(EnquiryItem, {exclude: 'where'}) filter?: FilterExcludingWhere<EnquiryItem>
  ): Promise<EnquiryItem> {
    return this.enquiryItemRepository.findById(id, filter);
  }
}
