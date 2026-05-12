import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {BatchRouteProgress, BatchRouteProgressRelations} from '../models';

export class BatchRouteProgressRepository extends DefaultCrudRepository<
  BatchRouteProgress,
  typeof BatchRouteProgress.prototype.id,
  BatchRouteProgressRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(BatchRouteProgress, dataSource);
  }
}
