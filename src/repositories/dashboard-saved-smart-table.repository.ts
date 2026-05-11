import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {
  DashboardSavedSmartTable,
  DashboardSavedSmartTableRelations,
} from '../models/dashboard-saved-smart-table.model';

export class DashboardSavedSmartTableRepository extends DefaultCrudRepository<
  DashboardSavedSmartTable,
  typeof DashboardSavedSmartTable.prototype.id,
  DashboardSavedSmartTableRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(DashboardSavedSmartTable, dataSource);
  }
}
