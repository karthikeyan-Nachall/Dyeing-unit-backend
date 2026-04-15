import {inject} from '@loopback/core';
import {post, requestBody, response, HttpErrors} from '@loopback/rest';
import {RateCalculatorService} from '../services';
import {
  RateCalculatorRequest,
  RateCalculatorResponse,
} from '../types/rate-calculator.types';
import {authenticate} from '@loopback/authentication';

/**
 * POST /rate-calculator
 *
 * Calculates chemical and dye costs for a dyeing job based on
 * either a color_name or lab_master_id.
 */
@authenticate('jwt')
export class RateCalculatorController {
  constructor(
    @inject('services.RateCalculatorService')
    private rateCalculatorService: RateCalculatorService,
  ) {}

  @post('/api/rate-calculator')
  @response(200, {
    description: 'Dyeing rate calculation result',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            customer_id: {type: 'number'},
            lab_master_id: {type: 'number'},
            lab_name: {type: 'string'},
            color_name: {type: 'string'},
            stages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  stage_id: {type: 'number'},
                  stage_name: {type: 'string'},
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        item_name: {type: 'string'},
                        item_type: {type: 'string', enum: ['chemical', 'dye']},
                        percentage: {type: 'number'},
                        quantity: {type: 'number'},
                        rate: {type: 'number'},
                        amount: {type: 'number'},
                      },
                    },
                  },
                  stage_chemical_cost: {type: 'number'},
                  stage_dye_cost: {type: 'number'},
                  stage_total: {type: 'number'},
                },
              },
            },
            total_chemical_cost: {type: 'number'},
            total_dye_cost: {type: 'number'},
            grand_total: {type: 'number'},
          },
        },
      },
    },
  })
  async calculate(
    @requestBody({
      description: 'Rate Calculator Input',
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['customer_id'],
            properties: {
              customer_id: {
                type: 'number',
                description: 'ID of the customer',
                example: 1,
              },
              color_name: {
                type: 'string',
                description: 'Color name (provide this OR lab_master_id)',
                example: 'BARELY BLUE',
              },
              lab_master_id: {
                type: 'number',
                description: 'Lab master ID (provide this OR color_name)',
                example: 1,
              },
              quantity: {
                type: 'number',
                description: 'Batch quantity in kg',
                example: 1000,
              },
              weight: {
                type: 'number',
                description: 'Fabric weight in kg (used for percentage-based calculations)',
                example: 1000,
              },
            },
          },
        },
      },
    })
    requestPayload: RateCalculatorRequest,
  ): Promise<RateCalculatorResponse> {
    // Validate that at least one of color_name or lab_master_id is provided
    if (!requestPayload.color_name && requestPayload.lab_master_id == null) {
      throw new HttpErrors.BadRequest(
        'Either color_name or lab_master_id must be provided.',
      );
    }



    try {
      return await this.rateCalculatorService.calculate(requestPayload);
    } catch (err) {
      if (err instanceof Error) {
        throw new HttpErrors.UnprocessableEntity(err.message);
      }
      throw err;
    }
  }
}
