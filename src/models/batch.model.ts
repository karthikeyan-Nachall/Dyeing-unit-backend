import {Entity, model, property, belongsTo} from '@loopback/repository';
import {MachineMaster} from './machine-master.model';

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

  @belongsTo(
    () => MachineMaster,
    {name: 'machine'},
    {
      type: 'number',
      postgresql: {columnName: 'machine_master_id', dataType: 'integer'},
    },
  )
  machineMasterId?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'delivery_challan_no', dataType: 'varchar', dataLength: 128},
  })
  deliveryChallanNo?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'order_id', dataType: 'integer'},
  })
  orderId?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'enquiry_id', dataType: 'integer'},
  })
  enquiryId?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'lot_id', dataType: 'integer'},
  })
  lotId?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'inward_dc_number', dataType: 'varchar', dataLength: 128},
  })
  inwardDcNumber?: string;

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
  machine?: MachineMaster;
}

export type BatchWithRelations = Batch & BatchRelations;
