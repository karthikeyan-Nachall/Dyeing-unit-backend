import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  repository,
  BelongsToAccessor,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {DyeMaster, DyeMasterRelations, BrandMaster} from '../models';
import {BrandMasterRepository} from './brand-master.repository';

export class DyeMasterRepository extends DefaultCrudRepository<
  DyeMaster,
  typeof DyeMaster.prototype.dyeId,
  DyeMasterRelations
> {
  public readonly brand: BelongsToAccessor<
    BrandMaster,
    typeof DyeMaster.prototype.dyeId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('BrandMasterRepository')
    protected brandMasterRepositoryGetter: Getter<BrandMasterRepository>,
  ) {
    super(DyeMaster, dataSource);

    this.brand = this.createBelongsToAccessorFor(
      'brand',
      brandMasterRepositoryGetter,
    );
    this.registerInclusionResolver('brand', this.brand.inclusionResolver);
  }
}
