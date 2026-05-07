import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, repository, BelongsToAccessor} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {RolePermission, RolePermissionRelations, Role, Permission} from '../models';
import {RoleRepository} from './role.repository';
import {PermissionRepository} from './permission.repository';

export class RolePermissionRepository extends DefaultCrudRepository<
  RolePermission,
  typeof RolePermission.prototype.id,
  RolePermissionRelations
> {
  public readonly role: BelongsToAccessor<Role, typeof RolePermission.prototype.id>;
  public readonly permission: BelongsToAccessor<Permission, typeof RolePermission.prototype.id>;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('RoleRepository')
    protected roleRepositoryGetter: Getter<RoleRepository>,
    @repository.getter('PermissionRepository')
    protected permissionRepositoryGetter: Getter<PermissionRepository>,
  ) {
    super(RolePermission, dataSource);
    this.role = this.createBelongsToAccessorFor('role', roleRepositoryGetter);
    this.registerInclusionResolver('role', this.role.inclusionResolver);

    this.permission = this.createBelongsToAccessorFor('permission', permissionRepositoryGetter);
    this.registerInclusionResolver('permission', this.permission.inclusionResolver);
  }
}
