import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    postgresql: {table: 'batch'},
  },
})
export class Batch extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
  })
  id?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'batch_id'},
  })
  batchId: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_item_id'},
  })
  enquiryItemId: number;

  @property({
    type: 'number',
    required: true,
  })
  quantity: number;

  @property({
    type: 'string',
    default: 'Pending',
  })
  status?: string;

  @property({
    type: 'string',
  })
  remarks?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'created_at'},
  })
  createdAt?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'updated_at'},
  })
  updatedAt?: string;

  constructor(data?: Partial<Batch>) {
    super(data);
  }
}

export interface BatchRelations {
  // describe navigational properties here
}

export type BatchWithRelations = Batch & BatchRelations;
