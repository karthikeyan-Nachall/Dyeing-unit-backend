import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  repository,
  BelongsToAccessor,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {Order, OrderRelations, CustomerMaster, LabMaster} from '../models';
import {CustomerMasterRepository} from './customer-master.repository';
import {LabMasterRepository} from './lab-master.repository';

export class OrderRepository extends DefaultCrudRepository<
  Order,
  typeof Order.prototype.id,
  OrderRelations
> {
  public readonly customer: BelongsToAccessor<
    CustomerMaster,
    typeof Order.prototype.id
  >;

  public readonly labMaster: BelongsToAccessor<
    LabMaster,
    typeof Order.prototype.id
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('CustomerMasterRepository')
    protected customerMasterRepositoryGetter: Getter<CustomerMasterRepository>,
    @repository.getter('LabMasterRepository')
    protected labMasterRepositoryGetter: Getter<LabMasterRepository>,
  ) {
    super(Order, dataSource);

    this.customer = this.createBelongsToAccessorFor(
      'customer',
      customerMasterRepositoryGetter,
    );
    this.registerInclusionResolver('customer', this.customer.inclusionResolver);

    this.labMaster = this.createBelongsToAccessorFor(
      'labMaster',
      labMasterRepositoryGetter,
    );
    this.registerInclusionResolver('labMaster', this.labMaster.inclusionResolver);
  }
}
