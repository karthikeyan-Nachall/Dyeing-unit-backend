import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {Batch, BatchRelations} from '../models';

export class BatchRepository extends DefaultCrudRepository<
  Batch,
  typeof Batch.prototype.id,
  BatchRelations
> {
  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
  ) {
    super(Batch, dataSource);
  }
}
