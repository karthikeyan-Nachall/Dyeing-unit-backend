import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'fabric_master'},
  },
})
export class FabricMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'fabric_id', dataType: 'integer'},
  })
  fabricId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'fabric_name', dataType: 'varchar', dataLength: 255},
  })
  fabricName: string;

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

  constructor(data?: Partial<FabricMaster>) {
    super(data);
  }
}

export interface FabricMasterRelations {
  // describe navigational properties here
}

export type FabricMasterWithRelations = FabricMaster & FabricMasterRelations;
