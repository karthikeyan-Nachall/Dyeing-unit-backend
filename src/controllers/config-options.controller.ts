import {repository} from '@loopback/repository';
import {
  post,
  param,
  get,
  patch,
  put,
  del,
  requestBody,
} from '@loopback/rest';
import {ConfigOptionRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';
import {inject} from '@loopback/core';
import {SfDataSource} from '../datasources';

@authenticate('jwt')
export class ConfigOptionsController {
  constructor(
    @repository(ConfigOptionRepository)
    public configOptionRepository: ConfigOptionRepository,
    @inject('datasources.sf')
    public dataSource: SfDataSource,
  ) {}

  @get('/api/config')
  async findAllGrouped(): Promise<any> {
    try {
      const configOptions = await this.configOptionRepository.find({
        where: { isActive: true },
        order: ['configType ASC', 'displayOrder ASC', 'optionValue ASC']
      });

      const grouped = configOptions.reduce((acc: any, row) => {
        if (!acc[row.configType]) {
          acc[row.configType] = [];
        }
        acc[row.configType].push(row);
        return acc;
      }, {});

      return {
        success: true,
        data: grouped,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch config options',
        error: error.message,
      };
    }
  }

  @get('/api/config/{type}')
  async findByType(@param.path.string('type') type: string): Promise<any> {
    try {
      const configOptions = await this.configOptionRepository.find({
        where: { configType: type, isActive: true },
        order: ['displayOrder ASC', 'optionValue ASC']
      });

      return {
        success: true,
        data: configOptions,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch config options',
        error: error.message,
      };
    }
  }

  @post('/api/config')
  async create(
    @requestBody() configData: any,
  ): Promise<any> {
    try {
      const { configType, optionValue } = configData;

      if (!configType || !optionValue) {
        return {
          success: false,
          message: 'configType and optionValue are required',
          statusCode: 400
        };
      }

      // Check for duplicates
      const existing = await this.configOptionRepository.findOne({
        where: { configType, optionValue }
      });

      if (existing) {
        return {
          success: false,
          message: 'This option already exists',
          statusCode: 409
        };
      }

      // Get max display_order for this type using raw query
      const result = await this.dataSource.execute(
        'SELECT COALESCE(MAX(display_order), 0) as max_order FROM config_options WHERE config_type = $1',
        [configType]
      );
      const nextOrder = (result[0]?.max_order ?? 0) + 1;

      const newConfig = await this.configOptionRepository.create({
        configType,
        optionValue,
        displayOrder: nextOrder,
        isActive: true,
      });

      return {
        success: true,
        message: 'Config option created successfully',
        data: newConfig,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to create config option',
        error: error.message
      };
    }
  }

  @put('/api/config/{id}')
  async update(
    @param.path.number('id') id: number,
    @requestBody() configData: any,
  ): Promise<any> {
    try {
      const { optionValue, displayOrder } = configData;
      
      const updateData: any = {};
      if (optionValue !== undefined) updateData.optionValue = optionValue;
      if (displayOrder !== undefined) updateData.displayOrder = displayOrder;

      await this.configOptionRepository.updateById(id, updateData);
      const updatedConfig = await this.configOptionRepository.findById(id);

      return {
        success: true,
        message: 'Config option updated successfully',
        data: updatedConfig,
      };
    } catch (error) {
      if (error.code === 'ENTITY_NOT_FOUND') {
        return {
          success: false,
          message: 'Config option not found',
          statusCode: 404
        };
      }
      return {
        success: false,
        message: 'Failed to update config option',
        error: error.message
      };
    }
  }

  @del('/api/config/{id}')
  async softDelete(@param.path.number('id') id: number): Promise<any> {
    try {
      // Soft delete by setting isActive to false
      await this.configOptionRepository.updateById(id, { isActive: false });

      return {
        success: true,
        message: 'Config option deleted successfully'
      };
    } catch (error) {
      if (error.code === 'ENTITY_NOT_FOUND') {
        return {
          success: false,
          message: 'Config option not found',
          statusCode: 404
        };
      }
      return {
        success: false,
        message: 'Failed to delete config option',
        error: error.message
      };
    }
  }
}
