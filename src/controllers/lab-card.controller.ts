import fs from 'fs';
import path from 'path';
import {
  Count,
  CountSchema,
  Filter,
  FilterExcludingWhere,
  repository,
  Where,
} from '@loopback/repository';
import {
  post,
  param,
  get,
  getModelSchemaRef,
  patch,
  put,
  del,
  requestBody,
  response,
  HttpErrors,
} from '@loopback/rest';
import {authenticate} from '@loopback/authentication';
import {inject} from '@loopback/core';
import {LabCard, Order} from '../models';
import {
  LabCardRepository,
  EnquiryRepository,
  EnquiryItemRepository,
  CustomerMasterRepository,
  LotRepository,
  MlrMasterRepository,
  FabricMasterRepository,
  ColorMasterRepository,
  EnquiryItemSavedMlrRepository,
  OrderRepository,
} from '../repositories';
import {LabCardLockService} from '../services/lab-card-lock.service';

const UPLOAD_DIR = path.join(__dirname, '../../public/uploads/lab-cards');
const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, {recursive: true});
  }
}

function formatEnquirySubRef(enquiryId: number, lineNo?: number): string {
  return `ENQ${10000 + enquiryId}-${lineNo ?? 1}`;
}

function formatEnquiryIdDisplay(enquiryId: number): string {
  return `ENQ${10000 + enquiryId}`;
}

async function nextLabCardNo(repo: LabCardRepository): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `LC-${year}-`;
  const latest = await repo.findOne({
    where: {labCardNo: {like: `${prefix}%`}},
    order: ['labCardNo DESC'],
  });
  let seq = 1;
  if (latest?.labCardNo) {
    const tail = latest.labCardNo.slice(prefix.length);
    const n = parseInt(tail, 10);
    if (!isNaN(n)) seq = n + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

function normalizeDateField(val?: string): string | undefined {
  if (val == null || String(val).trim() === '') return undefined;
  const d = new Date(val);
  if (isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

/** Explicit patch schema — avoids 422 from belongsTo/required fields and strict date-time validation */
const LAB_CARD_PATCH_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    customerName: {type: 'string'},
    customerAddress: {type: 'string'},
    poNo: {type: 'string'},
    dcNo: {type: 'string'},
    dcDate: {type: 'string'},
    fabric: {type: 'string'},
    color: {type: 'string'},
    observation: {type: 'string'},
    approvedBy: {type: 'string'},
    approvalDate: {type: 'string'},
    status: {type: 'string'},
    sampleImageUrl: {type: 'string'},
    signatureImageUrl: {type: 'string'},
  },
} as const;

function saveDataUrlImage(dataUrl: string, prefix: string): string {
  const match = /^data:(image\/[\w+.-]+);base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) {
    throw new HttpErrors.BadRequest('Invalid image data URL');
  }
  const mime = match[1].toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mime)) {
    throw new HttpErrors.BadRequest('Only JPG, JPEG, PNG, and WEBP images are allowed');
  }
  const ext =
    mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  ensureUploadDir();
  const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const filepath = path.join(UPLOAD_DIR, filename);
  fs.writeFileSync(filepath, Buffer.from(match[2], 'base64'));
  return `/uploads/lab-cards/${filename}`;
}


async function nextQuotationNo(orderRepo: OrderRepository, customerId: number): Promise<string> {
  const prefix = 'QUT';
  const latestOrder = await orderRepo.findOne({
    where: {
      customerId,
      orderNo: {like: `${prefix}%`},
    } as object,
    order: ['id DESC'],
  });
  let nextNum = 10001;
  if (latestOrder?.orderNo) {
    const match = latestOrder.orderNo.match(new RegExp(`^${prefix}(\\d+)`));
    if (match?.[1]) nextNum = parseInt(match[1], 10) + 1;
  }
  return `${prefix}${nextNum}`;
}

@authenticate('jwt')
export class LabCardController {
  constructor(
    @repository(LabCardRepository)
    public labCardRepository: LabCardRepository,
    @repository(EnquiryRepository)
    public enquiryRepository: EnquiryRepository,
    @repository(EnquiryItemRepository)
    public enquiryItemRepository: EnquiryItemRepository,
    @repository(CustomerMasterRepository)
    public customerRepository: CustomerMasterRepository,
    @repository(LotRepository)
    public lotRepository: LotRepository,
    @repository(MlrMasterRepository)
    public mlrRepository: MlrMasterRepository,
    @repository(FabricMasterRepository)
    public fabricRepository: FabricMasterRepository,
    @repository(ColorMasterRepository)
    public colorRepository: ColorMasterRepository,
    @repository(EnquiryItemSavedMlrRepository)
    public savedMlrRepository: EnquiryItemSavedMlrRepository,
    @repository(OrderRepository)
    public orderRepository: OrderRepository,
    @inject('services.LabCardLockService')
    private labCardLockService: LabCardLockService,
  ) {}

  @post('/api/lab-cards')
  @response(200, {
    description: 'LabCard instance',
    content: {'application/json': {schema: getModelSchemaRef(LabCard)}},
  })
  async create(
    @requestBody({
      content: {
        'application/json': {
          schema: getModelSchemaRef(LabCard, {
            title: 'NewLabCard',
            exclude: ['id', 'labCardNo', 'createdAt', 'updatedAt'],
          }),
        },
      },
    })
    body: Omit<LabCard, 'id' | 'labCardNo' | 'createdAt' | 'updatedAt'>,
  ): Promise<LabCard> {
    if (!body.enquiryId || !body.enquiryItemId) {
      throw new HttpErrors.BadRequest('enquiryId and enquiryItemId are required');
    }
    const item = await this.enquiryItemRepository.findById(body.enquiryItemId);
    if (Number(item.enquiryId) !== Number(body.enquiryId)) {
      throw new HttpErrors.BadRequest('enquiryItemId does not belong to enquiryId');
    }
    await this.labCardLockService.assertCanCreateLabCard(body.enquiryItemId);
    const now = new Date().toISOString();
    const labCardNo = await nextLabCardNo(this.labCardRepository);
    return this.labCardRepository.create({
      ...body,
      labCardNo,
      enquirySubRef:
        body.enquirySubRef ??
        formatEnquirySubRef(body.enquiryId, item.lineNo ?? 1),
      status: body.status ?? 'Draft',
      createdAt: now,
      updatedAt: now,
    });
  }

  @post('/api/lab-cards/create-from-context')
  @response(200, {
    description: 'LabCard pre-filled from enquiry context',
    content: {'application/json': {schema: getModelSchemaRef(LabCard)}},
  })
  async createFromContext(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['enquiryId', 'enquiryItemId'],
            properties: {
              enquiryId: {type: 'number'},
              enquiryItemId: {type: 'number'},
              mlrId: {type: 'number'},
            },
          },
        },
      },
    })
    body: {enquiryId: number; enquiryItemId: number; mlrId?: number},
  ): Promise<LabCard> {
    const enquiryId = Number(body.enquiryId);
    const enquiryItemId = Number(body.enquiryItemId);
    const enquiry = await this.enquiryRepository.findById(enquiryId);
    const item = await this.enquiryItemRepository.findById(enquiryItemId);
    if (Number(item.enquiryId) !== enquiryId) {
      throw new HttpErrors.BadRequest('enquiryItemId does not belong to enquiryId');
    }
    await this.labCardLockService.assertCanCreateLabCard(enquiryItemId);

    const savedMlr = await this.savedMlrRepository.findOne({
      where: {enquiryItemId} as object,
    });
    const recipe = savedMlr?.recipe;
    const hasSavedRecipe =
      Array.isArray(recipe) ? recipe.length > 0 : recipe != null;
    if (!savedMlr || !hasSavedRecipe) {
      throw new HttpErrors.BadRequest(
        'Save rate calculation (Save as Master Recipe in Rate Calculator) before generating a Lab Card',
      );
    }

    const mlrId = body.mlrId != null ? Number(body.mlrId) : undefined;
    const recentDrafts = await this.labCardRepository.find({
      where: {enquiryItemId} as object,
      order: ['createdAt DESC'],
      limit: 3,
    });
    const reusable = recentDrafts.find(c => {
      if (c.status !== 'Draft') return false;
      if (mlrId != null && c.mlrId != null && Number(c.mlrId) !== mlrId) return false;
      const created = c.createdAt ? new Date(c.createdAt).getTime() : 0;
      return Date.now() - created < 5 * 60 * 1000;
    });
    if (reusable) {
      return reusable;
    }

    let customerName =
      enquiry.companyName ?? enquiry.customerName ?? undefined;
    let customerAddress = enquiry.companyAddress ?? undefined;

    if (enquiry.customerMasterId) {
      try {
        const cm = await this.customerRepository.findById(enquiry.customerMasterId);
        customerName = customerName ?? cm.customerName ?? undefined;
        customerAddress = customerAddress ?? cm.address ?? undefined;
      } catch {
        /* optional */
      }
    }

    let fabric: string | undefined;
    if (item.fabricId) {
      try {
        const f = await this.fabricRepository.findById(item.fabricId);
        fabric = f.fabricName ?? undefined;
      } catch {
        /* optional */
      }
    }

    let color: string | undefined;
    if (item.colorId) {
      try {
        const c = await this.colorRepository.findById(item.colorId);
        color = c.colorName ?? undefined;
      } catch {
        /* optional */
      }
    }

    let poNo: string | undefined;
    const lots = await this.lotRepository.find({
      where: {enquiryItemId},
      order: ['createdAt DESC'],
      limit: 1,
    });
    if (lots[0]) {
      poNo = lots[0].inwardDcNumber ?? `LOT-${lots[0].id}`;
    }

    let mlrCode: string | undefined;
    if (mlrId) {
      try {
        const mlr = await this.mlrRepository.findById(mlrId);
        mlrCode = mlr.mlrCode ?? undefined;
      } catch {
        /* optional */
      }
    }

    const now = new Date().toISOString();
    const labCardNo = await nextLabCardNo(this.labCardRepository);

    return this.labCardRepository.create({
      labCardNo,
      enquiryId,
      enquiryItemId,
      enquirySubRef: formatEnquirySubRef(enquiryId, item.lineNo ?? 1),
      mlrId,
      mlrCode,
      customerName,
      customerAddress,
      poNo: poNo ?? 'LOT',
      dcNo: enquiry.dcNo ?? undefined,
      dcDate: enquiry.dcDate ?? undefined,
      fabric,
      color,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
    });
  }

  @post('/api/lab-cards/upload-image')
  @response(200, {
    description: 'Uploaded image URL',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {url: {type: 'string'}},
        },
      },
    },
  })
  async uploadImage(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['dataUrl', 'kind'],
            properties: {
              dataUrl: {type: 'string'},
              kind: {type: 'string', enum: ['sample', 'signature']},
              labCardId: {type: 'number'},
            },
          },
        },
      },
    })
    body: {dataUrl: string; kind: 'sample' | 'signature'; labCardId?: number},
  ): Promise<{url: string}> {
    const url = saveDataUrlImage(body.dataUrl, body.kind);
    if (body.labCardId) {
      const patch: Partial<LabCard> = {
        updatedAt: new Date().toISOString(),
      };
      if (body.kind === 'sample') patch.sampleImageUrl = url;
      else patch.signatureImageUrl = url;
      await this.labCardRepository.updateById(body.labCardId, patch);
    }
    return {url};
  }

  @get('/api/lab-cards/count')
  @response(200, {
    description: 'Count',
    content: {'application/json': {schema: CountSchema}},
  })
  async count(@param.where(LabCard) where?: Where<LabCard>): Promise<Count> {
    return this.labCardRepository.count(where);
  }

  @get('/api/lab-cards')
  @response(200, {
    description: 'Array of LabCard',
    content: {
      'application/json': {
        schema: {type: 'array', items: getModelSchemaRef(LabCard)},
      },
    },
  })
  async find(@param.filter(LabCard) filter?: Filter<LabCard>): Promise<LabCard[]> {
    const f: Filter<LabCard> = {
      ...filter,
      order: filter?.order ?? ['createdAt DESC', 'id DESC'],
    };
    return this.labCardRepository.find(f);
  }

  @get('/api/lab-cards/{id}')
  @response(200, {
    description: 'LabCard',
    content: {'application/json': {schema: getModelSchemaRef(LabCard)}},
  })
  async findById(
    @param.path.number('id') id: number,
    @param.filter(LabCard, {exclude: 'where'})
    filter?: FilterExcludingWhere<LabCard>,
  ): Promise<LabCard> {
    return this.labCardRepository.findById(id, filter);
  }

  @patch('/api/lab-cards/{id}')
  @response(204, {description: 'Success'})
  async updateById(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: LAB_CARD_PATCH_SCHEMA,
        },
      },
    })
    labCard: Partial<LabCard>,
  ): Promise<void> {
    const existing = await this.labCardRepository.findById(id);
    if (existing.status === 'Selected') {
      throw new HttpErrors.BadRequest(
        'Selected Lab Card is locked. Deselect before editing.',
      );
    }
    if (labCard.status === 'Selected') {
      throw new HttpErrors.BadRequest(
        'Use Select action to mark a Lab Card as Selected.',
      );
    }
    const patch: Partial<LabCard> = {
      customerName: labCard.customerName,
      customerAddress: labCard.customerAddress,
      poNo: labCard.poNo,
      dcNo: labCard.dcNo,
      dcDate: normalizeDateField(labCard.dcDate),
      fabric: labCard.fabric,
      color: labCard.color,
      observation: labCard.observation,
      approvedBy: labCard.approvedBy,
      approvalDate: normalizeDateField(labCard.approvalDate),
      status: labCard.status,
      sampleImageUrl: labCard.sampleImageUrl,
      signatureImageUrl: labCard.signatureImageUrl,
      updatedAt: new Date().toISOString(),
    };
    const cleaned = Object.fromEntries(
      Object.entries(patch).filter(([, v]) => v !== undefined),
    ) as Partial<LabCard>;
    await this.labCardRepository.updateById(id, cleaned);
  }

  @put('/api/lab-cards/{id}')
  @response(204, {description: 'Success'})
  async replaceById(
    @param.path.number('id') id: number,
    @requestBody() labCard: LabCard,
  ): Promise<void> {
    await this.labCardRepository.replaceById(id, {
      ...labCard,
      updatedAt: new Date().toISOString(),
    });
  }

  @del('/api/lab-cards/{id}')
  @response(204, {description: 'Success'})
  async deleteById(@param.path.number('id') id: number): Promise<void> {
    const existing = await this.labCardRepository.findById(id);
    if (existing.status === 'Selected') {
      throw new HttpErrors.BadRequest(
        'Cannot delete a Selected Lab Card. Deselect it first.',
      );
    }
    await this.labCardRepository.deleteById(id);
  }

  @get('/api/lab-cards/line-lock/{enquiryItemId}')
  @response(200, {
    description: 'Lock status for enquiry sub line',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            locked: {type: 'boolean'},
            selectedLabCardId: {type: 'number', nullable: true},
            labCardStatus: {type: 'string', nullable: true},
            message: {type: 'string', nullable: true},
          },
        },
      },
    },
  })
  async lineLock(@param.path.number('enquiryItemId') enquiryItemId: number) {
    return this.labCardLockService.getLineLockInfo(enquiryItemId);
  }

  @post('/api/lab-cards/status-map')
  @response(200, {
    description: 'Lab card status per enquiry item id',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          additionalProperties: {type: 'string', nullable: true},
        },
      },
    },
  })
  async statusMap(
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['enquiryItemIds'],
            properties: {
              enquiryItemIds: {type: 'array', items: {type: 'number'}},
            },
          },
        },
      },
    })
    body: {enquiryItemIds: number[]},
  ): Promise<Record<number, string | null>> {
    return this.labCardLockService.getStatusMapForItems(body.enquiryItemIds ?? []);
  }

  /** Select one trial card — locks rate calculation for the enquiry sub line */
  @post('/api/lab-cards/{id}/select')
  @response(200, {
    description: 'Selected lab card for enquiry sub line',
    content: {'application/json': {schema: getModelSchemaRef(LabCard)}},
  })
  async selectForLine(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              selectedBy: {type: 'string'},
            },
          },
        },
      },
    })
    body: {selectedBy?: string} = {},
  ): Promise<LabCard> {
    const card = await this.labCardRepository.findById(id);
    if (card.status === 'Selected') {
      return card;
    }
    const selectedBy = (body.selectedBy ?? 'Admin').trim() || 'Admin';
    const now = new Date().toISOString();

    const siblings = await this.labCardRepository.find({
      where: {enquiryItemId: card.enquiryItemId},
    });

    await Promise.all(
      siblings.map(async sibling => {
        if (sibling.id === id) {
          await this.labCardRepository.updateById(id, {
            status: 'Selected',
            selectedBy,
            selectedAt: now,
            approvedBy: selectedBy,
            approvalDate: now,
            updatedAt: now,
          });
          return;
        }
        if (sibling.status === 'Selected') {
          await this.labCardRepository.updateById(sibling.id!, {
            status: 'Rejected',
            updatedAt: now,
          });
        }
      }),
    );

    await this.enquiryItemRepository.updateById(card.enquiryItemId, {
      selectedLabCardId: id,
      updatedAt: now,
    });

    return this.labCardRepository.findById(id);
  }

  /** Deselect — unlocks rate calculation for the enquiry sub line */
  @post('/api/lab-cards/{id}/deselect')
  @response(200, {
    description: 'Deselected lab card',
    content: {'application/json': {schema: getModelSchemaRef(LabCard)}},
  })
  async deselectForLine(@param.path.number('id') id: number): Promise<LabCard> {
    const card = await this.labCardRepository.findById(id);
    if (card.status !== 'Selected') {
      throw new HttpErrors.BadRequest('Lab Card is not Selected');
    }
    const now = new Date().toISOString();
    await this.labCardRepository.updateById(id, {
      status: 'Draft',
      selectedBy: undefined,
      selectedAt: undefined,
      updatedAt: now,
    });
    const item = await this.enquiryItemRepository.findById(card.enquiryItemId);
    if (Number(item.selectedLabCardId) === id) {
      await this.enquiryItemRepository.updateById(card.enquiryItemId, {
        selectedLabCardId: undefined,
        updatedAt: now,
      });
    }
    return this.labCardRepository.findById(id);
  }

  /** Backward-compatible alias */
  @post('/api/lab-cards/{id}/approve-for-line')
  @response(200, {
    description: 'Selected lab card (legacy approve endpoint)',
    content: {'application/json': {schema: getModelSchemaRef(LabCard)}},
  })
  async approveForLine(
    @param.path.number('id') id: number,
    @requestBody({
      content: {
        'application/json': {
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              approvedBy: {type: 'string'},
              approvalDate: {type: 'string'},
              selectedBy: {type: 'string'},
            },
          },
        },
      },
    })
    body: {approvedBy?: string; approvalDate?: string; selectedBy?: string} = {},
  ): Promise<LabCard> {
    return this.selectForLine(id, {
      selectedBy: body.selectedBy ?? body.approvedBy,
    });
  }

  /** Create quotation from selected lab card + saved rate calculation */
  @post('/api/lab-cards/{id}/move-to-quotation')
  @response(200, {
    description: 'Quotation created from selected lab card',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            order: getModelSchemaRef(Order),
            enquiryId: {type: 'number'},
            enquiryItemId: {type: 'number'},
          },
        },
      },
    },
  })
  async moveToQuotation(
    @param.path.number('id') id: number,
  ): Promise<{order: Order; enquiryId: number; enquiryItemId: number}> {
    const card = await this.labCardRepository.findById(id);
    if (card.status !== 'Selected') {
      throw new HttpErrors.BadRequest(
        'Lab Card must be Selected before moving to quotation',
      );
    }

    const savedMlr = await this.savedMlrRepository.findOne({
      where: {enquiryItemId: card.enquiryItemId} as object,
    });
    if (!savedMlr) {
      throw new HttpErrors.BadRequest(
        'No saved rate calculation found for this enquiry line',
      );
    }

    const existing = await this.orderRepository.findOne({
      where: {labCardId: id, orderType: 'QUOTATION'} as object,
      order: ['quotationVersion DESC'],
    });
    if (existing) {
      return {
        order: existing,
        enquiryId: card.enquiryId,
        enquiryItemId: card.enquiryItemId,
      };
    }

    const item = await this.enquiryItemRepository.findById(card.enquiryItemId);
    const calcRate = Number(savedMlr.totalCost ?? 0);
    const now = new Date().toISOString();
    const orderNo = await nextQuotationNo(
      this.orderRepository,
      Number(savedMlr.customerId),
    );

    const order = await this.orderRepository.create(
      new Order({
        customerId: Number(savedMlr.customerId),
        orderNo,
        orderType: 'QUOTATION',
        status: 'PENDING',
        enquiryId: card.enquiryId,
        enquiryItemId: card.enquiryItemId,
        mlrId: savedMlr.mlrId,
        labCardId: id,
        calculatedRate: calcRate,
        confirmedRate: calcRate,
        totalCost: calcRate,
        costBreakdown: savedMlr.costBreakdown ?? [],
        recipe: savedMlr.recipe ?? [],
        processRouteIds: savedMlr.processRouteIds ?? [],
        finishRouteIds: savedMlr.finishRouteIds ?? [],
        colorMasterIds: item.colorId ? [item.colorId] : [],
        fabricType: card.fabric,
        quotationVersion: 1,
        createdAt: now,
        updatedAt: now,
      }),
    );

    if ((item.status ?? 0) < 5) {
      await this.enquiryItemRepository.updateById(card.enquiryItemId, {
        status: 5,
        updatedAt: now,
      });
    }

    return {
      order,
      enquiryId: card.enquiryId,
      enquiryItemId: card.enquiryItemId,
    };
  }

  /** Helper for frontend display labels */
  @get('/api/lab-cards/helpers/enquiry-display/{enquiryId}')
  @response(200, {
    description: 'Display enquiry ID string',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            enquiryIdDisplay: {type: 'string'},
          },
        },
      },
    },
  })
  enquiryDisplay(@param.path.number('enquiryId') enquiryId: number) {
    return {enquiryIdDisplay: formatEnquiryIdDisplay(enquiryId)};
  }
}
