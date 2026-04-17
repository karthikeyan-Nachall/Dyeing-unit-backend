import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, repository, BelongsToAccessor} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {MlrMaster, MlrMasterRelations, ColorMaster} from '../models';
import {ColorMasterRepository} from './color-master.repository';

export class MlrMasterRepository extends DefaultCrudRepository<
  MlrMaster,
  typeof MlrMaster.prototype.id,
  MlrMasterRelations
> {
  public readonly colorMaster: BelongsToAccessor<ColorMaster, typeof MlrMaster.prototype.id>;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('ColorMasterRepository')
    protected colorMasterRepositoryGetter: Getter<ColorMasterRepository>,
  ) {
    super(MlrMaster, dataSource);
    this.colorMaster = this.createBelongsToAccessorFor('colorMaster', colorMasterRepositoryGetter);
    this.registerInclusionResolver('colorMaster', this.colorMaster.inclusionResolver);
  }
}
