import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'config_options'},
  },
})
export class ConfigOption extends Entity {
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
    postgresql: {columnName: 'config_type', dataType: 'varchar', dataLength: 50},
  })
  configType: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'option_value', dataType: 'varchar', dataLength: 200},
  })
  optionValue: string;

  @property({
    type: 'boolean',
    default: true,
    postgresql: {columnName: 'is_active', dataType: 'boolean'},
  })
  isActive?: boolean;

  @property({
    type: 'number',
    default: 0,
    postgresql: {columnName: 'display_order', dataType: 'integer'},
  })
  displayOrder?: number;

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

  constructor(data?: Partial<ConfigOption>) {
    super(data);
  }
}

export interface ConfigOptionRelations {}
export type ConfigOptionWithRelations = ConfigOption & ConfigOptionRelations;
