import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  HasManyRepositoryFactory,
  repository,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {ProcessStageMaster, ProcessStageMasterRelations, ChemicalUsage} from '../models';
import {ChemicalUsageRepository} from './chemical-usage.repository';

export class ProcessStageMasterRepository extends DefaultCrudRepository<
  ProcessStageMaster,
  typeof ProcessStageMaster.prototype.stageId,
  ProcessStageMasterRelations
> {
  public readonly chemicalUsages: HasManyRepositoryFactory<
    ChemicalUsage,
    typeof ProcessStageMaster.prototype.stageId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('ChemicalUsageRepository')
    protected chemicalUsageRepositoryGetter: Getter<ChemicalUsageRepository>,
  ) {
    super(ProcessStageMaster, dataSource);
    this.chemicalUsages = this.createHasManyRepositoryFactoryFor(
      'chemicalUsages',
      chemicalUsageRepositoryGetter,
    );
    this.registerInclusionResolver('chemicalUsages', this.chemicalUsages.inclusionResolver);
  }
}
