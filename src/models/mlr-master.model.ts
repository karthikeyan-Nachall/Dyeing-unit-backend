import {Entity, model, property, belongsTo} from '@loopback/repository';
import {ColorMaster} from './color-master.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'mlr_master'},
  },
})
export class MlrMaster extends Entity {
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
    postgresql: {columnName: 'mlr_code', dataType: 'varchar', dataLength: 100},
  })
  mlrCode!: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'mlr_name', dataType: 'varchar', dataLength: 255},
  })
  mlrName!: string;

  @property({
    type: 'number',
    default: 1,
    postgresql: {columnName: 'version', dataType: 'integer'},
  })
  version?: number;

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
  colorMasterId!: number;

  constructor(data?: Partial<MlrMaster>) {
    super(data);
  }
}

export interface MlrMasterRelations {
  colorMaster?: ColorMaster;
}

export type MlrMasterWithRelations = MlrMaster & MlrMasterRelations;
