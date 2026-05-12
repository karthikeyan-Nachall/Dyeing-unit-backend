import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {EnquiryItemSavedMlr} from '../models';

export class EnquiryItemSavedMlrRepository extends DefaultCrudRepository<
  EnquiryItemSavedMlr,
  typeof EnquiryItemSavedMlr.prototype.id,
  Record<string, never>
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(EnquiryItemSavedMlr, dataSource);
  }
}
