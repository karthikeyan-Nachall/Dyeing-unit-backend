import {
  Count,
  CountSchema,
  DataObject,
  Filter,
  FilterExcludingWhere,
  repository,
  Where,
} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response, HttpErrors} from '@loopback/rest';
import {ChemicalUsage} from '../models';
import {ChemicalUsageRepository} from '../repositories';
import {ProcessStageMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class ChemicalUsageController {
  constructor(
    @repository(ChemicalUsageRepository)
    public chemicalUsageRepository: ChemicalUsageRepository,
    @repository(ProcessStageMasterRepository)
    public processStageMasterRepository: ProcessStageMasterRepository,
  ) {}

  @post('/api/chemical-usages')
  @response(200, {description: 'ChemicalUsage instance', content: {'application/json': {schema: getModelSchemaRef(ChemicalUsage)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ChemicalUsage, {title: 'NewUsage', exclude: ['usageId']})}}})
    usage: Omit<ChemicalUsage, 'usageId'>,
  ): Promise<ChemicalUsage> {
    console.log("Request Body:", usage);

    // Validate that stageId references an existing ProcessStageMaster
    const stageExists = await this.processStageMasterRepository.exists(usage.stageId);
    if (!stageExists) {
      throw new HttpErrors.UnprocessableEntity(
        `ProcessStageMaster with stageId ${usage.stageId} does not exist. ` +
        `Please select an existing process stage.`,
      );
    }

    // Strip any accidentally nested relationship objects — only store the foreign keys
    const {processStage, labMaster, ...cleanUsage} = usage as any;

    if (
      cleanUsage.remarks !== undefined &&
      cleanUsage.remarks !== null &&
      String(cleanUsage.remarks).trim() === ''
    ) {
      delete cleanUsage.remarks;
    }

    return this.chemicalUsageRepository.create(cleanUsage);
  }

  @get('/api/chemical-usages/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(ChemicalUsage) where?: Where<ChemicalUsage>): Promise<Count> {
    return this.chemicalUsageRepository.count(where);
  }

  @get('/api/chemical-usages')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(ChemicalUsage, {includeRelations: true})}}}})
  async find(@param.filter(ChemicalUsage) filter?: Filter<ChemicalUsage>): Promise<ChemicalUsage[]> {
    return this.chemicalUsageRepository.find(filter);
  }

  @patch('/api/chemical-usages')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ChemicalUsage, {partial: true})}}})
    usage: ChemicalUsage,
    @param.where(ChemicalUsage) where?: Where<ChemicalUsage>,
  ): Promise<Count> {
    return this.chemicalUsageRepository.updateAll(usage, where);
  }

  @get('/api/chemical-usages/{id}')
  @response(200, {description: 'ChemicalUsage', content: {'application/json': {schema: getModelSchemaRef(ChemicalUsage, {includeRelations: true})}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(ChemicalUsage, {exclude: 'where'}) filter?: FilterExcludingWhere<ChemicalUsage>,
  ): Promise<ChemicalUsage> {
    return this.chemicalUsageRepository.findById(id, filter);
  }

  @patch('/api/chemical-usages/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ChemicalUsage, {partial: true})}}})
    usage: ChemicalUsage,
  ): Promise<void> {
    const patch: DataObject<ChemicalUsage> = Object.assign({}, usage);
    const remarks = patch.remarks;
    if (remarks !== undefined && remarks !== null && String(remarks).trim() === '') {
      (patch as {remarks?: string | null}).remarks = null;
    }
    await this.chemicalUsageRepository.updateById(id, patch);
  }

  @put('/api/chemical-usages/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() usage: ChemicalUsage): Promise<void> {
    await this.chemicalUsageRepository.replaceById(id, usage);
  }

  @del('/api/chemical-usages/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.chemicalUsageRepository.deleteById(id);
  }
}
