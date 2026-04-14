import {Entity, model, property, hasMany} from '@loopback/repository';
import {ChemicalMaster} from './chemical-master.model';
import {DyeMaster} from './dye-master.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'brand_master'},
  },
})
export class BrandMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'brand_id', dataType: 'integer'},
  })
  brandId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'brand_name', dataType: 'varchar', dataLength: 255},
  })
  brandName: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'brand_code', dataType: 'varchar', dataLength: 100},
  })
  brandCode?: string;

  @property({
    type: 'boolean',
    default: true,
    postgresql: {columnName: 'is_active', dataType: 'boolean'},
  })
  isActive?: boolean;

  @hasMany(() => ChemicalMaster, {keyTo: 'brandId'})
  chemicals: ChemicalMaster[];

  @hasMany(() => DyeMaster, {keyTo: 'brandId'})
  dyes: DyeMaster[];

  constructor(data?: Partial<BrandMaster>) {
    super(data);
  }
}

export interface BrandMasterRelations {
  // describe navigational properties here
}

export type BrandMasterWithRelations = BrandMaster & BrandMasterRelations;
