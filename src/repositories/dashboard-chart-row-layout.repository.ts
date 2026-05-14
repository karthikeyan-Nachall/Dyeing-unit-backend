import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources/sf.datasource';
import {
  DashboardChartRowLayout,
  DashboardChartRowLayoutRelations,
} from '../models/dashboard-chart-row-layout.model';

export class DashboardChartRowLayoutRepository extends DefaultCrudRepository<
  DashboardChartRowLayout,
  string,
  DashboardChartRowLayoutRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(DashboardChartRowLayout, dataSource);
  }
}
