import {Entity, model, property, belongsTo} from '@loopback/repository';
import {CustomerMaster} from './customer-master.model';
import {MlrMaster} from './mlr-master.model';
import {EnquiryItem} from './enquiry-item.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'order'},
  },
})
export class Order extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @belongsTo(
    () => CustomerMaster,
    {name: 'customer'},
    {
      type: 'number',
      required: true,
      postgresql: {columnName: 'customer_id', dataType: 'integer'},
    },
  )
  customerId!: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'order_no', dataType: 'varchar', dataLength: 100},
  })
  orderNo!: string;

  @belongsTo(
    () => MlrMaster,
    {name: 'mlrMaster'},
    {
      type: 'number',
      required: false,
      postgresql: {columnName: 'mlr_id', dataType: 'integer'},
    },
  )
  mlrId?: number;

  /** All colors covered by this order (JSON array of color_master PKs in PostgreSQL). */
  @property({
    type: 'array',
    itemType: 'number',
    default: () => [],
    postgresql: {columnName: 'color_master_ids', dataType: 'jsonb'},
  })
  colorMasterIds?: number[];

  @property({
    type: 'string',
    postgresql: {columnName: 'cust_dc_no', dataType: 'varchar', dataLength: 100},
  })
  custDcNo?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'fabric_type', dataType: 'varchar', dataLength: 100},
  })
  fabricType?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'quantity', dataType: 'numeric'},
  })
  quantity?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'weight', dataType: 'numeric'},
  })
  weight?: number;

  @property({
    type: 'string',
    default: 'PENDING',
    postgresql: {columnName: 'status', dataType: 'varchar', dataLength: 50},
  })
  status?: string;

  @property({
    type: 'string',
    default: 'ORDER',
    postgresql: {columnName: 'order_type', dataType: 'varchar', dataLength: 50},
  })
  orderType?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'total_cost', dataType: 'numeric'},
  })
  totalCost?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'enquiry_id', dataType: 'integer'},
  })
  enquiryId?: number;

  @belongsTo(
    () => EnquiryItem,
    {name: 'enquiryItem'},
    {
      type: 'number',
      required: false,
      postgresql: {columnName: 'enquiry_item_id', dataType: 'integer'},
    },
  )
  enquiryItemId?: number;

  /** Monotonic version per enquiry line (QUOTATION only). */
  @property({
    type: 'number',
    default: 1,
    postgresql: {columnName: 'quotation_version', dataType: 'integer'},
  })
  quotationVersion?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'parent_quotation_order_id', dataType: 'integer'},
  })
  parentQuotationOrderId?: number;

  /** Rate from Rate Calculator snapshot (read-only in UI). */
  @property({
    type: 'number',
    postgresql: {columnName: 'calculated_rate', dataType: 'numeric'},
  })
  calculatedRate?: number;

  /** Negotiated / customer-facing rate (editable). */
  @property({
    type: 'number',
    postgresql: {columnName: 'confirmed_rate', dataType: 'numeric'},
  })
  confirmedRate?: number;

  @property({
    type: 'array',
    itemType: 'number',
    default: () => [],
    postgresql: {columnName: 'process_route_ids', dataType: 'jsonb'},
  })
  processRouteIds?: number[];

  @property({
    type: 'array',
    itemType: 'number',
    default: () => [],
    postgresql: {columnName: 'finish_route_ids', dataType: 'jsonb'},
  })
  finishRouteIds?: number[];

  /** Per-route negotiated rates for quotations (process + finish). */
  @property({
    type: 'array',
    itemType: 'object',
    default: () => [],
    postgresql: {
      columnName: 'quotation_route_confirmed_rates',
      dataType: 'jsonb',
    },
  })
  quotationRouteConfirmedRates?: Array<{
    kind: string;
    routeId: number;
    confirmedRate?: number | null;
  }>;

  @property({
    type: 'number',
    postgresql: {columnName: 'quotation_updated_by', dataType: 'integer'},
  })
  quotationUpdatedBy?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'purchase_order_number', dataType: 'varchar', dataLength: 128},
  })
  purchaseOrderNumber?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'inward_dc_number', dataType: 'varchar', dataLength: 128},
  })
  inwardDcNumber?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'inward_weight', dataType: 'numeric'},
  })
  inwardWeight?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'lab_card_id', dataType: 'integer'},
  })
  labCardId?: number;

  /** Calculated cost breakdown per stage (JSON array). */
  @property({
    type: 'array',
    itemType: 'object',
    postgresql: {columnName: 'cost_breakdown', dataType: 'jsonb'},
  })
  costBreakdown?: object[];

  /** Full detailed recipe (JSON array of stages and items). */
  @property({
    type: 'array',
    itemType: 'object',
    postgresql: {columnName: 'recipe', dataType: 'jsonb'},
  })
  recipe?: object[];


  @property({
    type: 'date',
    defaultFn: 'now',
    postgresql: {columnName: 'created_at', dataType: 'timestamp'},
  })
  createdAt?: string;

  @property({
    type: 'date',
    defaultFn: 'now',
    postgresql: {columnName: 'updated_at', dataType: 'timestamp'},
  })
  updatedAt?: string;

  constructor(data?: Partial<Order>) {
    super(data);
  }
}

export interface OrderRelations {
  customer?: CustomerMaster;
  mlrMaster?: MlrMaster;
  enquiryItem?: EnquiryItem;
}

export type OrderWithRelations = Order & OrderRelations;
