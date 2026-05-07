import {inject, Getter} from '@loopback/core';
import {DefaultCrudRepository, repository, HasManyRepositoryFactory} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {Role, RoleRelations, RolePermission} from '../models';
import {RolePermissionRepository} from './role-permission.repository';

export class RoleRepository extends DefaultCrudRepository<
  Role,
  typeof Role.prototype.id,
  RoleRelations
> {
  public readonly rolePermissions: HasManyRepositoryFactory<
    RolePermission,
    typeof Role.prototype.id
  >;

  constructor(
    @inject('datasources.sf') dataSource: SfDataSource,
    @repository.getter('RolePermissionRepository')
    protected rolePermissionRepositoryGetter: Getter<RolePermissionRepository>,
  ) {
    super(Role, dataSource);
    this.rolePermissions = this.createHasManyRepositoryFactoryFor(
      'rolePermissions',
      rolePermissionRepositoryGetter,
    );
    this.registerInclusionResolver(
      'rolePermissions',
      this.rolePermissions.inclusionResolver,
    );
  }
}
