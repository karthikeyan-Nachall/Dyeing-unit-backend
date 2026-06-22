import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources/sf.datasource';
import {LabCard, LabCardRelations} from '../models';

export class LabCardRepository extends DefaultCrudRepository<
  LabCard,
  typeof LabCard.prototype.id,
  LabCardRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(LabCard, dataSource);
  }
}
