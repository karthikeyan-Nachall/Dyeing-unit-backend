import {Entity, model, property} from '@loopback/repository';

@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'dashboard_saved_smart_chart'},
    strict: true,
  },
})
export class DashboardSavedSmartChart extends Entity {
  @property({
    type: 'string',
    id: true,
    generated: false,
    postgresql: {columnName: 'id', dataType: 'uuid'},
  })
  id?: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'title', dataType: 'varchar', dataLength: 512},
  })
  title: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'chart_type', dataType: 'varchar', dataLength: 32},
  })
  chartType: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'x_key', dataType: 'varchar', dataLength: 255},
  })
  xKey: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'y_key', dataType: 'varchar', dataLength: 255},
  })
  yKey: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'sql_query', dataType: 'text'},
  })
  sqlQuery: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'chart_theme_json', dataType: 'text'},
  })
  chartThemeJson?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'document_css', dataType: 'text'},
  })
  documentCss?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'chart_html_snapshot', dataType: 'text'},
  })
  chartHtmlSnapshot?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'chart_preset', dataType: 'varchar', dataLength: 128},
  })
  chartPreset?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'chart_render_spec_json', dataType: 'text'},
  })
  chartRenderSpecJson?: string;

  @property({
    type: 'string',
    postgresql: {columnName: 'drill_down_json', dataType: 'text'},
  })
  drillDownJson?: string;

  /** User-controlled position on the dashboard. Lower numbers render first; NULL = unranked (sorts last). */
  @property({
    type: 'number',
    postgresql: {columnName: 'display_order', dataType: 'integer'},
  })
  displayOrder?: number;

  @property({
    type: 'date',
    postgresql: {columnName: 'created_at', dataType: 'timestamp with time zone'},
  })
  createdAt?: string;

  @property({
    type: 'date',
    postgresql: {columnName: 'updated_at', dataType: 'timestamp with time zone'},
  })
  updatedAt?: string;

  constructor(data?: Partial<DashboardSavedSmartChart>) {
    super(data);
  }
}

export type DashboardSavedSmartChartRelations = {};
