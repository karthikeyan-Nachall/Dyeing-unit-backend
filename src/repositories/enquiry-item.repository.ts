import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, repository, BelongsToAccessor} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {EnquiryItem, EnquiryItemRelations, FabricMaster, ColorMaster, UserManagement} from '../models';
import {FabricMasterRepository} from './fabric-master.repository';
import {ColorMasterRepository} from './color-master.repository';
import {UserManagementRepository} from './user-management.repository';

export class EnquiryItemRepository extends DefaultCrudRepository<
  EnquiryItem,
  typeof EnquiryItem.prototype.id,
  EnquiryItemRelations
> {
  public readonly fabric: BelongsToAccessor<FabricMaster, typeof EnquiryItem.prototype.id>;
  public readonly color: BelongsToAccessor<ColorMaster, typeof EnquiryItem.prototype.id>;
  public readonly assignee: BelongsToAccessor<UserManagement, typeof EnquiryItem.prototype.id>;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('FabricMasterRepository') protected fabricMasterRepositoryGetter: Getter<FabricMasterRepository>,
    @repository.getter('ColorMasterRepository') protected colorMasterRepositoryGetter: Getter<ColorMasterRepository>,
    @repository.getter('UserManagementRepository') protected userManagementRepositoryGetter: Getter<UserManagementRepository>,
  ) {
    super(EnquiryItem, dataSource);
    this.color = this.createBelongsToAccessorFor('color', colorMasterRepositoryGetter);
    this.registerInclusionResolver('color', this.color.inclusionResolver);
    this.fabric = this.createBelongsToAccessorFor('fabric', fabricMasterRepositoryGetter);
    this.registerInclusionResolver('fabric', this.fabric.inclusionResolver);
    this.assignee = this.createBelongsToAccessorFor('assignee', userManagementRepositoryGetter);
    this.registerInclusionResolver('assignee', this.assignee.inclusionResolver);
  }
}
