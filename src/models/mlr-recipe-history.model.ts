import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'mlr_recipe_history'},
  },
})
export class MlrRecipeHistory extends Entity {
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
    postgresql: {columnName: 'customer_id', dataType: 'integer'},
  })
  customerId: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'fabric_id', dataType: 'integer'},
  })
  fabricId?: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'color_master_id', dataType: 'integer'},
  })
  colorMasterId: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'mlr_id', dataType: 'integer'},
  })
  mlrId: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'company_name', dataType: 'varchar', dataLength: 255},
  })
  companyName?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'fabric_name', dataType: 'varchar', dataLength: 255},
  })
  fabricName?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'color_name', dataType: 'varchar', dataLength: 255},
  })
  colorName?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'mlr_code', dataType: 'varchar', dataLength: 100},
  })
  mlrCode?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'mlr_name', dataType: 'varchar', dataLength: 255},
  })
  mlrName?: string;

  @property({
    type: 'array',
    itemType: 'object',
    default: () => [],
    postgresql: {columnName: 'recipe', dataType: 'jsonb'},
  })
  recipe?: object[];

  @property({
    type: 'array',
    itemType: 'object',
    default: () => [],
    postgresql: {columnName: 'cost_breakdown', dataType: 'jsonb'},
  })
  costBreakdown?: object[];

  @property({
    type: 'number',
    postgresql: {columnName: 'total_cost', dataType: 'decimal', precision: 16, scale: 4},
  })
  totalCost?: number;

  @property({
    type: 'date',
    postgresql: {columnName: 'created_at', dataType: 'timestamptz'},
  })
  createdAt?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'created_by', dataType: 'varchar', dataLength: 255},
  })
  createdBy?: string;

  constructor(data?: Partial<MlrRecipeHistory>) {
    super(data);
  }
}
