import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import { FinishRoute } from '../models/finish-route.model';
import {FinishRouteRelations} from '../models/finish-route.model';

export class FinishRouteRepository extends DefaultCrudRepository<
  FinishRoute,
  typeof FinishRoute.prototype.routeId,
  FinishRouteRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(FinishRoute, dataSource);
  }
}
