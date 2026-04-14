import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  repository,
  BelongsToAccessor,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {ChemicalMaster, ChemicalMasterRelations, BrandMaster} from '../models';
import {BrandMasterRepository} from './brand-master.repository';

export class ChemicalMasterRepository extends DefaultCrudRepository<
  ChemicalMaster,
  typeof ChemicalMaster.prototype.chemicalId,
  ChemicalMasterRelations
> {
  public readonly brand: BelongsToAccessor<
    BrandMaster,
    typeof ChemicalMaster.prototype.chemicalId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('BrandMasterRepository')
    protected brandMasterRepositoryGetter: Getter<BrandMasterRepository>,
  ) {
    super(ChemicalMaster, dataSource);

    this.brand = this.createBelongsToAccessorFor(
      'brand',
      brandMasterRepositoryGetter,
    );
    this.registerInclusionResolver('brand', this.brand.inclusionResolver);
  }
}
