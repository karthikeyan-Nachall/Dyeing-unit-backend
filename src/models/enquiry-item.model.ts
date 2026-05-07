import {Entity, model, property, belongsTo} from '@loopback/repository';
import {FabricMaster} from './fabric-master.model';
import {ColorMaster} from './color-master.model';
import {ProcessRoute} from './process-route.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'enquiry_item'},
  },
})
export class EnquiryItem extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_id', dataType: 'integer'},
  })
  enquiryId: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'weight', dataType: 'decimal', precision: 10, scale: 2},
  })
  weight?: number;

  @belongsTo(
    () => FabricMaster,
    {name: 'fabric'},
    {
      type: 'number',
      postgresql: {columnName: 'fabric_id', dataType: 'integer'}
    }
  )
  fabricId?: number;

  @belongsTo(
    () => ColorMaster,
    {name: 'color'},
    {
      type: 'number',
      postgresql: {columnName: 'color_id', dataType: 'integer'}
    }
  )
  colorId?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'process_route_ids', dataType: 'text'},
  })
  processRouteIds?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'finish_route_ids', dataType: 'text'},
  })
  finishRouteIds?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'pantone_code', dataType: 'varchar', dataLength: 50},
  })
  pantoneCode?: string;

  constructor(data?: Partial<EnquiryItem>) {
    super(data);
  }
}

export interface EnquiryItemRelations {}
export type EnquiryItemWithRelations = EnquiryItem & EnquiryItemRelations;
