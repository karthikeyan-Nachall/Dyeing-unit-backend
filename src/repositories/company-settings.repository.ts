import {inject} from '@loopback/core';
import {DefaultCrudRepository} from '@loopback/repository';
import {SfDataSource} from '../datasources/sf.datasource';
import {CompanySettings, CompanySettingsRelations} from '../models';

export class CompanySettingsRepository extends DefaultCrudRepository<
  CompanySettings,
  typeof CompanySettings.prototype.id,
  CompanySettingsRelations
> {
  constructor(@inject('datasources.sf') dataSource: SfDataSource) {
    super(CompanySettings, dataSource);
  }

  async getSingleton(): Promise<CompanySettings> {
    let row = await this.findById(1).catch(() => undefined);
    if (!row) {
      row = await this.create({id: 1, companyName: 'Ganapathy Process'} as CompanySettings);
    }
    return row;
  }
}
