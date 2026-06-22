import {belongsTo, Entity, model, property} from '@loopback/repository';
import {Enquiry} from './enquiry.model';
import {EnquiryItem} from './enquiry-item.model';
import {MlrMaster} from './mlr-master.model';

export type LabCardStatus =
  | 'Draft'
  | 'Under Review'
  | 'Selected'
  | 'Rejected'
  | 'Hold';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'lab_card'},
  },
})
export class LabCard extends Entity {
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
    postgresql: {columnName: 'lab_card_no', dataType: 'varchar', dataLength: 32},
  })
  labCardNo!: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_id', dataType: 'integer'},
  })
  enquiryId!: number;

  @belongsTo(
    () => EnquiryItem,
    {name: 'enquiryItem'},
    {
      type: 'number',
      required: true,
      postgresql: {columnName: 'enquiry_item_id', dataType: 'integer'},
    },
  )
  enquiryItemId!: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'enquiry_sub_ref', dataType: 'varchar', dataLength: 32},
  })
  enquirySubRef!: string;

  @belongsTo(
    () => MlrMaster,
    {name: 'mlrMaster'},
    {
      type: 'number',
      postgresql: {columnName: 'mlr_id', dataType: 'integer'},
    },
  )
  mlrId?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'mlr_code', dataType: 'varchar', dataLength: 64},
  })
  mlrCode?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'customer_name', dataType: 'varchar', dataLength: 255},
  })
  customerName?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'customer_address', dataType: 'text'},
  })
  customerAddress?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'po_no', dataType: 'varchar', dataLength: 128},
  })
  poNo?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'dc_no', dataType: 'varchar', dataLength: 128},
  })
  dcNo?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'dc_date', dataType: 'timestamp'},
  })
  dcDate?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'fabric', dataType: 'varchar', dataLength: 255},
  })
  fabric?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'color', dataType: 'varchar', dataLength: 255},
  })
  color?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'sample_image_url', dataType: 'text'},
  })
  sampleImageUrl?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'observation', dataType: 'text'},
  })
  observation?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'approved_by', dataType: 'varchar', dataLength: 64},
  })
  approvedBy?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'approval_date', dataType: 'timestamp'},
  })
  approvalDate?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'signature_image_url', dataType: 'text'},
  })
  signatureImageUrl?: string;

  @property({
    type: 'string',
    default: 'Draft',
    postgresql: {columnName: 'status', dataType: 'varchar', dataLength: 32},
  })
  status?: LabCardStatus;

  @property({
    type: 'date',
    postgresql: {columnName: 'selected_at', dataType: 'timestamp'},
  })
  selectedAt?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'selected_by', dataType: 'varchar', dataLength: 64},
  })
  selectedBy?: string;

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

  constructor(data?: Partial<LabCard>) {
    super(data);
  }
}

export interface LabCardRelations {
  enquiryItem?: EnquiryItem;
  mlrMaster?: MlrMaster;
}

export type LabCardWithRelations = LabCard & LabCardRelations;
