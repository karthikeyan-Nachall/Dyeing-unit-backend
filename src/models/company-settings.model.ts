import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'company_settings'},
  },
})
export class CompanySettings extends Entity {
  @property({
    type: 'number',
    id: true,
    postgresql: {columnName: 'id', dataType: 'integer'},
  })
  id?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'company_name', dataType: 'varchar', dataLength: 255},
  })
  companyName!: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'address', dataType: 'text'},
  })
  address?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'email', dataType: 'varchar', dataLength: 255},
  })
  email?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'phone', dataType: 'varchar', dataLength: 64},
  })
  phone?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'logo_url', dataType: 'text'},
  })
  logoUrl?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'tagline', dataType: 'varchar', dataLength: 255},
  })
  tagline?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'terms_and_conditions', dataType: 'text'},
  })
  termsAndConditions?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'updated_at', dataType: 'timestamp'},
  })
  updatedAt?: string;

  constructor(data?: Partial<CompanySettings>) {
    super(data);
  }
}

export interface CompanySettingsRelations {}
export type CompanySettingsWithRelations = CompanySettings & CompanySettingsRelations;
