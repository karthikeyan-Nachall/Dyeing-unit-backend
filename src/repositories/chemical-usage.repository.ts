import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  BelongsToAccessor,
  repository,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {ChemicalUsage, ChemicalUsageRelations, ProcessStageMaster, MlrMaster} from '../models';
import {ProcessStageMasterRepository} from './process-stage-master.repository';
import {MlrMasterRepository} from './mlr-master.repository';

export class ChemicalUsageRepository extends DefaultCrudRepository<
  ChemicalUsage,
  typeof ChemicalUsage.prototype.usageId,
  ChemicalUsageRelations
> {
  public readonly processStage: BelongsToAccessor<
    ProcessStageMaster,
    typeof ChemicalUsage.prototype.usageId
  >;

  public readonly mlrMaster: BelongsToAccessor<
    MlrMaster,
    typeof ChemicalUsage.prototype.usageId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('ProcessStageMasterRepository')
    protected processStageMasterRepositoryGetter: Getter<ProcessStageMasterRepository>,
    @repository.getter('MlrMasterRepository')
    protected mlrMasterRepositoryGetter: Getter<MlrMasterRepository>,
  ) {
    super(ChemicalUsage, dataSource);
    this.processStage = this.createBelongsToAccessorFor(
      'processStage',
      processStageMasterRepositoryGetter,
    );
    this.registerInclusionResolver('processStage', this.processStage.inclusionResolver);

    this.mlrMaster = this.createBelongsToAccessorFor(
      'mlrMaster',
      mlrMasterRepositoryGetter,
    );
    this.registerInclusionResolver('mlrMaster', this.mlrMaster.inclusionResolver);
  }
}
