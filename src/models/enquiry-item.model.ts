import {Entity, model, property, belongsTo} from '@loopback/repository';
import {FabricMaster} from './fabric-master.model';
import {ColorMaster} from './color-master.model';
import {UserManagement} from './user-management.model';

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

  /** Display sequence within enquiry (ENQ10001-1, ENQ10001-2, …) */
  @property({
    type: 'number',
    default: 1,
    postgresql: {columnName: 'line_no', dataType: 'integer'},
  })
  lineNo?: number;

  /** Workflow status (same codes as ENQUIRY_STATUS on frontend) */
  @property({
    type: 'number',
    default: 1,
    postgresql: {columnName: 'status', dataType: 'integer'},
  })
  status?: number;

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

  @property({
    type: 'string',
    default: 'Lot Not Received',
    postgresql: {columnName: 'lot_status', dataType: 'varchar', dataLength: 50},
  })
  lotStatus?: string;

  /** Selected lab card locks rate calculation for this line */
  @property({
    type: 'number',
    postgresql: {columnName: 'selected_lab_card_id', dataType: 'integer'},
  })
  selectedLabCardId?: number;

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

  @belongsTo(
    () => UserManagement,
    {name: 'assignee'},
    {
      type: 'number',
      postgresql: {columnName: 'assigned_to', dataType: 'integer'},
    },
  )
  assignedTo?: number;

  constructor(data?: Partial<EnquiryItem>) {
    super(data);
  }
}

export interface EnquiryItemRelations {
  fabric?: FabricMaster;
  color?: ColorMaster;
  assignee?: UserManagement;
}

export type EnquiryItemWithRelations = EnquiryItem & EnquiryItemRelations;
