import { Entity, model, property, belongsTo } from '@loopback/repository';
import { ProcessStageMaster } from './process-stage-master.model';
import { LabMaster } from './lab-master.model';

@model({
  settings: {
    idInjection: false,
    postgresql: { schema: 'public', table: 'chemical_usage' },
  },
})
export class ChemicalUsage extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: { columnName: 'usage_id', dataType: 'integer' },
  })
  usageId?: number;

  @belongsTo(
    () => ProcessStageMaster,
    { name: 'processStage' },
    {
      type: 'number',
      required: true,
      postgresql: { columnName: 'stage_id', dataType: 'integer' },
    },
  )
  stageId!: number;

  @belongsTo(
    () => LabMaster,
    { name: 'labMaster' },
    {
      type: 'number',
      required: true,
      postgresql: { columnName: 'lab_master_id', dataType: 'integer' },
    },
  )
  labMasterId!: number;

  @property({
    type: 'number',
    postgresql: { columnName: 'chemical_id', dataType: 'integer' },
  })
  chemicalId?: number;

  @property({
    type: 'number',
    postgresql: { columnName: 'dye_id', dataType: 'integer' },
  })
  dyeId?: number;

  @property({
    type: 'number',
    required: true,
    postgresql: { columnName: 'percentage', dataType: 'numeric' },
  })
  percentage?: number;

  @property({
    type: 'number',
    postgresql: { columnName: 'quantity', dataType: 'numeric' },
  })
  quantity?: number;

  @property({
    type: 'string',
    postgresql: { columnName: 'remarks', dataType: 'text' },
  })
  remarks?: string;

  constructor(data?: Partial<ChemicalUsage>) {
    super(data);
  }
}

export interface ChemicalUsageRelations {
  processStage?: ProcessStageMaster;
  labMaster?: LabMaster;
}


export type ChemicalUsageWithRelations = ChemicalUsage & ChemicalUsageRelations;
