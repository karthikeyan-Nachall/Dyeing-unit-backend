import {Entity, model, property, hasMany, belongsTo} from '@loopback/repository';
import {ChemicalUsage} from './chemical-usage.model';
import {MlrMaster} from './mlr-master.model';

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

  @property({
    type: 'string',
    postgresql: {columnName: 'description', dataType: 'text'},
  })
  description?: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {columnName: 'stage_order', dataType: 'integer'},
  })
  stageOrder!: number;

  @hasMany(() => ChemicalUsage, {keyTo: 'stageId'})
  chemicalUsages?: ChemicalUsage[];

  constructor(data?: Partial<ProcessStageMaster>) {
    super(data);
  }
}

export interface ProcessStageMasterRelations {
  chemicalUsages?: ChemicalUsage[];
  mlrMaster?: MlrMaster;
}
export type ProcessStageMasterWithRelations = ProcessStageMaster & ProcessStageMasterRelations;
