import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, HasManyRepositoryFactory, repository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {ColorMaster, ColorMasterRelations, LabMaster} from '../models';
import {LabMasterRepository} from './lab-master.repository';

export class ColorMasterRepository extends DefaultCrudRepository<
  ColorMaster,
  typeof ColorMaster.prototype.colorMasterId,
  ColorMasterRelations
> {
  public readonly labMasters: HasManyRepositoryFactory<
    LabMaster,
    typeof ColorMaster.prototype.colorMasterId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('LabMasterRepository')
    protected labMasterRepositoryGetter: Getter<LabMasterRepository>,
  ) {
    super(ColorMaster, dataSource);
    this.labMasters = this.createHasManyRepositoryFactoryFor(
      'labMasters',
      labMasterRepositoryGetter,
    );
    this.registerInclusionResolver('labMasters', this.labMasters.inclusionResolver);
  }
}
