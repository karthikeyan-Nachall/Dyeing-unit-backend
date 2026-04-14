import {get} from '@loopback/rest';
import {inject} from '@loopback/core';
import {HealthService} from '../services/health.service';

export class HealthController {
  constructor(
    @inject('services.HealthService')
    private healthService: HealthService,
  ) {}

  @get('/health', {
    responses: {
      '200': {
        description: 'Health check',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                status: {type: 'string'},
              },
            },
          },
        },
      },
    },
  })
  async health() {
    return this.healthService.check();
  }
}