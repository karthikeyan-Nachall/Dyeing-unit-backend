import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, HasManyRepositoryFactory, repository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {ColorMaster, ColorMasterRelations, MlrMaster} from '../models';
import {MlrMasterRepository} from './mlr-master.repository';

export class ColorMasterRepository extends DefaultCrudRepository<
  ColorMaster,
  typeof ColorMaster.prototype.colorMasterId,
  ColorMasterRelations
> {
  public readonly mlrMasters: HasManyRepositoryFactory<
    MlrMaster,
    typeof ColorMaster.prototype.colorMasterId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('MlrMasterRepository')
    protected mlrMasterRepositoryGetter: Getter<MlrMasterRepository>,
  ) {
    super(ColorMaster, dataSource);
    this.mlrMasters = this.createHasManyRepositoryFactoryFor(
      'mlrMasters',
      mlrMasterRepositoryGetter,
    );
    this.registerInclusionResolver('mlrMasters', this.mlrMasters.inclusionResolver);
  }
}
