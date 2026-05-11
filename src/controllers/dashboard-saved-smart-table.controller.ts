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
import {DashboardSavedSmartTable} from '../models/dashboard-saved-smart-table.model';
import {DashboardSavedSmartTableRepository} from '../repositories/dashboard-saved-smart-table.repository';

/** RFC 4122 UUID matcher (any version). Used to validate ids supplied by clients. */
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * CRUD for tables the user pinned from the chat assistant onto the Custom Dashboard.
 * Mirrors {@link DashboardSavedSmartChartController} so the dashboard can list both
 * resources with the same UX (rename, delete, reorder).
 */
@authenticate('jwt')
export class DashboardSavedSmartTableController {
  constructor(
    @repository(DashboardSavedSmartTableRepository)
    public dashboardSavedSmartTableRepository: DashboardSavedSmartTableRepository,
  ) {}

  @post('/api/dashboard-saved-smart-tables')
  @response(200, {
    description: 'DashboardSavedSmartTable model instance',
    content: {'application/json': {schema: getModelSchemaRef(DashboardSavedSmartTable)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(DashboardSavedSmartTable, {
            title: 'NewDashboardSavedSmartTable',
            exclude: ['id', 'createdAt', 'updatedAt'],
          }),
        },
      },
    })
    body: Omit<DashboardSavedSmartTable, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<DashboardSavedSmartTable> {
    const now = new Date().toISOString();
    return this.dashboardSavedSmartTableRepository.create({
      ...body,
      // Mint the UUID server-side so clients don't need to (and so we never
      // accept a client-supplied id, even if one leaks into the body).
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
    });
  }

  @get('/api/dashboard-saved-smart-tables/count')
  @response(200, {
    description: 'Count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(DashboardSavedSmartTable) where?: Where<DashboardSavedSmartTable>,
  ): Promise<Count> {
    return this.dashboardSavedSmartTableRepository.count(where);
  }

  @get('/api/dashboard-saved-smart-tables')
  @response(200, {
    description: 'Array of DashboardSavedSmartTable',
    content: {
      'application/json': {
        schema: {type: 'array', items: getModelSchemaRef(DashboardSavedSmartTable)},
      },
    },
  })
  async find(
    @param.filter(DashboardSavedSmartTable) filter?: Filter<DashboardSavedSmartTable>,
  ): Promise<DashboardSavedSmartTable[]> {
    const f: Filter<DashboardSavedSmartTable> = {
      ...filter,
      order: filter?.order ?? ['displayOrder ASC', 'createdAt DESC'],
    };
    return this.dashboardSavedSmartTableRepository.find(f);
  }

  @get('/api/dashboard-saved-smart-tables/{id}')
  @response(200, {
    description: 'DashboardSavedSmartTable',
    content: {'application/json': {schema: getModelSchemaRef(DashboardSavedSmartTable)}},
  })
  async findById(
    @param.path.string('id') id: string,
    @param.filter(DashboardSavedSmartTable, {exclude: 'where'})
    filter?: FilterExcludingWhere<DashboardSavedSmartTable>,
  ): Promise<DashboardSavedSmartTable> {
    assertUuid(id);
    return this.dashboardSavedSmartTableRepository.findById(id, filter);
  }

  @patch('/api/dashboard-saved-smart-tables/{id}')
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
    const patchData: Partial<DashboardSavedSmartTable> = {};

    if (body.title !== undefined) {
      const title = body.title?.trim() ?? '';
      if (!title) {
        throw new HttpErrors.UnprocessableEntity('Title is required');
      }
      patchData.title = title;
    }

    if (body.displayOrder !== undefined) {
      patchData.displayOrder =
        body.displayOrder === null ? undefined : Number(body.displayOrder);
    }

    if (Object.keys(patchData).length === 0) {
      throw new HttpErrors.UnprocessableEntity('No updatable fields supplied');
    }

    patchData.updatedAt = new Date().toISOString();
    await this.dashboardSavedSmartTableRepository.updateById(id, patchData);
  }

  /**
   * Bulk-rewrite the `displayOrder` for a list of saved tables so the user-rearranged
   * sequence is persisted in one round trip. Indices are assigned positionally in the
   * payload (first id → 0, second → 1, …) so the dashboard can render the array as-is.
   */
  @post('/api/dashboard-saved-smart-tables/reorder')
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
        this.dashboardSavedSmartTableRepository.updateById(id, {
          displayOrder: index,
          updatedAt: now,
        }),
      ),
    );
  }

  @del('/api/dashboard-saved-smart-tables/{id}')
  @response(204, {description: 'Deleted'})
  async deleteById(@param.path.string('id') id: string): Promise<void> {
    assertUuid(id);
    await this.dashboardSavedSmartTableRepository.deleteById(id);
  }
}

/** Reject malformed path-ids early so we never call the repo with a non-UUID. */
function assertUuid(value: string): void {
  if (!UUID_PATTERN.test(value)) {
    throw new HttpErrors.BadRequest('Id must be a valid UUID');
  }
}
