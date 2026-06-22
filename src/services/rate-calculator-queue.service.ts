import {BindingScope, injectable, inject} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {SfDataSource} from '../datasources';
import {EnquiryRepository, MlrMasterRepository} from '../repositories';
import type {EnquiryWithRelations} from '../models/enquiry.model';

/** Item statuses that appear in the rate-calculator queue (configurable via API filter). */
export const DEFAULT_QUEUE_ITEM_STATUS = 3;

function parseRouteIdsFromItem(raw: unknown): number[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) {
    return raw.map(x => Number(x)).filter(x => !Number.isNaN(x));
  }
  if (typeof raw === 'string') {
    try {
      const j = JSON.parse(raw);
      return Array.isArray(j)
        ? j.map((x: unknown) => Number(x)).filter((x: number) => !Number.isNaN(x))
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

/** One row per enquiry_item matching the requested item workflow status */
export interface QueueListRow {
  enquiryId: number;
  enquiryItemId: number;
  lineNo: number | null;
  companyName: string | null;
  /** enquiry_item.status */
  itemStatus: number | null;
  quantity: number | null;
  lotStatus: string | null;
  fabricName: string | null;
  colorName: string | null;
  createdBy: string | null;
  assigneeName: string | null;
  rowUpdatedAt: string | null;
  rowCreatedAt: string | null;
  labCardStatus: string | null;
}

export interface CalculatorQueueContext {
  enquiryId: number;
  enquiryItemId: number;
  customerMasterId: number | null;
  customerName: string | null;
  companyName: string | null;
  enquiry: {
    id?: number;
    email?: string;
    phone?: string;
    status?: number;
    weight?: number;
    fabricId?: number;
    createdBy?: string;
    remarks?: string;
  };
  selectedItem: {
    id?: number;
    lineNo?: number | null;
    status?: number | null;
    weight?: number;
    colorId?: number | null;
    fabricId?: number | null;
    pantoneCode?: string | null;
    processRouteIds?: number[];
    finishRouteIds?: number[];
  };
  allowedColors: Array<{
    colorMasterId: number;
    colorName: string;
    colorCode?: string | null;
    isActive?: boolean;
  }>;
  allowedFabrics: Array<{
    fabricId: number;
    fabricName: string;
    isActive?: boolean;
  }>;
  mlrs: Array<{
    id: number;
    mlrCode: string;
    mlrName: string;
    colorMasterId: number;
    version?: number;
    isActive?: boolean;
  }>;
  enquiryItemsSummary: Array<{
    id?: number;
    lineNo?: number | null;
    status?: number | null;
    weight?: number;
    colorId?: number | null;
    fabricId?: number | null;
  }>;
  warnings: string[];
}

@injectable({scope: BindingScope.TRANSIENT})
export class RateCalculatorQueueService {
  constructor(
    @repository(EnquiryRepository)
    private readonly enquiryRepository: EnquiryRepository,
    @repository(MlrMasterRepository)
    private readonly mlrMasterRepository: MlrMasterRepository,
    @inject('datasources.sf')
    private readonly dataSource: SfDataSource,
  ) {}

  /**
   * Derived list: one row per enquiry_item where ei.status = requested filter.
   */
  async findQueueList(params: {
    skip?: number;
    limit?: number;
    search?: string;
    lotStatus?: string;
    /** enquiry_item.status (required for queue tabs) */
    itemStatus: number;
    sortOrder?: 'ASC' | 'DESC';
  }): Promise<{rows: QueueListRow[]; total: number}> {
    const skip = Math.max(0, Number(params.skip) || 0);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 20));
    const sortOrder = params.sortOrder === 'ASC' ? 'ASC' : 'DESC';
    const searchRaw = (params.search ?? '').trim();
    const lotStatusFilter = (params.lotStatus ?? '').trim();
    const itemStatus = Number(params.itemStatus);
    if (Number.isNaN(itemStatus) || itemStatus < 0 || itemStatus > 13) {
      throw new HttpErrors.BadRequest('itemStatus must be between 0 and 13');
    }

    const searchPattern = searchRaw.length
      ? `%${searchRaw.replace(/%/g, '\\%').replace(/_/g, '\\_')}%`
      : '';

    const searchCondCount = (p: number) => `(
            CAST(e.id AS TEXT) ILIKE $${p} OR
            CAST(ei.line_no AS TEXT) ILIKE $${p} OR
            COALESCE(e.company_name, '') ILIKE $${p} OR
            COALESCE(cm.customer_name, '') ILIKE $${p} OR
            COALESCE(cm_col.color_name, '') ILIKE $${p} OR
            COALESCE(fm.fabric_name, '') ILIKE $${p} OR
            COALESCE(e.created_by, '') ILIKE $${p} OR
            COALESCE(um.username, '') ILIKE $${p}
          )`;

    const countFragments: string[] = [`ei.status = $1`];
    const listFragments: string[] = [`ei.status = $1`];
    const countBind: unknown[] = [itemStatus];
    const listBind: unknown[] = [itemStatus, limit, skip];
    let ci = 2;
    let li = 4;

    if (searchPattern) {
      countFragments.push(searchCondCount(ci));
      listFragments.push(searchCondCount(li));
      countBind.push(searchPattern);
      listBind.push(searchPattern);
      ci++;
      li++;
    }

    if (lotStatusFilter) {
      countFragments.push(`COALESCE(ei.lot_status, 'Pending') = $${ci}`);
      listFragments.push(`COALESCE(ei.lot_status, 'Pending') = $${li}`);
      countBind.push(lotStatusFilter);
      listBind.push(lotStatusFilter);
      ci++;
      li++;
    }

    const countExtraWhere =
      countFragments.length > 0 ? `AND ${countFragments.join(' AND ')}` : '';
    const listExtraWhere =
      listFragments.length > 0 ? `AND ${listFragments.join(' AND ')}` : '';

    const baseFromCount = `
      FROM enquiry e
      INNER JOIN enquiry_item ei ON ei.enquiry_id = e.id
      LEFT JOIN customer_master cm ON cm.customer_id = e.customer_master_id
      LEFT JOIN fabric_master fm ON fm.fabric_id = ei.fabric_id
      LEFT JOIN color_master cm_col ON cm_col.color_master_id = ei.color_id
      LEFT JOIN user_management um ON um.id = ei.assigned_to
      LEFT JOIN lab_card sel_lc ON sel_lc.id = ei.selected_lab_card_id
      LEFT JOIN LATERAL (
        SELECT lc.status
        FROM lab_card lc
        WHERE lc.enquiry_item_id = ei.id
        ORDER BY
          CASE WHEN lc.status = 'Selected' THEN 0 ELSE 1 END,
          lc.updated_at DESC NULLS LAST,
          lc.id DESC
        LIMIT 1
      ) lc_latest ON true
      WHERE 1=1
      ${countExtraWhere}
    `;

    const baseFromList = `
      FROM enquiry e
      INNER JOIN enquiry_item ei ON ei.enquiry_id = e.id
      LEFT JOIN customer_master cm ON cm.customer_id = e.customer_master_id
      LEFT JOIN fabric_master fm ON fm.fabric_id = ei.fabric_id
      LEFT JOIN color_master cm_col ON cm_col.color_master_id = ei.color_id
      LEFT JOIN user_management um ON um.id = ei.assigned_to
      LEFT JOIN lab_card sel_lc ON sel_lc.id = ei.selected_lab_card_id
      LEFT JOIN LATERAL (
        SELECT lc.status
        FROM lab_card lc
        WHERE lc.enquiry_item_id = ei.id
        ORDER BY
          CASE WHEN lc.status = 'Selected' THEN 0 ELSE 1 END,
          lc.updated_at DESC NULLS LAST,
          lc.id DESC
        LIMIT 1
      ) lc_latest ON true
      WHERE 1=1
      ${listExtraWhere}
    `;

    const countSql = `SELECT COUNT(*)::int AS c ${baseFromCount}`;
    const listSql = `
      SELECT
        e.id AS enquiry_id,
        ei.id AS enquiry_item_id,
        ei.line_no,
        COALESCE(e.company_name, cm.customer_name) AS company_name,
        ei.status AS item_status,
        ei.weight AS quantity,
        COALESCE(ei.lot_status, 'Pending') AS lot_status,
        fm.fabric_name,
        cm_col.color_name,
        COALESCE(e.updated_by, e.created_by) AS created_by,
        um.username AS assignee_name,
        COALESCE(sel_lc.status, lc_latest.status) AS lab_card_status,
        GREATEST(
          COALESCE(e.updated_at, e.created_at, NOW()),
          COALESCE(ei.updated_at, ei.created_at, NOW())
        ) AS row_updated_at,
        ei.created_at AS row_created_at
      ${baseFromList}
      ORDER BY GREATEST(
          COALESCE(e.updated_at, e.created_at),
          COALESCE(ei.updated_at, ei.created_at)
        ) ${sortOrder}
      LIMIT $2 OFFSET $3
    `;

    const [countResult, rows] = await Promise.all([
      this.dataSource.execute(countSql, countBind),
      this.dataSource.execute(listSql, listBind),
    ]);

    const total =
      Array.isArray(countResult) && countResult[0]
        ? Number((countResult[0] as {c: number}).c)
        : 0;

    const mapped: QueueListRow[] = (rows as Record<string, unknown>[]).map(
      r => ({
        enquiryId: Number(r.enquiry_id),
        enquiryItemId: Number(r.enquiry_item_id),
        lineNo: r.line_no != null ? Number(r.line_no) : null,
        companyName: r.company_name != null ? String(r.company_name) : null,
        itemStatus: r.item_status != null ? Number(r.item_status) : null,
        quantity: r.quantity != null ? Number(r.quantity) : null,
        lotStatus: r.lot_status != null ? String(r.lot_status) : null,
        fabricName: r.fabric_name != null ? String(r.fabric_name) : null,
        colorName: r.color_name != null ? String(r.color_name) : null,
        createdBy: r.created_by != null ? String(r.created_by) : null,
        assigneeName: r.assignee_name != null ? String(r.assignee_name) : null,
        labCardStatus:
          r.lab_card_status != null ? String(r.lab_card_status) : null,
        rowUpdatedAt:
          r.row_updated_at != null ? String(r.row_updated_at) : null,
        rowCreatedAt:
          r.row_created_at != null ? String(r.row_created_at) : null,
      }),
    );

    return {rows: mapped, total};
  }

  async getCalculatorContext(
    enquiryId: number,
    enquiryItemId: number,
  ): Promise<CalculatorQueueContext> {
    const enquiry = await this.enquiryRepository.findById(enquiryId, {
      include: [
        {relation: 'customerMaster'},
        {
          relation: 'items',
          scope: {
            include: [{relation: 'fabric'}, {relation: 'color'}],
          },
        },
      ],
    });

    const enr = enquiry as EnquiryWithRelations;

    const warnings: string[] = [];
    const customerMasterId = enquiry.customerMasterId ?? null;
    const cm = enr.customerMaster;
    const customerName = cm?.customerName ?? enquiry.customerName ?? null;
    const companyName =
      enquiry.companyName ?? cm?.customerName ?? customerName ?? null;

    if (!customerMasterId) {
      warnings.push(
        'No linked customer master record; you may need to link or select the customer manually.',
      );
    }

    const items = enr.items ?? enquiry.items ?? [];
    const selectedItem = items.find(i => Number(i.id) === Number(enquiryItemId));
    if (!selectedItem) {
      throw new HttpErrors.NotFound('Enquiry line item not found');
    }

    const itemSt = Number((selectedItem as {status?: number}).status ?? -1);
    if (itemSt === 13) {
      throw new HttpErrors.BadRequest(
        'Cancelled enquiry lines cannot open in Rate Calculator.',
      );
    }
    const queueEligibleStatuses = [3, 4, 5, 6, 7];
    if (!queueEligibleStatuses.includes(itemSt)) {
      warnings.push(
        itemSt < 3
          ? 'Line is not yet forwarded to Rate Calculation; forward the line or save rates when ready.'
          : 'This line is past quotation; Rate Calculator opens for review of saved rates.',
      );
    }

    const colorIdSet = new Set<number>();
    const fabricIdSet = new Set<number>();
    if (selectedItem.colorId != null) {
      colorIdSet.add(Number(selectedItem.colorId));
    }
    if (selectedItem.fabricId != null) {
      fabricIdSet.add(Number(selectedItem.fabricId));
    }
    if (fabricIdSet.size === 0 && enquiry.fabricId) {
      fabricIdSet.add(Number(enquiry.fabricId));
    }

    const colorIdsArr = Array.from(colorIdSet);
    const fabricIdsArr = Array.from(fabricIdSet);

    let allowedColors: CalculatorQueueContext['allowedColors'] = [];
    if (colorIdsArr.length > 0) {
      const colorRows = await this.dataSource.execute(
        `SELECT color_master_id, color_name, color_code,
                COALESCE(is_active, true) AS is_active
         FROM color_master
         WHERE color_master_id = ANY($1::int[])
           AND COALESCE(is_active, true) = true`,
        [colorIdsArr],
      );
      allowedColors = (
        colorRows as Array<{
          color_master_id: number;
          color_name: string;
          color_code?: string;
          is_active: boolean;
        }>
      ).map(c => ({
        colorMasterId: c.color_master_id,
        colorName: c.color_name,
        colorCode: c.color_code,
        isActive: c.is_active,
      }));
    }

    let allowedFabrics: CalculatorQueueContext['allowedFabrics'] = [];
    if (fabricIdsArr.length > 0) {
      const fabricRows = await this.dataSource.execute(
        `SELECT fabric_id, fabric_name,
                COALESCE(is_active, true) AS is_active
         FROM fabric_master
         WHERE fabric_id = ANY($1::int[])
           AND COALESCE(is_active, true) = true`,
        [fabricIdsArr],
      );
      allowedFabrics = (
        fabricRows as Array<{
          fabric_id: number;
          fabric_name: string;
          is_active: boolean;
        }>
      ).map(f => ({
        fabricId: f.fabric_id,
        fabricName: f.fabric_name,
        isActive: f.is_active,
      }));
    }

    if (allowedColors.length === 0) {
      warnings.push(
        'No active color on this line; pick a color on the enquiry or contact sales.',
      );
    }

    const activeColorIds = allowedColors.map(c => c.colorMasterId);
    const lineColorId =
      selectedItem.colorId != null ? Number(selectedItem.colorId) : null;
    const mlrColorFilter =
      lineColorId != null
        ? [lineColorId]
        : activeColorIds.length > 0
          ? activeColorIds
          : [];
    let mlrs: CalculatorQueueContext['mlrs'] = [];
    if (mlrColorFilter.length > 0) {
      const found = await this.mlrMasterRepository.find({
        where: {
          colorMasterId: {inq: mlrColorFilter},
          isActive: true,
        } as object,
        order: ['id DESC'],
      });
      mlrs = found.map(m => ({
        id: m.id as number,
        mlrCode: m.mlrCode,
        mlrName: m.mlrName,
        colorMasterId: m.colorMasterId as number,
        version: m.version,
        isActive: m.isActive,
      }));
    } else {
      warnings.push('No MLRs available until this line has an active color.');
    }

    const defaultColorId =
      selectedItem.colorId != null ? Number(selectedItem.colorId) : null;
    if (defaultColorId && !activeColorIds.includes(defaultColorId)) {
      warnings.push(
        'This line references a color that is inactive or missing from color master.',
      );
    }

    return {
      enquiryId,
      enquiryItemId,
      customerMasterId,
      customerName,
      companyName,
      enquiry: {
        id: enquiry.id,
        email: enquiry.email,
        phone: enquiry.phone,
        status: enquiry.status,
        weight: enquiry.weight,
        fabricId: enquiry.fabricId,
        createdBy: enquiry.createdBy,
        remarks: enquiry.remarks,
      },
      selectedItem: {
        id: selectedItem.id,
        lineNo: (selectedItem as {lineNo?: number}).lineNo,
        status: (selectedItem as {status?: number}).status,
        weight: selectedItem.weight,
        colorId: selectedItem.colorId ?? null,
        fabricId: selectedItem.fabricId ?? null,
        pantoneCode: selectedItem.pantoneCode ?? null,
        processRouteIds: parseRouteIdsFromItem(
          (selectedItem as {processRouteIds?: unknown}).processRouteIds,
        ),
        finishRouteIds: parseRouteIdsFromItem(
          (selectedItem as {finishRouteIds?: unknown}).finishRouteIds,
        ),
      },
      allowedColors,
      allowedFabrics,
      mlrs,
      enquiryItemsSummary: items.map(it => ({
        id: it.id,
        lineNo: (it as {lineNo?: number}).lineNo,
        status: (it as {status?: number}).status,
        weight: it.weight,
        colorId: it.colorId ?? null,
        fabricId: it.fabricId ?? null,
      })),
      warnings,
    };
  }
}
