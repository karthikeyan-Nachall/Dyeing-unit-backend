import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'dashboard_chart_row_layout'},
    strict: true,
  },
})
export class DashboardChartRowLayout extends Entity {
  @property({
    type: 'string',
    id: true,
    generated: false,
    postgresql: {columnName: 'id', dataType: 'uuid'},
  })
  id?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'chart_row_layout_json', dataType: 'text'},
  })
  chartRowLayoutJson?: string | null;

  @property({
    type: 'string',
    postgresql: {columnName: 'table_row_layout_json', dataType: 'text'},
  })
  tableRowLayoutJson?: string | null;

  @property({
    type: 'date',
    postgresql: {columnName: 'updated_at', dataType: 'timestamp with time zone'},
  })
  updatedAt?: string;

  constructor(data?: Partial<DashboardChartRowLayout>) {
    super(data);
  }
}

export type DashboardChartRowLayoutRelations = {};
