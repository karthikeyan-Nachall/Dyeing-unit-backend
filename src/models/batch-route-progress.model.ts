import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    postgresql: {schema: 'public', table: 'batch_route_progress'},
  },
})
export class BatchRouteProgress extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
  })
  id?: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'batch_internal_id', dataType: 'integer'},
  })
  batchInternalId: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_id', dataType: 'integer'},
  })
  enquiryId: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_item_id', dataType: 'integer'},
  })
  enquiryItemId: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'quotation_order_id', dataType: 'integer'},
  })
  quotationOrderId?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'enquiry_item_saved_mlr_id', dataType: 'integer'},
  })
  enquiryItemSavedMlrId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'route_kind', dataType: 'varchar', dataLength: 20},
  })
  routeKind: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'process_route_id', dataType: 'integer'},
  })
  processRouteId?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'finish_route_id', dataType: 'integer'},
  })
  finishRouteId?: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'step_sequence', dataType: 'smallint'},
  })
  stepSequence: number;

  @property({
    type: 'string',
    required: true,
    default: 'in_progress',
    postgresql: {columnName: 'status', dataType: 'varchar', dataLength: 30},
  })
  status: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'in_weight', dataType: 'decimal', precision: 12, scale: 3},
  })
  inWeight?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'out_weight', dataType: 'decimal', precision: 12, scale: 3},
  })
  outWeight?: number;

  @property({
    type: 'date',
    postgresql: {columnName: 'process_start_time', dataType: 'timestamptz'},
  })
  processStartTime?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'process_end_time', dataType: 'timestamptz'},
  })
  processEndTime?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'attended_by_user_id', dataType: 'integer'},
  })
  attendedByUserId?: number;

  @property({
    type: 'boolean',
    postgresql: {columnName: 'mrs_match', dataType: 'boolean'},
  })
  mrsMatch?: boolean;

  @property({
    type: 'boolean',
    postgresql: {columnName: 'additional_dyes_color', dataType: 'boolean'},
  })
  additionalDyesColor?: boolean;

  @property({
    type: 'boolean',
    postgresql: {columnName: 'ghs_achievable', dataType: 'boolean'},
  })
  ghsAchievable?: boolean;

  @property({
    type: 'date',
    postgresql: {columnName: 'created_at', dataType: 'timestamptz'},
  })
  createdAt?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'updated_at', dataType: 'timestamptz'},
  })
  updatedAt?: string;

  constructor(data?: Partial<BatchRouteProgress>) {
    super(data);
  }
}

export interface BatchRouteProgressRelations {}
export type BatchRouteProgressWithRelations = BatchRouteProgress & BatchRouteProgressRelations;
