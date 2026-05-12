import {Entity, model, property, belongsTo, hasMany} from '@loopback/repository';
import {CustomerMaster} from './customer-master.model';
import {FabricMaster} from './fabric-master.model';
import {LightSourceMaster} from './light-source-master.model';
import {UserManagement} from './user-management.model';
import {EnquiryItem} from './enquiry-item.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'enquiry'},
    strict: false,
  },
})
export class Enquiry extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @property({
    type: 'boolean',
    default: false,
    postgresql: {columnName: 'self_service', dataType: 'boolean'},
  })
  selfService?: boolean;

  @property({
    type: 'string',
    postgresql: {columnName: 'customer_name', dataType: 'varchar', dataLength: 255},
  })
  customerName?: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'email', dataType: 'varchar', dataLength: 255},
  })
  email: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'phone', dataType: 'varchar', dataLength: 50},
  })
  phone?: string;

  @property({
    type: 'number',
    default: 1,
    postgresql: {columnName: 'priority', dataType: 'integer'},
  })
  priority?: number;

  @property({
    type: 'number',
    default: 1,
    postgresql: {columnName: 'status', dataType: 'integer'},
  })
  status?: number;

  @property({
    type: 'date',
    postgresql: {columnName: 'created_at', dataType: 'timestamp'},
  })
  createdAt?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'updated_at', dataType: 'timestamp'},
  })
  updatedAt?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'created_by', dataType: 'varchar', dataLength: 255},
  })
  createdBy?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'updated_by', dataType: 'varchar', dataLength: 255},
  })
  updatedBy?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'reason', dataType: 'varchar', dataLength: 255},
  })
  reason?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'follow_up_date', dataType: 'timestamp'},
  })
  followUpDate?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'remarks', dataType: 'text'},
  })
  remarks?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'company_name', dataType: 'varchar', dataLength: 255},
  })
  companyName?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'company_address', dataType: 'text'},
  })
  companyAddress?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'weight', dataType: 'decimal', precision: 10, scale: 2},
  })
  weight?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'finishing_da', dataType: 'varchar', dataLength: 255},
  })
  finishingDA?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'finishing_gsm', dataType: 'integer'},
  })
  finishingGSM?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'dc_no', dataType: 'varchar', dataLength: 255},
  })
  dcNo?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'dc_date', dataType: 'timestamp'},
  })
  dcDate?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'expected_delivery_date', dataType: 'timestamp'},
  })
  expectedDeliveryDate?: string;

  @hasMany(() => EnquiryItem, {keyTo: 'enquiryId'})
  items: EnquiryItem[];

  @belongsTo(
    () => CustomerMaster,
    {name: 'customerMaster'},
    {
      type: 'number',
      postgresql: {columnName: 'customer_master_id', dataType: 'integer'}
    }
  )
  customerMasterId?: number;

  @belongsTo(
    () => FabricMaster,
    {name: 'fabric'},
    {
      type: 'number',
      postgresql: {columnName: 'fabric_id', dataType: 'integer'}
    }
  )
  fabricId?: number;

  @belongsTo(
    () => LightSourceMaster,
    {name: 'lightSource'},
    {
      type: 'number',
      postgresql: {columnName: 'light_source_id', dataType: 'integer'}
    }
  )
  lightSourceId?: number;

  @belongsTo(
    () => UserManagement,
    {name: 'assignee'},
    {
      type: 'number',
      postgresql: {columnName: 'assigned_to', dataType: 'integer'}
    }
  )
  assignedTo?: number;

  constructor(data?: Partial<Enquiry>) {
    super(data);
  }
}

export interface EnquiryRelations {
  customerMaster?: CustomerMaster;
  fabric?: FabricMaster;
  lightSource?: LightSourceMaster;
  assignee?: UserManagement;
  items?: EnquiryItem[];
}

export type EnquiryWithRelations = Enquiry & EnquiryRelations;
