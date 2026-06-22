import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'delivery_invoice'},
  },
})
export class DeliveryInvoice extends Entity {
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
    postgresql: {columnName: 'invoice_no', dataType: 'varchar', dataLength: 32},
  })
  invoiceNo!: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_id', dataType: 'integer'},
  })
  enquiryId!: number;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'enquiry_item_id', dataType: 'integer'},
  })
  enquiryItemId!: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'order_id', dataType: 'integer'},
  })
  orderId?: number;

  @property({
    type: 'number',
    postgresql: {columnName: 'lab_card_id', dataType: 'integer'},
  })
  labCardId?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'lab_card_no', dataType: 'varchar', dataLength: 32},
  })
  labCardNo?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'purchase_order_number', dataType: 'varchar', dataLength: 128},
  })
  purchaseOrderNumber?: string;

  @property({
    type: 'number',
    postgresql: {columnName: 'total_amount', dataType: 'decimal', precision: 12, scale: 2},
  })
  totalAmount?: number;

  @property({
    type: 'string',
    postgresql: {columnName: 'amount_in_words', dataType: 'text'},
  })
  amountInWords?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'delivery_challan_numbers', dataType: 'text'},
  })
  deliveryChallanNumbers?: string;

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

  constructor(data?: Partial<DeliveryInvoice>) {
    super(data);
  }
}

export interface DeliveryInvoiceRelations {}
export type DeliveryInvoiceWithRelations = DeliveryInvoice & DeliveryInvoiceRelations;
