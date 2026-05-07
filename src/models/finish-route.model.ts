import { model, property, Options, Entity } from '@loopback/repository';


@model({
  settings: {
    idInjection: false,
    postgresql: { schema: 'public', table: 'finish_route_master' },
  },
})


export class FinishRoute extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
    postgresql: { columnName: 'route_id', dataType: 'integer' },
  })
  routeId?: number;


  @property({
    type: 'string',
    required: true,
    postgresql: { columnName: 'route_name', dataType: 'varchar', dataLength: 255 },
  })
  routeName!: string;


  @property({
    type: 'number',
    postgresql: { columnName: 'rate', dataType: 'decimal', precision: 10, scale: 2 },
  })
  rate?: number;


  @property({
    type: 'string',
    postgresql: { columnName: 'description', dataType: 'text' },
  })
  description?: string;


  @property({
    type: 'boolean',
    default: true,
    postgresql: { columnName: 'is_active', dataType: 'boolean' },
  })
  isActive?: boolean;


  constructor(data?: Partial<FinishRoute>) {



    super(data);
  }
}

export interface FinishRouteRelations {
  // describe navigational properties here
}



export type FinishRoutWithRelations = FinishRoute & FinishRouteRelations;










