import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  repository,
  BelongsToAccessor,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {Order, OrderRelations, CustomerMaster, MlrMaster, EnquiryItem} from '../models';
import {CustomerMasterRepository} from './customer-master.repository';
import {MlrMasterRepository} from './mlr-master.repository';
import {EnquiryItemRepository} from './enquiry-item.repository';

export class OrderRepository extends DefaultCrudRepository<
  Order,
  typeof Order.prototype.id,
  OrderRelations
> {
  public readonly customer: BelongsToAccessor<
    CustomerMaster,
    typeof Order.prototype.id
  >;

  public readonly mlrMaster: BelongsToAccessor<
    MlrMaster,
    typeof Order.prototype.id
  >;

  public readonly enquiryItem: BelongsToAccessor<
    EnquiryItem,
    typeof Order.prototype.id
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('CustomerMasterRepository')
    protected customerMasterRepositoryGetter: Getter<CustomerMasterRepository>,
    @repository.getter('MlrMasterRepository')
    protected mlrMasterRepositoryGetter: Getter<MlrMasterRepository>,
    @repository.getter('EnquiryItemRepository')
    protected enquiryItemRepositoryGetter: Getter<EnquiryItemRepository>,
  ) {
    super(Order, dataSource);

    this.customer = this.createBelongsToAccessorFor(
      'customer',
      customerMasterRepositoryGetter,
    );
    this.registerInclusionResolver('customer', this.customer.inclusionResolver);

    this.mlrMaster = this.createBelongsToAccessorFor(
      'mlrMaster',
      mlrMasterRepositoryGetter,
    );
    this.registerInclusionResolver('mlrMaster', this.mlrMaster.inclusionResolver);

    this.enquiryItem = this.createBelongsToAccessorFor(
      'enquiryItem',
      enquiryItemRepositoryGetter,
    );
    this.registerInclusionResolver('enquiryItem', this.enquiryItem.inclusionResolver);
  }
}
