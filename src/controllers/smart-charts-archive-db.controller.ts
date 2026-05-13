import {inject} from '@loopback/core';
import {get, HttpErrors, Request, response, RestBindings} from '@loopback/rest';
import {SfDataSource} from '../datasources/sf.datasource';

/**
 * Resolved Postgres settings for the `sf` datasource (same env keys as
 * {@link SfDataSource} / `sf.datasource.ts`). The Archive smart-charts service
 * calls this endpoint so it never duplicates DB_HOST / DB_PASSWORD in its own .env.
 */
export type SmartChartsPostgresConfigResponse = {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  /** Not part of the LoopBack connector object; defaults to `public`. */
  schema: string;
};

/**
 * Internal-only: returns the live `sf` datasource connection fields.
 *
 * Protected by `X-Smart-Charts-Archive-Token` matching `process.env.SMART_CHARTS_ARCHIVE_DB_SECRET`
 * on this server. Configure the same secret in Archive's `.env` so only your
 * Archive process can read credentials — never expose this route without the secret.
 */
export class SmartChartsArchiveDbController {
  constructor(
    @inject('datasources.sf')
    private readonly sfDataSource: SfDataSource,
  ) {}

  @get('/api/internal/smart-charts-postgres-config')
  @response(200, {
    description: 'Postgres connection settings for the smart-charts Archive service',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            host: {type: 'string'},
            port: {type: 'number'},
            database: {type: 'string'},
            user: {type: 'string'},
            password: {type: 'string'},
            schema: {type: 'string'},
          },
          required: ['host', 'port', 'database', 'user', 'password', 'schema'],
        },
      },
    },
  })
  postgresConfig(
    @inject(RestBindings.Http.REQUEST) req: Request,
  ): SmartChartsPostgresConfigResponse {
    const expected = process.env.SMART_CHARTS_ARCHIVE_DB_SECRET?.trim();
    if (!expected) {
      throw new HttpErrors.ServiceUnavailable(
        'SMART_CHARTS_ARCHIVE_DB_SECRET is not set on this server; refusing to expose DB config.',
      );
    }
    const tokenRaw = req.headers['x-smart-charts-archive-token'];
    const token = Array.isArray(tokenRaw) ? tokenRaw[0] : tokenRaw;
    if (!token || token !== expected) {
      throw new HttpErrors.Unauthorized(
        'Missing or invalid X-Smart-Charts-Archive-Token header.',
      );
    }

    // Read whatever the running `sf` datasource actually resolved to — identical
    // source of truth as `SfDataSource` (see `sf.datasource.ts`, unchanged).
    const settings = this.sfDataSource.settings as Record<string, unknown>;
    const host = String(settings.host ?? '');
    const port = coercePort(settings.port);
    const database = String(settings.database ?? '');
    const user = String(settings.user ?? '');
    const password = settings.password == null ? '' : String(settings.password);
    const schema = process.env.DB_SCHEMA?.trim() || 'public';

    if (!host || !database || !user) {
      throw new HttpErrors.ServiceUnavailable(
        'sf datasource is missing host, database, or user — check DB_* env on this server.',
      );
    }

    return {host, port, database, user, password, schema};
  }
}

function coercePort(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return 5432;
}
