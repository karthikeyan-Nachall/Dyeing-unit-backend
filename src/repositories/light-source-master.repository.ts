import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {LightSourceMaster, LightSourceMasterRelations} from '../models';

export class LightSourceMasterRepository extends DefaultCrudRepository<
  LightSourceMaster,
  typeof LightSourceMaster.prototype.lightSourceId,
  LightSourceMasterRelations
> {
  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
  ) {
    super(LightSourceMaster, dataSource);
  }
}
