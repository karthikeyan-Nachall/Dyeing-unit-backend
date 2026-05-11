import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {DashboardSavedSmartChart, DashboardSavedSmartChartRelations} from '../models/dashboard-saved-smart-chart.model';

export class DashboardSavedSmartChartRepository extends DefaultCrudRepository<
  DashboardSavedSmartChart,
  typeof DashboardSavedSmartChart.prototype.id,
  DashboardSavedSmartChartRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(DashboardSavedSmartChart, dataSource);
  }
}
