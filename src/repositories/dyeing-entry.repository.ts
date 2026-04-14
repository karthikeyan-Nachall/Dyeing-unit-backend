import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources';
import {DyeingEntry, DyeingEntryRelations} from '../models';

export class DyeingEntryRepository extends DefaultCrudRepository<
  DyeingEntry,
  typeof DyeingEntry.prototype.id,
  DyeingEntryRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(DyeingEntry, dataSource);
  }
}
