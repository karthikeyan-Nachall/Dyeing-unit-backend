import {injectable, inject, BindingScope} from '@loopback/core';
import {DbDataSource} from '../datasources/db.datasources';

@injectable({scope: BindingScope.TRANSIENT})
export class HealthService {
  constructor(
    @inject('datasources.db') private dataSource: DbDataSource,
  ) {}

  async check() {
    return {
      status: "ok", 
    };
  }
}