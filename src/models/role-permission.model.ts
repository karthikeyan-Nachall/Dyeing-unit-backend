import {Entity, model, property, belongsTo} from '@loopback/repository';
import {Role} from './role.model';
import {Permission} from './permission.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'role_permissions'},
  },
})
export class RolePermission extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @belongsTo(() => Role, {name: 'role'}, {
    type: 'number',
    postgresql: {columnName: 'role_id', dataType: 'integer'},
  })
  roleId: number;

  @belongsTo(() => Permission, {name: 'permission'}, {
    type: 'number',
    postgresql: {columnName: 'permission_id', dataType: 'integer'},
  })
  permissionId: number;

  @property({
    type: 'date',
    postgresql: {columnName: 'created_at', dataType: 'timestamp'},
  })
  createdAt?: string;

  constructor(data?: Partial<RolePermission>) {
    super(data);
  }
}

export interface RolePermissionRelations {}
export type RolePermissionWithRelations = RolePermission & RolePermissionRelations;
