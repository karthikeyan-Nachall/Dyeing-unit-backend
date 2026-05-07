import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {ProcessRoute, ProcessRouteRelations} from '../models';

export class ProcessRouteRepository extends DefaultCrudRepository<
  ProcessRoute,
  typeof ProcessRoute.prototype.routeId,
  ProcessRouteRelations
> {
  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
  ) {
    super(ProcessRoute, dataSource);
  }
}
