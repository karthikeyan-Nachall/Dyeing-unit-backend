import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {MlrRecipeHistory} from '../models';

export class MlrRecipeHistoryRepository extends DefaultCrudRepository<
  MlrRecipeHistory,
  typeof MlrRecipeHistory.prototype.id,
  Record<string, never>
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(MlrRecipeHistory, dataSource);
  }
}
