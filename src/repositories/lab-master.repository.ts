import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  HasManyRepositoryFactory,
  BelongsToAccessor,
  repository,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {LabMaster, LabMasterRelations, ColorMaster} from '../models';
import {ColorMasterRepository} from './color-master.repository';

export class LabMasterRepository extends DefaultCrudRepository<
  LabMaster,
  typeof LabMaster.prototype.labMasterId,
  LabMasterRelations
> {
  public readonly colorMaster: BelongsToAccessor<
    ColorMaster,
    typeof LabMaster.prototype.labMasterId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('ColorMasterRepository')
    protected colorMasterRepositoryGetter: Getter<ColorMasterRepository>,
  ) {
    super(LabMaster, dataSource);
    this.colorMaster = this.createBelongsToAccessorFor(
      'colorMaster',
      colorMasterRepositoryGetter,
    );
    this.registerInclusionResolver('colorMaster', this.colorMaster.inclusionResolver);
  }
}
