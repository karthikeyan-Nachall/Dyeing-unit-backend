import {Entity, model, property, belongsTo} from '@loopback/repository';
import {BrandMaster} from './brand-master.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'chemical_master'},
  },
})
export class ChemicalMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'chemical_id', dataType: 'integer'},
  })
  chemicalId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'chemical_name', dataType: 'varchar', dataLength: 255},
  })
  chemicalName: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'chemical_code', dataType: 'varchar', dataLength: 100},
  })
  chemicalCode?: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'base_rate', dataType: 'numeric'},
  })
  baseRate: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'unit', dataType: 'varchar', dataLength: 50},
  })
  unit?: string;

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

  constructor(data?: Partial<ChemicalMaster>) {
    super(data);
  }
}

export interface ChemicalMasterRelations {}
export type ChemicalMasterWithRelations = ChemicalMaster & ChemicalMasterRelations;
