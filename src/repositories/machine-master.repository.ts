import {inject, Getter} from '@loopback/core';
import {
  DefaultCrudRepository,
  repository,
  BelongsToAccessor,
} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {MachineMaster, MachineMasterRelations, UserManagement} from '../models';
import {UserManagementRepository} from './user-management.repository';

export class MachineMasterRepository extends DefaultCrudRepository<
  MachineMaster,
  typeof MachineMaster.prototype.machineMasterId,
  MachineMasterRelations
> {
  public readonly handler: BelongsToAccessor<
    UserManagement,
    typeof MachineMaster.prototype.machineMasterId
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('UserManagementRepository')
    protected userManagementRepositoryGetter: Getter<UserManagementRepository>,
  ) {
    super(MachineMaster, dataSource);

    this.handler = this.createBelongsToAccessorFor(
      'handler',
      userManagementRepositoryGetter,
    );
    this.registerInclusionResolver('handler', this.handler.inclusionResolver);
  }
}
