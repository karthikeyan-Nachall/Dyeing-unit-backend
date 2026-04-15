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
import {DyeingEntry} from '../models';
import {DyeingEntryRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class DyeingEntriesController {
  constructor(
    @repository(DyeingEntryRepository)
    public dyeingEntryRepository: DyeingEntryRepository,
  ) {}

  mapEntryForFrontend(entry: DyeingEntry) {
    return {
      ...entry,
      date: entry.entryDate,
      dcNo: entry.dcNo,
      labNumber: entry.labNumber,
      loadingTime: entry.loadingTime,
      unloadingTime: entry.unloadingTime,
      totalHours: entry.totalHours,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
      editable: entry.editable || false,
    };
  }

  @get('/api/entries')
  async find(): Promise<any> {
    try {
      const entries = await this.dyeingEntryRepository.find({
        order: ['entryDate DESC', 'createdAt DESC']
      });
      return {
        success: true,
        count: entries.length,
        data: entries.map(this.mapEntryForFrontend),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch entries',
        error: error.message,
      };
    }
  }

  @get('/api/entries/{id}')
  async findById(@param.path.number('id') id: number): Promise<any> {
    try {
      const entry = await this.dyeingEntryRepository.findById(id);
      return {
        success: true,
        data: this.mapEntryForFrontend(entry),
      };
    } catch (error) {
      if (error.code === 'ENTITY_NOT_FOUND') {
        return {
          success: false,
          message: 'Entry not found'
        };
      }
      return {
        success: false,
        message: 'Failed to fetch entry',
        error: error.message
      };
    }
  }

  @post('/api/entries')
  async create(
    @requestBody() entryData: any,
  ): Promise<any> {
    try {
      const {
        date, machine, color, customer, dcNo, labNumber, weight,
        loadingTime, unloadingTime, totalHours, process, remarks
      } = entryData;

      if (!date || !machine || !color || !customer || !dcNo || !weight || 
          !loadingTime || !unloadingTime || !totalHours || !process) {
        return {
          success: false,
          message: 'All required fields must be provided',
          statusCode: 400
        };
      }

      const dateOnly = date.split('T')[0];

      const newEntry = await this.dyeingEntryRepository.create({
        entryDate: dateOnly,
        machine,
        color,
        customer,
        dcNo,
        labNumber,
        weight,
        loadingTime,
        unloadingTime,
        totalHours,
        process,
        remarks,
        editable: false,
      });

      return {
        success: true,
        message: 'Entry created successfully',
        data: this.mapEntryForFrontend(newEntry),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to create entry',
        error: error.message
      };
    }
  }

  @put('/api/entries/{id}')
  async replaceById(
    @param.path.number('id') id: number,
    @requestBody() entryData: any,
  ): Promise<any> {
    try {
      const {
        date, machine, color, customer, dcNo, labNumber, weight,
        loadingTime, unloadingTime, totalHours, process, remarks
      } = entryData;

      const dateOnly = date.split('T')[0];

      await this.dyeingEntryRepository.updateById(id, {
        entryDate: dateOnly,
        machine,
        color,
        customer,
        dcNo,
        labNumber,
        weight,
        loadingTime,
        unloadingTime,
        totalHours,
        process,
        remarks,
        editable: false,
      });
      
      const updatedEntry = await this.dyeingEntryRepository.findById(id);

      return {
        success: true,
        message: 'Entry updated successfully',
        data: this.mapEntryForFrontend(updatedEntry),
      };
    } catch (error) {
      if (error.code === 'ENTITY_NOT_FOUND') {
        return {
          success: false,
          message: 'Entry not found'
        };
      }
      return {
        success: false,
        message: 'Failed to update entry',
        error: error.message
      };
    }
  }

  @del('/api/entries/{id}')
  async deleteById(@param.path.number('id') id: number): Promise<any> {
    try {
      await this.dyeingEntryRepository.deleteById(id);
      return {
        success: true,
        message: 'Entry deleted successfully',
      };
    } catch (error) {
      if (error.code === 'ENTITY_NOT_FOUND') {
        return {
          success: false,
          message: 'Entry not found'
        };
      }
      return {
        success: false,
        message: 'Failed to delete entry',
        error: error.message
      };
    }
  }

  @patch('/api/entries/{id}/toggle-edit')
  async toggleEdit(
    @param.path.number('id') id: number,
    @requestBody() body: any,
  ): Promise<any> {
    try {
      const { editable } = body;
      if (typeof editable !== 'boolean') {
        return {
          success: false,
          message: 'editable must be a boolean value',
          statusCode: 400
        };
      }
      await this.dyeingEntryRepository.updateById(id, { editable });
      const updatedEntry = await this.dyeingEntryRepository.findById(id);
      
      return {
        success: true,
        message: 'Edit permission updated successfully',
        data: this.mapEntryForFrontend(updatedEntry)
      };
    } catch (error) {
      if (error.code === 'ENTITY_NOT_FOUND') {
        return {
          success: false,
          message: 'Entry not found'
        };
      }
      return {
        success: false,
        message: 'Failed to toggle edit permission',
        error: error.message
      };
    }
  }
}
