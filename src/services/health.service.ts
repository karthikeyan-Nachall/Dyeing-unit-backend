import {injectable, inject, BindingScope} from '@loopback/core';
import {SfDataSource} from '../datasources/sf.datasource';

@injectable({scope: BindingScope.TRANSIENT})
export class HealthService {
  constructor(
    @inject('datasources.sf') private dataSource: SfDataSource,
  ) {}

  async check() {
    return {
      status: "ok", 
    };
  }
}