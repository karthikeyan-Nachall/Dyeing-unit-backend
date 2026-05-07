import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, repository, BelongsToAccessor, HasManyRepositoryFactory} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {Enquiry, EnquiryRelations, CustomerMaster, FabricMaster, LightSourceMaster, UserManagement, EnquiryItem} from '../models';
import {CustomerMasterRepository} from './customer-master.repository';
import {FabricMasterRepository} from './fabric-master.repository';
import {LightSourceMasterRepository} from './light-source-master.repository';
import {UserManagementRepository} from './user-management.repository';
import {EnquiryItemRepository} from './enquiry-item.repository';


export class EnquiryRepository extends DefaultCrudRepository<
  Enquiry,
  typeof Enquiry.prototype.id,
  EnquiryRelations
> {
  public readonly customerMaster: BelongsToAccessor<CustomerMaster, typeof Enquiry.prototype.id>;
  public readonly fabric: BelongsToAccessor<FabricMaster, typeof Enquiry.prototype.id>;
  public readonly lightSource: BelongsToAccessor<LightSourceMaster, typeof Enquiry.prototype.id>;
  public readonly assignee: BelongsToAccessor<UserManagement, typeof Enquiry.prototype.id>;
  public readonly items: HasManyRepositoryFactory<EnquiryItem, typeof Enquiry.prototype.id>;


  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('CustomerMasterRepository') protected customerMasterRepositoryGetter: Getter<CustomerMasterRepository>,
    @repository.getter('FabricMasterRepository') protected fabricMasterRepositoryGetter: Getter<FabricMasterRepository>,
    @repository.getter('LightSourceMasterRepository') protected lightSourceMasterRepositoryGetter: Getter<LightSourceMasterRepository>,
    @repository.getter('UserManagementRepository') protected userManagementRepositoryGetter: Getter<UserManagementRepository>,
    @repository.getter('EnquiryItemRepository') protected enquiryItemRepositoryGetter: Getter<EnquiryItemRepository>,

  ) {
    super(Enquiry, dataSource);
    this.assignee = this.createBelongsToAccessorFor('assignee', userManagementRepositoryGetter);
    this.lightSource = this.createBelongsToAccessorFor('lightSource', lightSourceMasterRepositoryGetter);
    this.fabric = this.createBelongsToAccessorFor('fabric', fabricMasterRepositoryGetter);
    this.customerMaster = this.createBelongsToAccessorFor('customerMaster', customerMasterRepositoryGetter);
    
    this.registerInclusionResolver('customerMaster', this.customerMaster.inclusionResolver);
    this.registerInclusionResolver('fabric', this.fabric.inclusionResolver);
    this.registerInclusionResolver('lightSource', this.lightSource.inclusionResolver);
    this.registerInclusionResolver('assignee', this.assignee.inclusionResolver);
    
    this.items = this.createHasManyRepositoryFactoryFor('items', enquiryItemRepositoryGetter);
    this.registerInclusionResolver('items', this.items.inclusionResolver);
  }
}
