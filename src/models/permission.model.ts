import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'permissions'},
  },
})
export class Permission extends Entity {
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
    postgresql: {columnName: 'module_name', dataType: 'varchar', dataLength: 100},
  })
  moduleName: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'permission_type', dataType: 'varchar', dataLength: 50},
  })
  permissionType: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'description', dataType: 'varchar', dataLength: 255},
  })
  description?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'created_at', dataType: 'timestamp'},
  })
  createdAt?: string;

  constructor(data?: Partial<Permission>) {
    super(data);
  }
}

export interface PermissionRelations {}
export type PermissionWithRelations = Permission & PermissionRelations;
