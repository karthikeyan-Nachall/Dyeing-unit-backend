import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {DeliveryInvoice, DeliveryInvoiceRelations} from '../models';

export class DeliveryInvoiceRepository extends DefaultCrudRepository<
  DeliveryInvoice,
  typeof DeliveryInvoice.prototype.id,
  DeliveryInvoiceRelations
> {
  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
  ) {
    super(DeliveryInvoice, dataSource);
  }
}
