import {repository} from '@loopback/repository';
import {get, getModelSchemaRef, param, post, requestBody, response} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {inject} from '@loopback/core';
import {SecurityBindings, UserProfile} from '@loopback/security';
import {Filter} from '@loopback/repository';
import {MlrRecipeHistory} from '../models';
import {MlrRecipeHistoryRepository} from '../repositories';

export class MlrRecipeHistoryController {
  constructor(
    @repository(MlrRecipeHistoryRepository)
    public mlrRecipeHistoryRepository: MlrRecipeHistoryRepository,
  ) {}

  @authenticate('jwt')
  @post('/api/mlr-recipe-history', {
    responses: {
      '200': {
        description: 'Created MLR recipe history row',
        content: {'application/json': {schema: getModelSchemaRef(MlrRecipeHistory)}},
      },
    },
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['customerId', 'colorMasterId', 'mlrId', 'recipe'],
            properties: {
              customerId: {type: 'number'},
              fabricId: {type: 'number'},
              colorMasterId: {type: 'number'},
              mlrId: {type: 'number'},
              companyName: {type: 'string'},
              fabricName: {type: 'string'},
              colorName: {type: 'string'},
              mlrCode: {type: 'string'},
              recipe: {type: 'array'},
              costBreakdown: {type: 'array'},
              totalCost: {type: 'number'},
            },
          },
        },
      },
    })
    body: {
      customerId: number;
      fabricId?: number;
      colorMasterId: number;
      mlrId: number;
      companyName?: string;
      fabricName?: string;
      colorName?: string;
      mlrCode?: string;
      recipe: object[];
      costBreakdown?: object[];
      totalCost?: number;
    },
    @inject(SecurityBindings.USER) currentUser: UserProfile,
  ): Promise<MlrRecipeHistory> {
    const who =
      (currentUser as UserProfile & {name?: string; username?: string}).name ||
      (currentUser as UserProfile & {username?: string}).username ||
      'User';
    const now = new Date().toISOString();
    return this.mlrRecipeHistoryRepository.create(
      new MlrRecipeHistory({
        customerId: Number(body.customerId),
        fabricId: body.fabricId != null ? Number(body.fabricId) : undefined,
        colorMasterId: Number(body.colorMasterId),
        mlrId: Number(body.mlrId),
        companyName: body.companyName,
        fabricName: body.fabricName,
        colorName: body.colorName,
        mlrCode: body.mlrCode,
        recipe: body.recipe ?? [],
        costBreakdown: body.costBreakdown ?? [],
        totalCost: body.totalCost != null ? Number(body.totalCost) : undefined,
        createdAt: now,
        createdBy: who,
      }),
    );
  }

  @authenticate('jwt')
  @get('/api/mlr-recipe-history', {
    responses: {
      '200': {
        description: 'Array of MlrRecipeHistory',
        content: {
          'application/json': {
            schema: {type: 'array', items: getModelSchemaRef(MlrRecipeHistory)},
          },
        },
      },
    },
  })
  async find(
    @param.filter(MlrRecipeHistory) filter?: Filter<MlrRecipeHistory>,
  ): Promise<MlrRecipeHistory[]> {
    const f: Filter<MlrRecipeHistory> = {
      ...filter,
      order: filter?.order ?? ['createdAt DESC', 'id DESC'],
    };
    return this.mlrRecipeHistoryRepository.find(f);
  }

  @authenticate('jwt')
  @get('/api/mlr-recipe-history/{id}', {
    responses: {
      '200': {
        description: 'MlrRecipeHistory',
        content: {'application/json': {schema: getModelSchemaRef(MlrRecipeHistory)}},
      },
    },
  })
  async findById(@param.path.number('id') id: number): Promise<MlrRecipeHistory> {
    return this.mlrRecipeHistoryRepository.findById(id);
  }
}
