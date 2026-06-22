import {Count, CountSchema, Filter, FilterExcludingWhere, repository, Where} from '@loopback/repository';
import {post, param, get, getModelSchemaRef, patch, put, del, requestBody, response, HttpErrors} from '@loopback/rest';
import {ProcessStageMaster} from '../models';
import {ProcessStageMasterRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';

@authenticate('jwt')
export class ProcessStageMasterController {
  constructor(
    @repository(ProcessStageMasterRepository)
    public processStageRepository: ProcessStageMasterRepository,
  ) {}

  @post('/api/process-stage-masters')
  @response(200, {description: 'ProcessStageMaster instance', content: {'application/json': {schema: getModelSchemaRef(ProcessStageMaster)}}})
  async create(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ProcessStageMaster, {title: 'NewStage', exclude: ['stageId']})}}})
    stage: Omit<ProcessStageMaster, 'stageId'>,
  ): Promise<ProcessStageMaster> {
    if (!stage.stageName?.trim()) {
      throw new HttpErrors.BadRequest('stageName is required');
    }
    if (stage.stageOrder == null) {
      const latest = await this.processStageRepository.findOne({
        order: ['stageOrder DESC'],
      });
      stage.stageOrder = (latest?.stageOrder ?? 0) + 1;
    }
    return this.processStageRepository.create(stage);
  }

  @get('/api/process-stage-masters/count')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async count(@param.where(ProcessStageMaster) where?: Where<ProcessStageMaster>): Promise<Count> {
    return this.processStageRepository.count(where);
  }

  @get('/api/process-stage-masters')
  @response(200, {description: 'Array', content: {'application/json': {schema: {type: 'array', items: getModelSchemaRef(ProcessStageMaster, {includeRelations: true})}}}})
  async find(@param.filter(ProcessStageMaster) filter?: Filter<ProcessStageMaster>): Promise<ProcessStageMaster[]> {
    return this.processStageRepository.find(filter);
  }

  @patch('/api/process-stage-masters')
  @response(200, {description: 'Count', content: {'application/json': {schema: CountSchema}}})
  async updateAll(
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ProcessStageMaster, {partial: true})}}})
    stage: ProcessStageMaster,
    @param.where(ProcessStageMaster) where?: Where<ProcessStageMaster>,
  ): Promise<Count> {
    return this.processStageRepository.updateAll(stage, where);
  }

  @get('/api/process-stage-masters/{id}')
  @response(200, {description: 'ProcessStageMaster', content: {'application/json': {schema: getModelSchemaRef(ProcessStageMaster, {includeRelations: true})}}})
  async findById(
    @param.path.number('id') id: number,
    @param.filter(ProcessStageMaster, {exclude: 'where'}) filter?: FilterExcludingWhere<ProcessStageMaster>,
  ): Promise<ProcessStageMaster> {
    return this.processStageRepository.findById(id, filter);
  }

  @patch('/api/process-stage-masters/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({content: {'application/json': {schema: getModelSchemaRef(ProcessStageMaster, {partial: true})}}})
    stage: ProcessStageMaster,
  ): Promise<void> {
    await this.processStageRepository.updateById(id, stage);
  }

  @put('/api/process-stage-masters/{id}')
  @response(204, {description: 'Success'})
  async replaceById(@param.path.number('id') id: number, @requestBody() stage: ProcessStageMaster): Promise<void> {
    await this.processStageRepository.replaceById(id, stage);
  }

  @del('/api/process-stage-masters/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.processStageRepository.deleteById(id);
  }
}
