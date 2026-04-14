import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  repository,
  HasManyRepositoryFactory,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {BrandMaster, BrandMasterRelations, ChemicalMaster, DyeMaster} from '../models';
import {ChemicalMasterRepository} from './chemical-master.repository';
import {DyeMasterRepository} from './dye-master.repository';

export class BrandMasterRepository extends DefaultCrudRepository<
  BrandMaster,
  typeof BrandMaster.prototype.brandId,
  BrandMasterRelations
> {
  public readonly chemicals: HasManyRepositoryFactory<
    ChemicalMaster,
    typeof BrandMaster.prototype.brandId
  >;

  public readonly dyes: HasManyRepositoryFactory<
    DyeMaster,
    typeof BrandMaster.prototype.brandId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('ChemicalMasterRepository')
    protected chemicalMasterRepositoryGetter: Getter<ChemicalMasterRepository>,
    @repository.getter('DyeMasterRepository')
    protected dyeMasterRepositoryGetter: Getter<DyeMasterRepository>,
  ) {
    super(BrandMaster, dataSource);

    this.chemicals = this.createHasManyRepositoryFactoryFor(
      'chemicals',
      chemicalMasterRepositoryGetter,
    );
    this.registerInclusionResolver('chemicals', this.chemicals.inclusionResolver);

    this.dyes = this.createHasManyRepositoryFactoryFor(
      'dyes',
      dyeMasterRepositoryGetter,
    );
    this.registerInclusionResolver('dyes', this.dyes.inclusionResolver);
  }
}
