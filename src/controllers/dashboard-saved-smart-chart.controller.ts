import {randomUUID} from 'crypto';
import {
  Count,
  CountSchema,
  Filter,
  FilterExcludingWhere,
  repository,
  Where,
} from '@loopback/repository';
import {
  del,
  get,
  getModelSchemaRef,
  HttpErrors,
  param,
  patch,
  post,
  requestBody,
  response,
} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {DashboardSavedSmartChart} from '../models/dashboard-saved-smart-chart.model';
import {DashboardSavedSmartChartRepository} from '../repositories/dashboard-saved-smart-chart.repository';

/** RFC 4122 UUID matcher (any version). Used to validate ids supplied by clients. */
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@authenticate('jwt')
export class DashboardSavedSmartChartController {
  constructor(
    @repository(DashboardSavedSmartChartRepository)
    public dashboardSavedSmartChartRepository: DashboardSavedSmartChartRepository,
  ) {}

  @post('/api/dashboard-saved-smart-charts')
  @response(200, {
    description: 'DashboardSavedSmartChart model instance',
    content: {'application/json': {schema: getModelSchemaRef(DashboardSavedSmartChart)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(DashboardSavedSmartChart, {
            title: 'NewDashboardSavedSmartChart',
            exclude: ['id', 'createdAt', 'updatedAt'],
          }),
        },
      },
    })
    body: Omit<DashboardSavedSmartChart, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<DashboardSavedSmartChart> {
    const now = new Date().toISOString();
    return this.dashboardSavedSmartChartRepository.create({
      ...body,

      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
    });
  }

  @get('/api/dashboard-saved-smart-charts/count')
  @response(200, {
    description: 'Count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(DashboardSavedSmartChart) where?: Where<DashboardSavedSmartChart>,
  ): Promise<Count> {
    return this.dashboardSavedSmartChartRepository.count(where);
  }

  @get('/api/dashboard-saved-smart-charts')
  @response(200, {
    description: 'Array of DashboardSavedSmartChart',
    content: {
      'application/json': {
        schema: {type: 'array', items: getModelSchemaRef(DashboardSavedSmartChart)},
      },
    },
  })
  async find(
    @param.filter(DashboardSavedSmartChart) filter?: Filter<DashboardSavedSmartChart>,
  ): Promise<DashboardSavedSmartChart[]> {
    const f: Filter<DashboardSavedSmartChart> = {
      ...filter,
      order: filter?.order ?? ['displayOrder ASC', 'createdAt DESC'],
    };
    return this.dashboardSavedSmartChartRepository.find(f);
  }

  @get('/api/dashboard-saved-smart-charts/{id}')
  @response(200, {
    description: 'DashboardSavedSmartChart',
    content: {'application/json': {schema: getModelSchemaRef(DashboardSavedSmartChart)}},
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(DashboardSavedSmartChart, {exclude: 'where'})
    filter?: FilterExcludingWhere<DashboardSavedSmartChart>,
  ): Promise<DashboardSavedSmartChart> {
    assertUuid(id);
    return this.dashboardSavedSmartChartRepository.findById(id, filter);
  }

  @patch('/api/dashboard-saved-smart-charts/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.string('id') id: string,
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              title: {type: 'string', maxLength: 512},
              displayOrder: {type: 'number', nullable: true},
            },
          },
        },
      },
    })
    body: {title?: string; displayOrder?: number | null},
  ): Promise<void> {
    assertUuid(id);
    const patchData: Partial<DashboardSavedSmartChart> = {};

    if (body.title !== undefined) {
      const title = body.title?.trim() ?? '';
      if (!title) {
        throw new HttpErrors.UnprocessableEntity('Title is required');
      }
      patchData.title = title;
    }

    if (body.displayOrder !== undefined) {
      // Allow `null` to clear the manual position back to "unranked".
      patchData.displayOrder =
        body.displayOrder === null ? undefined : Number(body.displayOrder);
    }

    if (Object.keys(patchData).length === 0) {
      throw new HttpErrors.UnprocessableEntity('No updatable fields supplied');
    }

    patchData.updatedAt = new Date().toISOString();
    await this.dashboardSavedSmartChartRepository.updateById(id, patchData);
  }

  /**
   * Bulk-rewrite the `displayOrder` for a list of saved charts so the user-rearranged
   * sequence is persisted in one round trip. Indices are assigned positionally in the
   * payload (first id → 0, second → 1, …) so the dashboard can render the array as-is.
   */
  @post('/api/dashboard-saved-smart-charts/reorder')
  @response(204, {description: 'Reordered'})
  async reorder(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              orderedIds: {
                type: 'array',
                items: {type: 'string', format: 'uuid'},
                minItems: 1,
              },
            },
            required: ['orderedIds'],
          },
        },
      },
    })
    body: {orderedIds: string[]},
  ): Promise<void> {
    const ids = Array.isArray(body?.orderedIds) ? body.orderedIds : [];
    if (ids.length === 0) {
      throw new HttpErrors.UnprocessableEntity('orderedIds must not be empty');
    }
    const seen = new Set<string>();
    for (const raw of ids) {
      const id = typeof raw === 'string' ? raw : '';
      if (!UUID_PATTERN.test(id)) {
        throw new HttpErrors.UnprocessableEntity(
          'orderedIds must be valid UUIDs',
        );
      }
      if (seen.has(id)) {
        throw new HttpErrors.UnprocessableEntity(
          'orderedIds must not contain duplicates',
        );
      }
      seen.add(id);
    }

    const now = new Date().toISOString();
    await Promise.all(
      ids.map((id, index) =>
        this.dashboardSavedSmartChartRepository.updateById(id, {
          displayOrder: index,
          updatedAt: now,
        }),
      ),
    );
  }

  @del('/api/dashboard-saved-smart-charts/{id}')
  @response(204, {description: 'Deleted'})
  async deleteById(@param.path.string('id') id: string): Promise<void> {
    assertUuid(id);
    await this.dashboardSavedSmartChartRepository.deleteById(id);
  }
}

/** Reject malformed path-ids early so we never call the repo with a non-UUID. */
function assertUuid(value: string): void {
  if (!UUID_PATTERN.test(value)) {
    throw new HttpErrors.BadRequest('Id must be a valid UUID');
  }
}
