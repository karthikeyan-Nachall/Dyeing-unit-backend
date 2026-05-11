import {Entity, model, property} from '@loopback/repository';

/**
 * A saved data table the user pinned to the Custom Dashboard from the chat assistant.
 *
 * Mirrors `DashboardSavedSmartChart` shape so the dashboard can list both side-by-side
 * with consistent rename / delete / reorder UX, but stores ONLY what's needed to re-run
 * the SELECT and render rows + columns (no chart HTML, theme, or render spec).
 */
@model({
  settings: {
    idInjection: false,
    postgresql: {schema: 'public', table: 'dashboard_saved_smart_table'},
    strict: true,
  },
})
export class DashboardSavedSmartTable extends Entity {
  /**
   * Stable, opaque, application-generated identifier (UUID v4).
   *
   * Mirrors {@link DashboardSavedSmartChart.id}: the controller mints the value
   * via Node's `crypto.randomUUID()` on `create`, so we don't depend on the
   * database having `pgcrypto` / `uuid-ossp` enabled at insert time.
   */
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

  /** SELECT executed by `/render-table` on every refresh. Same SQL guards as `/render-chart`. */
  @property({
    type: 'string',
    required: true,
    postgresql: {columnName: 'sql_query', dataType: 'text'},
  })
  sqlQuery: string;

  /** Total row count when this table was generated. Useful for an at-a-glance row hint. */
  @property({
    type: 'number',
    postgresql: {columnName: 'row_count', dataType: 'integer'},
  })
  rowCount?: number;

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

  constructor(data?: Partial<DashboardSavedSmartTable>) {
    super(data);
  }
}

export type DashboardSavedSmartTableRelations = {};
