import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'enquiry_item_saved_mlr'},
  },
})
export class EnquiryItemSavedMlr extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_id', dataType: 'integer'},
  })
  enquiryId: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_item_id', dataType: 'integer'},
  })
  enquiryItemId: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'customer_id', dataType: 'integer'},
  })
  customerId: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'mlr_id', dataType: 'integer'},
  })
  mlrId: number;

  @property({
    type: 'array',
    itemType: 'object',
    default: () => [],
    postgresql: {columnName: 'recipe', dataType: 'jsonb'},
  })
  recipe?: object[];

  @property({
    type: 'array',
    itemType: 'object',
    default: () => [],
    postgresql: {columnName: 'cost_breakdown', dataType: 'jsonb'},
  })
  costBreakdown?: object[];

  @property({
    type: 'number',
    postgresql: {columnName: 'total_cost', dataType: 'decimal', precision: 16, scale: 4},
  })
  totalCost?: number;

  @property({
    type: 'array',
    itemType: 'number',
    default: () => [],
    postgresql: {columnName: 'process_route_ids', dataType: 'jsonb'},
  })
  processRouteIds?: number[];

  @property({
    type: 'array',
    itemType: 'number',
    default: () => [],
    postgresql: {columnName: 'finish_route_ids', dataType: 'jsonb'},
  })
  finishRouteIds?: number[];

  @property({
    type: 'date',
    postgresql: {columnName: 'created_at', dataType: 'timestamptz'},
  })
  createdAt?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'updated_at', dataType: 'timestamptz'},
  })
  updatedAt?: string;

  constructor(data?: Partial<EnquiryItemSavedMlr>) {
    super(data);
  }
}
