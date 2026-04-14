import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'user_management'},
  },
})
export class UserManagement extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'username', dataType: 'varchar', dataLength: 100},
  })
  username: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'email', dataType: 'varchar', dataLength: 255},
  })
  email?: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'password', dataType: 'varchar', dataLength: 255},
  })
  password: string;

  @property({
    type: 'string',
    default: 'data_entry',
    postgresql: {columnName: 'role', dataType: 'varchar', dataLength: 50},
  })
  role?: string;

  @property({
    type: 'boolean',
    default: true,
    postgresql: {columnName: 'is_active', dataType: 'boolean'},
  })
  isActive?: boolean;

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

  constructor(data?: Partial<UserManagement>) {
    super(data);
  }
}

export interface UserManagementRelations {}
export type UserManagementWithRelations = UserManagement & UserManagementRelations;
