import {randomUUID} from 'node:crypto';
import {repository} from '@loopback/repository';
import {get, HttpErrors, put, requestBody, response} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {DashboardChartRowLayout} from '../models/dashboard-chart-row-layout.model';
import {DashboardChartRowLayoutRepository} from '../repositories/dashboard-chart-row-layout.repository';

/** GET response: layouts for saved charts vs saved tables (same singleton DB row, different columns). */
export type DashboardRowLayoutsPayload = {
  chartRowLayout: number[] | null;
  tableRowLayout: number[] | null;
};

/** PUT body: send `chartRowLayout` and/or `tableRowLayout` — omitted keys are left unchanged. */
export type DashboardRowLayoutsPutBody = {
  chartRowLayout?: number[] | null;
  tableRowLayout?: number[] | null;
};

function parseStoredLayout(json: string | null | undefined): number[] | null {
  if (json == null || String(json).trim() === '') return null;
  try {
    const v = JSON.parse(json) as unknown;
    if (!Array.isArray(v) || v.length === 0) return null;
    const ints = v.map((x) => Math.round(Number(x)));
    if (!ints.every((x) => Number.isFinite(x) && x >= 1)) return null;
    return ints;
  } catch {
    return null;
  }
}

function assertValidLayoutPayload(layout: number[] | null, field: string): void {
  if (layout === null) return;
  if (!Array.isArray(layout)) {
    throw new HttpErrors.UnprocessableEntity(`${field} must be an array or null`);
  }
  if (layout.length > 40) {
    throw new HttpErrors.UnprocessableEntity(`${field} has too many rows`);
  }
  for (const x of layout) {
    const n = Math.round(Number(x));
    if (!Number.isFinite(n) || n < 1) {
      throw new HttpErrors.UnprocessableEntity(
        `${field} must contain positive integers only`,
      );
    }
  }
}

@authenticate('jwt')
export class DashboardChartRowLayoutController {
  constructor(
    @repository(DashboardChartRowLayoutRepository)
    public dashboardChartRowLayoutRepository: DashboardChartRowLayoutRepository,
  ) {}

  private async getSingletonRow(): Promise<DashboardChartRowLayout> {
    const rows = await this.dashboardChartRowLayoutRepository.find({limit: 1});
    const existing = rows[0];
    if (existing?.id) return existing;
    const now = new Date().toISOString();
    return this.dashboardChartRowLayoutRepository.create({
      id: randomUUID(),
      chartRowLayoutJson: undefined,
      tableRowLayoutJson: undefined,
      updatedAt: now,
    });
  }

  @get('/api/dashboard-chart-row-layout')
  @response(200, {
    description: 'Saved charts / tables per-line layouts (same persistence row)',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            chartRowLayout: {
              oneOf: [
                {type: 'array', items: {type: 'integer', minimum: 1}},
                {type: 'null'},
              ],
            },
            tableRowLayout: {
              oneOf: [
                {type: 'array', items: {type: 'integer', minimum: 1}},
                {type: 'null'},
              ],
            },
          },
        },
      },
    },
  })
  async getLayout(): Promise<DashboardRowLayoutsPayload> {
    const row = await this.getSingletonRow();
    return {
      chartRowLayout: parseStoredLayout(row.chartRowLayoutJson ?? undefined),
      tableRowLayout: parseStoredLayout(row.tableRowLayoutJson ?? undefined),
    };
  }

  @put('/api/dashboard-chart-row-layout')
  @response(200, {
    description: 'Layout saved',
    content: {
      'application/json': {
        schema: {type: 'object', properties: {ok: {type: 'boolean'}}},
      },
    },
  })
  async putLayout(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              chartRowLayout: {
                oneOf: [
                  {type: 'array', items: {type: 'integer', minimum: 1}},
                  {type: 'null'},
                ],
              },
              tableRowLayout: {
                oneOf: [
                  {type: 'array', items: {type: 'integer', minimum: 1}},
                  {type: 'null'},
                ],
              },
            },
          },
        },
      },
    })
    body: DashboardRowLayoutsPutBody,
  ): Promise<{ok: true}> {
    if (body.chartRowLayout === undefined && body.tableRowLayout === undefined) {
      throw new HttpErrors.UnprocessableEntity(
        'Provide chartRowLayout and/or tableRowLayout',
      );
    }
    if (body.chartRowLayout !== undefined) {
      assertValidLayoutPayload(body.chartRowLayout, 'chartRowLayout');
    }
    if (body.tableRowLayout !== undefined) {
      assertValidLayoutPayload(body.tableRowLayout, 'tableRowLayout');
    }
    const now = new Date().toISOString();
    const row = await this.getSingletonRow();
    const id = row.id;
    if (!id) {
      throw new HttpErrors.InternalServerError('Layout row has no id');
    }
    const patch: Partial<DashboardChartRowLayout> = {updatedAt: now};
    if (body.chartRowLayout !== undefined) {
      patch.chartRowLayoutJson =
        body.chartRowLayout === null ? undefined : JSON.stringify(body.chartRowLayout);
    }
    if (body.tableRowLayout !== undefined) {
      patch.tableRowLayoutJson =
        body.tableRowLayout === null ? undefined : JSON.stringify(body.tableRowLayout);
    }
    await this.dashboardChartRowLayoutRepository.updateById(id, patch);
    return {ok: true};
  }
}
