import {Entity, model, property, belongsTo, hasMany} from '@loopback/repository';
import {ColorMaster} from './color-master.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'lab_master'},
  },
})
export class LabMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'lab_master_id', dataType: 'integer'},
  })
  labMasterId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'lab_name', dataType: 'varchar', dataLength: 255},
  })
  labName!: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'lab_code', dataType: 'varchar', dataLength: 100},
  })
  labCode?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'description', dataType: 'text'},
  })
  description?: string;

  @property({
    type: 'boolean',
    default: true,
    postgresql: {columnName: 'is_active', dataType: 'boolean'},
  })
  isActive?: boolean;

  @belongsTo(
    () => ColorMaster,
    {name: 'colorMaster'},
    {
      type: 'number',
      required: true,
      postgresql: {columnName: 'color_master_id', dataType: 'integer'},
    },
  )
  colorMasterId?: number;

  constructor(data?: Partial<LabMaster>) {
    super(data);
  }
}

export interface LabMasterRelations {
  colorMaster?: ColorMaster;
}
export type LabMasterWithRelations = LabMaster & LabMasterRelations;
