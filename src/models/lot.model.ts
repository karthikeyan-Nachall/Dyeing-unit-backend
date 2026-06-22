import {Entity, model, property, belongsTo} from '@loopback/repository';
import {Enquiry} from './enquiry.model';
import {EnquiryItem} from './enquiry-item.model';
import {CustomerMaster} from './customer-master.model';
import {Order} from './order.model';
import {MlrMaster} from './mlr-master.model';
import {UserManagement} from './user-management.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'lot'},
  },
})
export class Lot extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @belongsTo(
    () => Enquiry,
    {name: 'enquiry'},
    {
      type: 'number',
      postgresql: {columnName: 'enquiry_id', dataType: 'integer'},
    },
  )
  enquiryId?: number;

  @belongsTo(
    () => EnquiryItem,
    {name: 'enquiryItem'},
    {
      type: 'number',
      postgresql: {columnName: 'enquiry_item_id', dataType: 'integer'},
    },
  )
  enquiryItemId?: number;

  @belongsTo(
    () => CustomerMaster,
    {name: 'customer'},
    {
      type: 'number',
      postgresql: {columnName: 'customer_id', dataType: 'integer'},
    },
  )
  customerId?: number;

  @belongsTo(
    () => Order,
    {name: 'quotation'},
    {
      type: 'number',
      postgresql: {columnName: 'quotation_id', dataType: 'integer'},
    },
  )
  quotationId?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'production_order_id', dataType: 'integer'},
  })
  productionOrderId?: number;

  @belongsTo(
    () => MlrMaster,
    {name: 'mlr'},
    {
      type: 'number',
      postgresql: {columnName: 'mlr_id', dataType: 'integer'},
    },
  )
  mlrId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'lot_status', dataType: 'varchar', dataLength: 50},
  })
  lotStatus: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'lot_from', dataType: 'varchar', dataLength: 50},
  })
  lotFrom: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'remarks', dataType: 'varchar', dataLength: 255},
  })
  remarks?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'inward_dc_number', dataType: 'varchar', dataLength: 100},
  })
  inwardDcNumber?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'inward_weight', dataType: 'decimal', precision: 10, scale: 2},
  })
  inwardWeight?: number;

  @property({
    type: 'number',
    default: 0,
    postgresql: {columnName: 'used_lot', dataType: 'decimal', precision: 10, scale: 2},
  })
  usedLot?: number;

  @belongsTo(
    () => UserManagement,
    {name: 'assignee'},
    {
      type: 'number',
      postgresql: {columnName: 'assigned_to', dataType: 'integer'},
    },
  )
  assignedTo?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'handled_by', dataType: 'varchar', dataLength: 255},
  })
  handledBy?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'created_by', dataType: 'integer'},
  })
  createdBy?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'updated_by', dataType: 'integer'},
  })
  updatedBy?: number;

  @property({
    type: 'date',
    defaultFn: 'now',
    postgresql: {columnName: 'created_at', dataType: 'timestamp'},
  })
  createdAt?: string;

  @property({
    type: 'date',
    defaultFn: 'now',
    postgresql: {columnName: 'updated_at', dataType: 'timestamp'},
  })
  updatedAt?: string;

  constructor(data?: Partial<Lot>) {
    super(data);
  }
}

export interface LotRelations {
  enquiry?: Enquiry;
  enquiryItem?: EnquiryItem;
  customer?: CustomerMaster;
  quotation?: Order;
  mlr?: MlrMaster;
  assignee?: UserManagement;
}

export type LotWithRelations = Lot & LotRelations;
