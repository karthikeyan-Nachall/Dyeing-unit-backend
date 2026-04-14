import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {ConfigOption, ConfigOptionRelations} from '../models';

export class ConfigOptionRepository extends DefaultCrudRepository<
  ConfigOption,
  typeof ConfigOption.prototype.id,
  ConfigOptionRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(ConfigOption, dataSource);
  }
}
