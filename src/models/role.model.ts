import {Entity, model, property, hasMany} from '@loopback/repository';
import {RolePermission} from './role-permission.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'roles'},
  },
})
export class Role extends Entity {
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
    postgresql: {columnName: 'name', dataType: 'varchar', dataLength: 100},
  })
  name: string;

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

  @property({
    type: 'date',
    postgresql: {columnName: 'updated_at', dataType: 'timestamp'},
  })
  updatedAt?: string;

  @hasMany(() => RolePermission, {keyTo: 'roleId'})
  rolePermissions?: RolePermission[];

  constructor(data?: Partial<Role>) {
    super(data);
  }
}

export interface RoleRelations {}
export type RoleWithRelations = Role & RoleRelations;
