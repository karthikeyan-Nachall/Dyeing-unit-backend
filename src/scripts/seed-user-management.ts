import {SfDataSource} from '../datasources';
import {PermissionRepository} from '../repositories';

async function seed() {
  const ds = new SfDataSource();
  const repo = new PermissionRepository(ds);
  
  const perms = ['read', 'create', 'update', 'delete'];
  console.log('Seeding UserManagement permissions...');
  
  for (const p of perms) {
    const existing = await repo.findOne({
      where: {moduleName: 'UserManagement', permissionType: p}
    });
    
    if (!existing) {
      await repo.create({
        moduleName: 'UserManagement',
        permissionType: p,
        description: `${p.charAt(0).toUpperCase() + p.slice(1)} access for User Management`
      });
      console.log(`Created ${p} permission`);
    } else {
      console.log(`${p} permission already exists`);
    }
  }
  
  console.log('Done.');
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
