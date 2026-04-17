import {
  Count,
  CountSchema,
  Filter,
  FilterExcludingWhere,
  repository,
  Where,
} from '@loopback/repository';
import {
  post,
  param,
  get,
  getModelSchemaRef,
  patch,
  del,
  requestBody,
  response,
} from '@loopback/rest';
import { Order } from '../models';
import { OrderRepository } from '../repositories';
import { authenticate } from '@loopback/authentication';

@authenticate('jwt')
export class OrderController {
  constructor(
    @repository(OrderRepository)
    public orderRepository: OrderRepository,
  ) { }

  @post('/api/orders')
  @response(200, {
    description: 'Order model instance',
    content: { 'application/json': { schema: getModelSchemaRef(Order) } },
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Order, {
            title: 'NewOrder',
            exclude: ['id', 'createdAt'],
          }),
        },
      },
    })
    order: Omit<Order, 'id'>,
  ): Promise<Order> {
    if (!order.orderNo) {
      order.orderNo = await this.generateSequence('ORD', Number(order.customerId));
    }
    return this.orderRepository.create(order);
  }

  @post('/api/orders/create-quotation')
  @response(200, {
    description: 'Quotation Order model instance',
    content: { 'application/json': { schema: getModelSchemaRef(Order) } },
  })
  async createQuotation(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            additionalProperties: true
          }
        },
      },
    })
    payload: any,
  ): Promise<Order> {
    console.log('--- CREATE QUOTATION PAYLOAD ---', JSON.stringify(payload, null, 2));
    const orderData: Omit<Order, 'id'> = new Order({
      customerId: payload.customerId,
      colorMasterIds: payload.colorMasterIds,
      mlrId: payload.mlrId,
      totalCost: payload.totalCost,
      costBreakdown: payload.costBreakdown,
      recipe: payload.recipe,
      orderType: 'QUOTATION',
      status: 'PENDING',
      orderNo: await this.generateSequence('QUT', Number(payload.customerId))
    });
    console.log('--- CREATING ORDER DATA ---', JSON.stringify(orderData, null, 2));
    return this.orderRepository.create(orderData);
  }

  private async generateSequence(prefix: string, customerId: number): Promise<string> {
    const cid = Number(customerId);
    console.log(`[SEQUENCE DEBUG] Request: prefix="${prefix}", customerId=${cid} (original: ${customerId})`);

    if (isNaN(cid) || cid <= 0) {
      console.error(`[SEQUENCE DEBUG] CRITICAL ERROR: Invalid customerId "${customerId}"! Sequence might be globally shared or reset.`);
    }

    const latestOrder = await this.orderRepository.findOne({
      where: {
        customerId: isNaN(cid) ? undefined : cid,
        orderNo: { like: `${prefix}%` }
      },
      order: ['id DESC']
    });

    console.log(`[SEQUENCE DEBUG] Latest order found for customer ${cid}:`, latestOrder ? latestOrder.orderNo : 'NONE_FOUND');

    let nextNum = 10001;
    if (latestOrder && latestOrder.orderNo) {
      const match = latestOrder.orderNo.match(new RegExp(`^${prefix}(\\d+)`));
      if (match && match[1]) {
        nextNum = parseInt(match[1], 10) + 1;
      }
    }
    const result = `${prefix}${nextNum}`;
    console.log(`[SEQUENCE DEBUG] FINAL RESULT: ${result}`);
    return result;
  }

  @get('/api/orders/count')
  @response(200, {
    description: 'Order model count',
    content: { 'application/json': { schema: CountSchema } },
  })
  async count(
    @param.where(Order) where?: Where<Order>,
  ): Promise<Count> {
    return this.orderRepository.count(where);
  }

  @get('/api/orders')
  @response(200, {
    description: 'Array of Order model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Order, { includeRelations: true }),
        },
      },
    },
  })
  async find(
    @param.filter(Order) filter?: Filter<Order>,
  ): Promise<Order[]> {
    return this.orderRepository.find(filter);
  }

  @patch('/api/orders')
  @response(200, {
    description: 'Order PATCH success count',
    content: { 'application/json': { schema: CountSchema } },
  })
  async updateAll(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Order, { partial: true }),
        },
      },
    })
    order: Order,
    @param.where(Order) where?: Where<Order>,
  ): Promise<Count> {
    return this.orderRepository.updateAll(order, where);
  }

  @get('/api/orders/{id}')
  @response(200, {
    description: 'Order model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Order, { includeRelations: true }),
      },
    },
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(Order, { exclude: 'where' }) filter?: FilterExcludingWhere<Order>,
  ): Promise<Order> {
    return this.orderRepository.findById(id, filter);
  }

  @patch('/api/orders/{id}')
  @response(204, {
    description: 'Order PATCH success',
  })
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(Order, { partial: true }),
        },
      },
    })
    order: Order,
  ): Promise<void> {
    await this.orderRepository.updateById(id, order);
  }

  @del('/api/orders/{id}')
  @response(204, {
    description: 'Order DELETE success',
  })
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.orderRepository.deleteById(id);
  }
}
