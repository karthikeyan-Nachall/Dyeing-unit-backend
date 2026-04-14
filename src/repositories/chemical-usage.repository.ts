import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  BelongsToAccessor,
  repository,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {ChemicalUsage, ChemicalUsageRelations, ProcessStageMaster, LabMaster} from '../models';
import {ProcessStageMasterRepository} from './process-stage-master.repository';
import {LabMasterRepository} from './lab-master.repository';

export class ChemicalUsageRepository extends DefaultCrudRepository<
  ChemicalUsage,
  typeof ChemicalUsage.prototype.usageId,
  ChemicalUsageRelations
> {
  public readonly processStage: BelongsToAccessor<
    ProcessStageMaster,
    typeof ChemicalUsage.prototype.usageId
  >;

  public readonly labMaster: BelongsToAccessor<
    LabMaster,
    typeof ChemicalUsage.prototype.usageId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('ProcessStageMasterRepository')
    protected processStageMasterRepositoryGetter: Getter<ProcessStageMasterRepository>,
    @repository.getter('LabMasterRepository')
    protected labMasterRepositoryGetter: Getter<LabMasterRepository>,
  ) {
    super(ChemicalUsage, dataSource);
    this.processStage = this.createBelongsToAccessorFor(
      'processStage',
      processStageMasterRepositoryGetter,
    );
    this.registerInclusionResolver('processStage', this.processStage.inclusionResolver);

    this.labMaster = this.createBelongsToAccessorFor(
      'labMaster',
      labMasterRepositoryGetter,
    );
    this.registerInclusionResolver('labMaster', this.labMaster.inclusionResolver);
  }
}
