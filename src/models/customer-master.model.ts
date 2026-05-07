import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'customer_master'},
  },
})
export class CustomerMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'customer_id', dataType: 'integer'},
  })
  customerId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'customer_name', dataType: 'varchar', dataLength: 255},
  })
  customerName?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'contact_person', dataType: 'varchar', dataLength: 255},
  })
  contactPerson?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'phone', dataType: 'varchar', dataLength: 50},
  })
  phone?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'alt_phone', dataType: 'varchar', dataLength: 50},
  })
  altPhone?: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'email', dataType: 'varchar', dataLength: 255},
  })
  email?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'address', dataType: 'text'},
  })
  address?: string;

  @property({
    type: 'boolean',
    default: true,
    postgresql: {columnName: 'is_active', dataType: 'boolean'},
  })
  isActive?: boolean;

  constructor(data?: Partial<CustomerMaster>) {
    super(data);
  }
}

export interface CustomerMasterRelations {}
export type CustomerMasterWithRelations = CustomerMaster & CustomerMasterRelations;
