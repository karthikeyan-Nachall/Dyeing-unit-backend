import {Entity, model, property, belongsTo} from '@loopback/repository';
import {BrandMaster} from './brand-master.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'dye_master'},
  },
})
export class DyeMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'dye_id', dataType: 'integer'},
  })
  dyeId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'dye_name', dataType: 'varchar', dataLength: 255},
  })
  dyeName: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'dye_code', dataType: 'varchar', dataLength: 100},
  })
  dyeCode?: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'base_rate', dataType: 'numeric'},
  })
  baseRate: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'color_type', dataType: 'varchar', dataLength: 100},
  })
  colorType?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'supplier', dataType: 'varchar', dataLength: 255},
  })
  supplier?: string;

  @property({
    type: 'boolean',
    default: true,
    postgresql: {columnName: 'is_active', dataType: 'boolean'},
  })
  isActive?: boolean;

  @belongsTo(() => BrandMaster, {}, {
    type: 'number',
    postgresql: {columnName: 'brand_id', dataType: 'integer'},
  })
  brandId?: number;

  constructor(data?: Partial<DyeMaster>) {
    super(data);
  }
}

export interface DyeMasterRelations {}
export type DyeMasterWithRelations = DyeMaster & DyeMasterRelations;
