import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {EnquiryItemStatusHistory, EnquiryItemStatusHistoryRelations} from '../models';

export class EnquiryItemStatusHistoryRepository extends DefaultCrudRepository<
  EnquiryItemStatusHistory,
  typeof EnquiryItemStatusHistory.prototype.id,
  EnquiryItemStatusHistoryRelations
> {
  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
  ) {
    super(EnquiryItemStatusHistory, dataSource);
  }
}
