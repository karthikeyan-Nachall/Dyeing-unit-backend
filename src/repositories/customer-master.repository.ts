import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {CustomerMaster, CustomerMasterRelations} from '../models';

export class CustomerMasterRepository extends DefaultCrudRepository<
  CustomerMaster,
  typeof CustomerMaster.prototype.customerId,
  CustomerMasterRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(CustomerMaster, dataSource);
  }
}
