import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {FabricMaster, FabricMasterRelations} from '../models';

export class FabricMasterRepository extends DefaultCrudRepository<
  FabricMaster,
  typeof FabricMaster.prototype.fabricId,
  FabricMasterRelations
> {
  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
  ) {
    super(FabricMaster, dataSource);
  }
}
