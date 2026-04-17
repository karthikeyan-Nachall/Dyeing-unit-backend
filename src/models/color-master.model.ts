import {Entity, model, property, hasMany} from '@loopback/repository';
import {MlrMaster} from './mlr-master.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'color_master'},
  },
})
export class ColorMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'color_master_id', dataType: 'integer'},
  })
  colorMasterId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'color_name', dataType: 'varchar', dataLength: 255},
  })
  colorName?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'color_code', dataType: 'varchar', dataLength: 50},
  })
  colorCode?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'color_category', dataType: 'varchar', dataLength: 100},
  })
  colorCategory?: string;

  @property({
    type: 'boolean',
    default: true,
    postgresql: {columnName: 'is_active', dataType: 'boolean'},
  })
  isActive?: boolean;

  @hasMany(() => MlrMaster, {keyTo: 'colorMasterId'})
  mlrMasters?: MlrMaster[];

  constructor(data?: Partial<ColorMaster>) {
    super(data);
  }
}

export interface ColorMasterRelations {}
export type ColorMasterWithRelations = ColorMaster & ColorMasterRelations;
