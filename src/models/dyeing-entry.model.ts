import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'dyeing_entries'},
  },
})
export class DyeingEntry extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @property({
    type: 'date',
    required: true,
    postgresql: {columnName: 'entry_date', dataType: 'date'},
  })
  entryDate: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'machine', dataType: 'varchar', dataLength: 100},
  })
  machine: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'color', dataType: 'varchar', dataLength: 100},
  })
  color: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'customer', dataType: 'varchar', dataLength: 200},
  })
  customer: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'dc_no', dataType: 'varchar', dataLength: 100},
  })
  dcNo: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'weight', dataType: 'varchar', dataLength: 50},
  })
  weight: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'loading_time', dataType: 'time'},
  })
  loadingTime: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'unloading_time', dataType: 'time'},
  })
  unloadingTime: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'total_hours', dataType: 'varchar', dataLength: 20},
  })
  totalHours: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'process', dataType: 'varchar', dataLength: 150},
  })
  process: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'remarks', dataType: 'text'},
  })
  remarks?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'lab_number', dataType: 'varchar', dataLength: 100},
  })
  labNumber?: string;

  @property({
    type: 'boolean',
    default: false,
    postgresql: {columnName: 'editable', dataType: 'boolean'},
  })
  editable?: boolean;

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

  constructor(data?: Partial<DyeingEntry>) {
    super(data);
  }
}

export interface DyeingEntryRelations {}
export type DyeingEntryWithRelations = DyeingEntry & DyeingEntryRelations;
