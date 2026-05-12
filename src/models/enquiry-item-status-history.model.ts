import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'enquiry_item_status_history'},
  },
})
export class EnquiryItemStatusHistory extends Entity {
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
    type: 'string',
    postgresql: {columnName: 'previous_status', dataType: 'varchar', dataLength: 50},
  })
  previousStatus?: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'new_status', dataType: 'varchar', dataLength: 50},
  })
  newStatus: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'changed_by', dataType: 'varchar', dataLength: 255},
  })
  changedBy?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'changed_at', dataType: 'timestamp with time zone'},
  })
  changedAt?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'remarks', dataType: 'text'},
  })
  remarks?: string;

  constructor(data?: Partial<EnquiryItemStatusHistory>) {
    super(data);
  }
}

export interface EnquiryItemStatusHistoryRelations {
  // describe navigational properties here
}

export type EnquiryItemStatusHistoryWithRelations = EnquiryItemStatusHistory & EnquiryItemStatusHistoryRelations;
