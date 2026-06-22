import {Entity, model, property, belongsTo} from '@loopback/repository';
import {UserManagement} from './user-management.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'machine_master'},
  },
})
export class MachineMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'machine_master_id', dataType: 'integer'},
  })
  machineMasterId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'machine_code', dataType: 'varchar', dataLength: 50},
  })
  machineCode!: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'machine_name', dataType: 'varchar', dataLength: 255},
  })
  machineName!: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'min_capacity', dataType: 'numeric'},
  })
  minCapacity?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'max_capacity', dataType: 'numeric'},
  })
  maxCapacity?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'fabric_type', dataType: 'varchar', dataLength: 255},
  })
  fabricType?: string;

  @belongsTo(
    () => UserManagement,
    {name: 'handler'},
    {
      type: 'number',
      postgresql: {columnName: 'handled_by', dataType: 'integer'},
    },
  )
  handledBy?: number;

  @property({
    type: 'boolean',
    default: true,
    postgresql: {columnName: 'is_active', dataType: 'boolean'},
  })
  isActive?: boolean;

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

  constructor(data?: Partial<MachineMaster>) {
    super(data);
  }
}

export interface MachineMasterRelations {
  handler?: UserManagement;
}

export type MachineMasterWithRelations = MachineMaster & MachineMasterRelations;
