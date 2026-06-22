import {
  Count,
  CountSchema,
  Filter,
  repository,
  Where,
} from '@loopback/repository';
import {
  post,
  param,
  get,
  put,
  getModelSchemaRef,
  patch,
  del,
  requestBody,
  response,
  HttpErrors,
} from '@loopback/rest';
import {Enquiry, EnquiryItem, EnquiryItemSavedMlr} from '../models';
import {
  EnquiryRepository,
  CustomerMasterRepository,
  RoleRepository,
  RolePermissionRepository,
  EnquiryItemRepository,
  EnquiryItemStatusHistoryRepository,
  EnquiryItemSavedMlrRepository,
  LotRepository,
  OrderRepository,
} from '../repositories';
import {authenticate} from '@loopback/authentication';
import {inject} from '@loopback/core';
import {SecurityBindings, UserProfile} from '@loopback/security';
import {SfDataSource} from '../datasources';
import {LabCardLockService} from '../services/lab-card-lock.service';
import {LotInwardService} from '../services/lot-inward.service';


export class EnquiryController {
  constructor(
    @repository(EnquiryRepository)
    public enquiryRepository: EnquiryRepository,
    @repository(CustomerMasterRepository)
    public customerMasterRepository: CustomerMasterRepository,
    @repository(RoleRepository)
    public roleRepository: RoleRepository,
    @repository(RolePermissionRepository)
    public rolePermissionRepository: RolePermissionRepository,
    @repository(EnquiryItemRepository)
    public enquiryItemRepository: EnquiryItemRepository,
    @repository(EnquiryItemStatusHistoryRepository)
    public enquiryItemStatusHistoryRepository: EnquiryItemStatusHistoryRepository,
    @repository(EnquiryItemSavedMlrRepository)
    public enquiryItemSavedMlrRepository: EnquiryItemSavedMlrRepository,
    @inject('services.LabCardLockService')
    private labCardLockService: LabCardLockService,
    @inject('services.LotInwardService')
    private lotInwardService: LotInwardService,
    @inject('datasources.sf')
    private readonly dataSource: SfDataSource,
  ) {}

  /** Keep enquiry header status aligned with furthest line status (legacy dashboards). */
  private async syncEnquiryHeaderStatusFromItems(enquiryId: number): Promise<void> {
    const rows = await this.enquiryItemRepository.find({
      where: {enquiryId} as object,
      fields: {status: true},
    });
    if (rows.length === 0) {
      return;
    }
    
    const itemStatuses = rows.map(r => Number((r as EnquiryItem).status ?? 1));
    let finalStatus: number;

    if (itemStatuses.every(s => s === 13)) {
      // Everything is cancelled
      finalStatus = 13;
    } else if (itemStatuses.every(s => s === 12 || s === 13)) {
      // Everything is finished (delivered or cancelled)
      finalStatus = 12;
    } else {
      // Active production or earlier stages. Take max of non-final statuses.
      const activeStatuses = itemStatuses.filter(s => s < 12);
      finalStatus = activeStatuses.length > 0 ? Math.max(...activeStatuses) : 12;
    }

    await this.enquiryRepository.updateById(enquiryId, {
      status: finalStatus,
      updatedAt: new Date().toISOString(),
    });
  }

  @post('/api/enquiries')
  @response(200, {
    description: 'Enquiry model instance',
    content: {'application/json': {schema: getModelSchemaRef(Enquiry)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: {type: 'object', additionalProperties: true},
        },
      },
    })
    enquiry: any,
    @inject(SecurityBindings.USER, {optional: true}) currentUser?: UserProfile,
  ): Promise<Enquiry> {
    
    // 1. Determine if it's self-service
    const isSelfService = enquiry.selfService ?? false;
    
    // 2. Customer Auto-Check/Creation (match by ID, company name, or email; else create)
    const customerId = await this.resolveCustomerForEnquiry(enquiry);

    // 3. Extract items and clean data
    const items = enquiry.items || [];
    const navigationalProperties = ['items', 'customerMaster', 'fabric', 'lightSource', 'assignee'];
    navigationalProperties.forEach(prop => delete enquiry[prop]);

    const createdEnquiry = await this.enquiryRepository.create({
      ...enquiry,
      customerMasterId: customerId,
      selfService: isSelfService,
      createdBy: enquiry.createdBy || currentUser?.username || currentUser?.name || (isSelfService ? 'Customer' : 'Staff'),
      status: 1, // Default to Pending
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 4. Create Items (line_no + per-line status)
    if (items.length > 0) {
      const headerAssigned = enquiry.assignedTo ?? createdEnquiry.assignedTo;
      let idx = 0;
      for (const item of items) {
        idx += 1;
        const itemData: Record<string, unknown> = {...item};
        ['id', 'enquiryId', 'fabric', 'color', 'processRoutes', 'assignee'].forEach(
          prop => delete itemData[prop],
        );
        const lineNo =
          itemData.lineNo != null ? Number(itemData.lineNo) : idx;
        const lineStatus =
          itemData.status != null ? Number(itemData.status) : 1;
        const assignedTo =
          itemData.assignedTo != null
            ? Number(itemData.assignedTo)
            : headerAssigned != null
              ? Number(headerAssigned)
              : undefined;
        await this.enquiryRepository.items(createdEnquiry.id).create({
          ...itemData,
          lineNo,
          status: lineStatus,
          assignedTo,
          updatedAt: new Date().toISOString(),
        } as EnquiryItem);
      }
      await this.syncEnquiryHeaderStatusFromItems(createdEnquiry.id as number);
    }

    return createdEnquiry;

  }

  @authenticate('jwt')
  @get('/api/enquiries/count')
  @response(200, {
    description: 'Enquiry model count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(
    @param.where(Enquiry) where?: Where<Enquiry>,
  ): Promise<Count> {
    return this.enquiryRepository.count(where);
  }

  @authenticate('jwt')
  @get('/api/enquiries')
  @response(200, {
    description: 'Array of Enquiry model instances',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Enquiry, {includeRelations: true}),
        },
      },
    },
  })
  async find(
    @param.filter(Enquiry) filter?: Filter<Enquiry>,
  ): Promise<Enquiry[]> {
    return this.enquiryRepository.find(filter);
  }

  @authenticate('jwt')
  @get('/api/enquiries/{id}')
  @response(200, {
    description: 'Enquiry model instance',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Enquiry, {includeRelations: true}),
      },
    },
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(Enquiry, {exclude: 'where'}) filter?: Filter<Enquiry>,
  ): Promise<Enquiry> {
    return this.enquiryRepository.findById(id, filter);
  }

  @authenticate('jwt')
  @get('/api/enquiries/item-status-counts')
  @response(200, {
    description: 'Count of enquiry lines grouped by workflow status',
  })
  async itemStatusCounts(): Promise<{counts: Record<string, number>}> {
    const rows = (await this.dataSource.execute(
      `SELECT status, COUNT(*)::int AS c FROM enquiry_item GROUP BY status`,
    )) as Array<{status: number; c: number}>;
    const counts: Record<string, number> = {};
    for (const r of rows) {
      counts[String(r.status)] = r.c;
    }
    return {counts};
  }

  @authenticate('jwt')
  @patch('/api/enquiries/{id}')
  @response(204, {
    description: 'Enquiry PATCH success',
  })
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: {type: 'object', additionalProperties: true},
        },
      },
    })
    enquiry: any,
    @inject(SecurityBindings.USER) currentUser: UserProfile,
  ): Promise<void> {
    
    // 1. Extract items to handle separately
    const items = enquiry.items;
    
    // 2. Remove all navigational/relational properties from the main enquiry object
    const navigationalProperties = ['items', 'customerMaster', 'fabric', 'lightSource', 'assignee'];
    navigationalProperties.forEach(prop => delete enquiry[prop]);

    // 3. Update main enquiry record
    await this.enquiryRepository.updateById(id, {
      ...enquiry,
      updatedAt: new Date().toISOString(),
      updatedBy: currentUser.username || currentUser.name || enquiry.updatedBy,
    });

    // 4. Update items (Sync pattern: delete all and recreate)
    if (items !== undefined) {
      const headerAssigned = enquiry.assignedTo;
      
      // 1. Get existing items to identify what to update vs create vs delete
      const existingItems = await this.enquiryRepository.items(id).find();
      const existingIds = existingItems.map(i => i.id).filter(Boolean) as number[];
      const incomingIds = items.map((i: any) => i.id).filter((id: any) => id != null && id !== 0 && id !== '0');

      // 2. Delete items that are no longer in the list (but are in DB)
      const toDelete = existingIds.filter(eid => !incomingIds.includes(eid));
      for (const delId of toDelete) {
        try {
          await this.enquiryItemRepository.deleteById(delId);
        } catch (err) {
          console.error(`[Enquiry] Failed to delete item ${delId}. Might have dependent lots.`, err);
          // We let it continue so other items can be updated
        }
      }

      // 3. Update existing or Create new
      if (items.length > 0) {
        let idx = 0;
        for (const item of items) {
          idx += 1;
          const itemData: Record<string, unknown> = {...item};
          const itemId = itemData.id ? Number(itemData.id) : null;
          
          ['id', 'enquiryId', 'fabric', 'color', 'processRoutes', 'assignee'].forEach(
            prop => delete itemData[prop],
          );
          
          const lineNo = itemData.lineNo != null ? Number(itemData.lineNo) : idx;
          const lineStatus = itemData.status != null ? Number(itemData.status) : 1;
          const assignedTo = itemData.assignedTo != null
              ? Number(itemData.assignedTo)
              : headerAssigned != null
                ? Number(headerAssigned)
                : undefined;

          const finalItem = {
            ...itemData,
            lineNo,
            status: lineStatus,
            assignedTo,
            updatedAt: new Date().toISOString(),
          } as EnquiryItem;

          if (itemId && existingIds.includes(itemId)) {
            await this.enquiryItemRepository.updateById(itemId, finalItem);
          } else {
            await this.enquiryRepository.items(id).create(finalItem);
          }
        }
      }
      await this.syncEnquiryHeaderStatusFromItems(id);
    }

  }

  /**
   * Per-line workflow status (ENQUIRY_STATUS codes). Single source of truth for queue.
   */
  @authenticate('jwt')
  @patch('/api/enquiries/{enquiryId}/items/{itemId}/status')
  @response(204, {description: 'Item workflow status updated'})
  async patchItemStatus(
    @param.path.number('enquiryId') enquiryId: number,
    @param.path.number('itemId') itemId: number,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['status'],
            properties: {status: {type: 'number'}},
          },
        },
      },
    })
    body: {status: number},
    @inject(SecurityBindings.USER) currentUser: UserProfile,
  ): Promise<void> {
    const next = Number(body.status);
    if (Number.isNaN(next) || next < 0 || next > 13) {
      throw new HttpErrors.BadRequest('status must be between 0 and 13');
    }
    const existing = await this.enquiryItemRepository.findOne({
      where: {id: itemId, enquiryId} as object,
    });
    if (!existing) {
      throw new HttpErrors.NotFound('Enquiry line not found');
    }
    await this.enquiryItemRepository.updateById(itemId, {
      status: next,
      updatedAt: new Date().toISOString(),
    });
    await this.enquiryRepository.updateById(enquiryId, {
      updatedAt: new Date().toISOString(),
    });
    await this.syncEnquiryHeaderStatusFromItems(enquiryId);
    await this.enquiryItemStatusHistoryRepository.create({
      enquiryId,
      enquiryItemId: itemId,
      previousStatus: String(existing.status ?? ''),
      newStatus: String(next),
      changedBy: currentUser.username || currentUser.name || 'Staff',
      changedAt: new Date().toISOString(),
      remarks: 'item_workflow_status',
    });
  }

  /**
   * Update lot workflow on one enquiry line (does not replace all items).
   * Keeps enquiry_item.updated_at in sync via DB trigger.
   */
  @authenticate('jwt')
  @patch('/api/enquiries/{enquiryId}/items/{itemId}/lot-status')
  @response(204, {description: 'Lot status updated'})
  async patchItemLotStatus(
    @param.path.number('enquiryId') enquiryId: number,
    @param.path.number('itemId') itemId: number,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['lotStatus'],
            properties: {
              lotStatus: {type: 'string'},
              inwardDcNumber: {type: 'string'},
              inwardWeight: {type: 'number'},
            },
          },
        },
      },
    })
    body: {lotStatus: string; inwardDcNumber?: string; inwardWeight?: number},
    @inject(SecurityBindings.USER) currentUser: UserProfile,
  ): Promise<void> {
    const lotStatus = String(body.lotStatus ?? '').trim();
    if (!lotStatus) {
      throw new HttpErrors.BadRequest('lotStatus is required');
    }
    const existing = await this.enquiryItemRepository.findOne({
      where: {id: itemId, enquiryId} as object,
    });
    if (!existing) {
      throw new HttpErrors.NotFound('Enquiry line not found');
    }

    await this.lotInwardService.applyLotStatusChange(
      enquiryId,
      itemId,
      lotStatus,
      {
        inwardDcNumber: body.inwardDcNumber,
        inwardWeight: body.inwardWeight,
      },
    );

    await this.enquiryItemStatusHistoryRepository.create({
      enquiryId,
      enquiryItemId: itemId,
      previousStatus: existing.lotStatus ?? '',
      newStatus: lotStatus,
      changedBy: currentUser.username || currentUser.name || 'Staff',
      changedAt: new Date().toISOString(),
      remarks: 'lot_status',
    });
  }

  @authenticate('jwt')
  @get('/api/enquiries/{enquiryId}/items/{itemId}/saved-mlr', {
    responses: {
      '200': {
        description: 'Saved MLR snapshot for this enquiry line',
        content: {'application/json': {schema: getModelSchemaRef(EnquiryItemSavedMlr)}},
      },
      '404': {description: 'No saved MLR for this line'},
    },
  })
  async getSavedMlr(
    @param.path.number('enquiryId') enquiryId: number,
    @param.path.number('itemId') itemId: number,
  ): Promise<EnquiryItemSavedMlr> {
    const row = await this.enquiryItemSavedMlrRepository.findOne({
      where: {enquiryId, enquiryItemId: itemId} as object,
    });
    if (!row) {
      throw new HttpErrors.NotFound('No saved MLR for this enquiry line');
    }
    return row;
  }

  @authenticate('jwt')
  @put('/api/enquiries/{enquiryId}/items/{itemId}/saved-mlr', {
    responses: {
      '200': {
        description: 'Upsert saved MLR snapshot',
        content: {'application/json': {schema: getModelSchemaRef(EnquiryItemSavedMlr)}},
      },
    },
  })
  async putSavedMlr(
    @param.path.number('enquiryId') enquiryId: number,
    @param.path.number('itemId') itemId: number,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['customerId', 'mlrId', 'recipe'],
            properties: {
              customerId: {type: 'number'},
              mlrId: {type: 'number'},
              recipe: {type: 'array'},
              costBreakdown: {type: 'array'},
              totalCost: {type: 'number'},
              processRouteIds: {type: 'array', items: {type: 'number'}},
              finishRouteIds: {type: 'array', items: {type: 'number'}},
            },
          },
        },
      },
    })
    body: {
      customerId: number;
      mlrId: number;
      recipe: object[];
      costBreakdown?: object[];
      totalCost?: number;
      processRouteIds?: number[];
      finishRouteIds?: number[];
    },
  ): Promise<EnquiryItemSavedMlr> {
    const item = await this.enquiryItemRepository.findOne({
      where: {id: itemId, enquiryId} as object,
    });
    if (!item) {
      throw new HttpErrors.NotFound('Enquiry line not found');
    }
    await this.labCardLockService.assertLineNotLocked(
      itemId,
      'Selected Lab Card exists. Rate Calculation is locked.',
    );

    const procIds = Array.isArray(body.processRouteIds)
      ? body.processRouteIds.map(x => Number(x)).filter(x => !Number.isNaN(x))
      : [];
    const finIds = Array.isArray(body.finishRouteIds)
      ? body.finishRouteIds.map(x => Number(x)).filter(x => !Number.isNaN(x))
      : [];

    const now = new Date().toISOString();
    const patchData: Partial<EnquiryItemSavedMlr> = {
      enquiryId,
      enquiryItemId: itemId,
      customerId: Number(body.customerId),
      mlrId: Number(body.mlrId),
      recipe: body.recipe ?? [],
      costBreakdown: body.costBreakdown ?? [],
      totalCost: body.totalCost != null ? Number(body.totalCost) : undefined,
      processRouteIds: procIds,
      finishRouteIds: finIds,
      updatedAt: now,
    };

    const existing = await this.enquiryItemSavedMlrRepository.findOne({
      where: {enquiryItemId: itemId} as object,
    });

    if (existing?.id != null) {
      await this.enquiryItemSavedMlrRepository.updateById(existing.id, patchData);
      return this.enquiryItemSavedMlrRepository.findById(existing.id);
    }

    const created = await this.enquiryItemSavedMlrRepository.create(
      new EnquiryItemSavedMlr({
        ...patchData,
        createdAt: now,
      } as EnquiryItemSavedMlr),
    );
    return created;
  }

  @authenticate('jwt')
  @del('/api/enquiries/{id}')
  @response(204, {
    description: 'Enquiry DELETE success',
  })
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    await this.enquiryRepository.deleteById(id);
  }

  /**
   * Link enquiry to an existing customer master record or create a new one.
   * customer_master.customer_name stores the company name.
   */
  private async resolveCustomerForEnquiry(enquiry: {
    customerMasterId?: number;
    companyName?: string;
    customerName?: string;
    email?: string;
    phone?: string;
    companyAddress?: string;
  }): Promise<number | undefined> {
    if (enquiry.customerMasterId) {
      return Number(enquiry.customerMasterId);
    }

    const companyName = (enquiry.companyName || '').trim();
    const contactPerson = (enquiry.customerName || '').trim();
    const email = (enquiry.email || '').trim();

    if (companyName) {
      const byCompany = await this.customerMasterRepository.findOne({
        where: {customerName: {ilike: companyName}},
      });
      if (byCompany?.customerId) {
        return byCompany.customerId;
      }
    }

    if (email) {
      const byEmail = await this.customerMasterRepository.findOne({
        where: {email},
      });
      if (byEmail?.customerId) {
        return byEmail.customerId;
      }
    }

    const masterName = companyName || contactPerson;
    if (!masterName) {
      throw new HttpErrors.BadRequest('Company name is required.');
    }
    if (!email) {
      throw new HttpErrors.BadRequest('Email is required when creating a new customer.');
    }

    try {
      const newCustomer = await this.customerMasterRepository.create({
        customerName: masterName,
        contactPerson: contactPerson || undefined,
        email,
        phone: enquiry.phone?.trim() || undefined,
        address: enquiry.companyAddress?.trim() || undefined,
        isActive: true,
      });
      return newCustomer.customerId;
    } catch (err) {
      console.error('[Enquiry] Failed to create customer:', err);
      throw new HttpErrors.InternalServerError(
        'Failed to create customer record. Please check if the email is already in use.',
      );
    }
  }
}
