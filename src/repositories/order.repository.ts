import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  repository,
  BelongsToAccessor,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {Order, OrderRelations, CustomerMaster, MlrMaster} from '../models';
import {CustomerMasterRepository} from './customer-master.repository';
import {MlrMasterRepository} from './mlr-master.repository';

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

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('CustomerMasterRepository')
    protected customerMasterRepositoryGetter: Getter<CustomerMasterRepository>,
    @repository.getter('MlrMasterRepository')
    protected mlrMasterRepositoryGetter: Getter<MlrMasterRepository>,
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
  }
}
