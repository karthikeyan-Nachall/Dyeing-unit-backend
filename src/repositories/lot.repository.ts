import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, repository, BelongsToAccessor} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {Lot, LotRelations, Enquiry, EnquiryItem, CustomerMaster, Order, MlrMaster, UserManagement} from '../models';
import {EnquiryRepository} from './enquiry.repository';
import {EnquiryItemRepository} from './enquiry-item.repository';
import {CustomerMasterRepository} from './customer-master.repository';
import {OrderRepository} from './order.repository';
import {MlrMasterRepository} from './mlr-master.repository';
import {UserManagementRepository} from './user-management.repository';

export class LotRepository extends DefaultCrudRepository<
  Lot,
  typeof Lot.prototype.id,
  LotRelations
> {

  public readonly enquiry: BelongsToAccessor<Enquiry, typeof Lot.prototype.id>;
  public readonly enquiryItem: BelongsToAccessor<EnquiryItem, typeof Lot.prototype.id>;
  public readonly customer: BelongsToAccessor<CustomerMaster, typeof Lot.prototype.id>;
  public readonly quotation: BelongsToAccessor<Order, typeof Lot.prototype.id>;
  public readonly mlr: BelongsToAccessor<MlrMaster, typeof Lot.prototype.id>;
  public readonly assignee: BelongsToAccessor<UserManagement, typeof Lot.prototype.id>;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('EnquiryRepository') protected enquiryRepositoryGetter: Getter<EnquiryRepository>,
    @repository.getter('EnquiryItemRepository') protected enquiryItemRepositoryGetter: Getter<EnquiryItemRepository>,
    @repository.getter('CustomerMasterRepository') protected customerMasterRepositoryGetter: Getter<CustomerMasterRepository>,
    @repository.getter('OrderRepository') protected orderRepositoryGetter: Getter<OrderRepository>,
    @repository.getter('MlrMasterRepository') protected mlrMasterRepositoryGetter: Getter<MlrMasterRepository>,
    @repository.getter('UserManagementRepository') protected userManagementRepositoryGetter: Getter<UserManagementRepository>,
  ) {
    super(Lot, dataSource);
    this.assignee = this.createBelongsToAccessorFor('assignee', userManagementRepositoryGetter);
    this.registerInclusionResolver('assignee', this.assignee.inclusionResolver);
    this.mlr = this.createBelongsToAccessorFor('mlr', mlrMasterRepositoryGetter);
    this.registerInclusionResolver('mlr', this.mlr.inclusionResolver);
    this.quotation = this.createBelongsToAccessorFor('quotation', orderRepositoryGetter);
    this.registerInclusionResolver('quotation', this.quotation.inclusionResolver);
    this.customer = this.createBelongsToAccessorFor('customer', customerMasterRepositoryGetter);
    this.registerInclusionResolver('customer', this.customer.inclusionResolver);
    this.enquiryItem = this.createBelongsToAccessorFor('enquiryItem', enquiryItemRepositoryGetter);
    this.registerInclusionResolver('enquiryItem', this.enquiryItem.inclusionResolver);
    this.enquiry = this.createBelongsToAccessorFor('enquiry', enquiryRepositoryGetter);
    this.registerInclusionResolver('enquiry', this.enquiry.inclusionResolver);
  }
}
