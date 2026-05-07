import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'light_source_master'},
  },
})
export class LightSourceMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'light_source_id', dataType: 'integer'},
  })
  lightSourceId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'light_source_name', dataType: 'varchar', dataLength: 255},
  })
  lightSourceName: string;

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

  constructor(data?: Partial<LightSourceMaster>) {
    super(data);
  }
}

export interface LightSourceMasterRelations {
  // describe navigational properties here
}

export type LightSourceMasterWithRelations = LightSourceMaster & LightSourceMasterRelations;
