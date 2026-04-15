import {Entity, model, property, belongsTo} from '@loopback/repository';
import {CustomerMaster} from './customer-master.model';
import {LabMaster} from './lab-master.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'order'},
  },
})
export class Order extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @belongsTo(
    () => CustomerMaster,
    {name: 'customer'},
    {
      type: 'number',
      required: true,
      postgresql: {columnName: 'customer_id', dataType: 'integer'},
    },
  )
  customerId: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'order_no', dataType: 'varchar', dataLength: 100},
  })
  orderNo: string;

  @belongsTo(
    () => LabMaster,
    {name: 'labMaster'},
    {
      type: 'number',
      required: true,
      postgresql: {columnName: 'lab_master_id', dataType: 'integer'},
    },
  )
  labMasterId: number;

  /** All colors covered by this order (JSON array of color_master PKs in PostgreSQL). */
  @property({
    type: 'array',
    itemType: 'number',
    default: () => [],
    postgresql: {columnName: 'color_master_ids', dataType: 'jsonb'},
  })
  colorMasterIds?: number[];

  @property({
    type: 'string',
    postgresql: {columnName: 'cust_dc_no', dataType: 'varchar', dataLength: 100},
  })
  custDcNo?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'fabric_type', dataType: 'varchar', dataLength: 100},
  })
  fabricType?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'quantity', dataType: 'numeric'},
  })
  quantity?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'weight', dataType: 'numeric'},
  })
  weight?: number;

  @property({
    type: 'string',
    default: 'CREATED',
    postgresql: {columnName: 'status', dataType: 'varchar', dataLength: 50},
  })
  status?: string;

  @property({
    type: 'date',
    defaultFn: 'now',
    postgresql: {columnName: 'created_at', dataType: 'timestamp'},
  })
  createdAt?: string;

  constructor(data?: Partial<Order>) {
    super(data);
  }
}

export interface OrderRelations {
  customer?: CustomerMaster;
  labMaster?: LabMaster;
}

export type OrderWithRelations = Order & OrderRelations;
