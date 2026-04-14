import {Entity, model, property, hasMany} from '@loopback/repository';
import {ChemicalUsage} from './chemical-usage.model';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'process_stage_master'},
  },
})
export class ProcessStageMaster extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: {columnName: 'stage_id', dataType: 'integer'},
  })
  stageId?: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'stage_name', dataType: 'varchar', dataLength: 255},
  })
  stageName!: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'description', dataType: 'text'},
  })
  description?: string;

  @hasMany(() => ChemicalUsage, {keyTo: 'stageId'})
  chemicalUsages?: ChemicalUsage[];

  constructor(data?: Partial<ProcessStageMaster>) {
    super(data);
  }
}

export interface ProcessStageMasterRelations {
  chemicalUsages?: ChemicalUsage[];
}
export type ProcessStageMasterWithRelations = ProcessStageMaster & ProcessStageMasterRelations;
