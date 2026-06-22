import {BindingScope, injectable, inject} from '@loopback/core';
import {HttpErrors} from '@loopback/rest';
import {SfDataSource} from '../datasources';

/** One row per enquiry_item in quotation workflow statuses */
export interface QuotationQueueListRow {
  enquiryId: number;
  enquiryItemId: number;
  lineNo: number | null;
  companyName: string | null;
  itemStatus: number | null;
  quantity: number | null;
  lotStatus: string | null;
  fabricName: string | null;
  colorName: string | null;
  quotationOrderId: number | null;
  quotationOrderNo: string | null;
  purchaseOrderNumber: string | null;
  productionOrderId: number | null;
  productionOrderNo: string | null;
  custDcNo: string | null;
  inwardDcNumber: string | null;
  inwardWeight: number | null;
  usedLot: number | null;
  remainingLot: number | null;
  calculatedRate: number | null;
  confirmedRate: number | null;
  quotationVersion: number | null;
  processRouteIds: number[];
  finishRouteIds: number[];
  lineCreatedAt: string | null;
  lineUpdatedAt: string | null;
  labCardStatus: string | null;
}

@injectable({scope: BindingScope.TRANSIENT})
export class QuotationQueueService {
  constructor(@inject('datasources.sf') private readonly dataSource: SfDataSource) {}

  async findQueueList(params: {
    skip?: number;
    limit?: number;
    search?: string;
    lotStatus?: string;
    itemStatus: number;
    sortOrder?: 'ASC' | 'DESC';
    enquiryId?: number;
    enquiryItemId?: number;
  }): Promise<{rows: QuotationQueueListRow[]; total: number}> {
    const itemStatus = Number(params.itemStatus);
    const allowed = [5, 6, 7, 10, 11, 12];
    if (!allowed.includes(itemStatus)) {
      throw new HttpErrors.BadRequest(
        `itemStatus must be one of: ${allowed.join(', ')}`,
      );
    }

    const skip = Math.max(0, Number(params.skip) || 0);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 20));
    const sortOrder = params.sortOrder === 'ASC' ? 'ASC' : 'DESC';
    const searchRaw = (params.search ?? '').trim();
    const lotStatusFilter = (params.lotStatus ?? '').trim();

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
            COALESCE(q.order_no, '') ILIKE $${p} OR
            EXISTS (
              SELECT 1 FROM "order" po
              WHERE po.order_type = 'ORDER' AND po.enquiry_item_id = ei.id
              AND po.order_no ILIKE $${p}
            )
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

    const enquiryIdFilter = Number(params.enquiryId) || 0;
    if (enquiryIdFilter > 0) {
      countFragments.push(`e.id = $${ci}`);
      listFragments.push(`e.id = $${li}`);
      countBind.push(enquiryIdFilter);
      listBind.push(enquiryIdFilter);
      ci++;
      li++;
    }

    const enquiryItemIdFilter = Number(params.enquiryItemId) || 0;
    if (enquiryItemIdFilter > 0) {
      countFragments.push(`ei.id = $${ci}`);
      listFragments.push(`ei.id = $${li}`);
      countBind.push(enquiryItemIdFilter);
      listBind.push(enquiryItemIdFilter);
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
      LEFT JOIN LATERAL (
        SELECT o.id, o.order_no, o.total_cost, o.calculated_rate, o.confirmed_rate, o.quotation_version
        FROM "order" o
        WHERE o.order_type = 'QUOTATION' AND o.enquiry_item_id = ei.id
        ORDER BY COALESCE(o.quotation_version, 1) DESC, o.id DESC
        LIMIT 1
      ) q ON true
      WHERE 1=1
      ${countExtraWhere}
    `;

    const baseFromList = `
      FROM enquiry e
      INNER JOIN enquiry_item ei ON ei.enquiry_id = e.id
      LEFT JOIN customer_master cm ON cm.customer_id = e.customer_master_id
      LEFT JOIN fabric_master fm ON fm.fabric_id = ei.fabric_id
      LEFT JOIN color_master cm_col ON cm_col.color_master_id = ei.color_id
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
      LEFT JOIN LATERAL (
        SELECT o.id, o.order_no, o.total_cost, o.calculated_rate, o.confirmed_rate, o.quotation_version,
          o.process_route_ids, o.finish_route_ids, o.purchase_order_number
        FROM "order" o
        WHERE o.order_type = 'QUOTATION' AND o.enquiry_item_id = ei.id
        ORDER BY COALESCE(o.quotation_version, 1) DESC, o.id DESC
        LIMIT 1
      ) q ON true
      LEFT JOIN LATERAL (
        SELECT po.id, po.order_no, po.cust_dc_no, po.purchase_order_number,
          po.inward_dc_number AS order_inward_dc, po.inward_weight AS order_inward_weight
        FROM "order" po
        WHERE po.order_type = 'ORDER' AND po.enquiry_item_id = ei.id
        ORDER BY po.id DESC
        LIMIT 1
      ) prod ON true
      LEFT JOIN LATERAL (
        SELECT l.inward_dc_number, l.inward_weight, l.used_lot
        FROM lot l
        WHERE l.enquiry_item_id = ei.id
        ORDER BY l.id DESC
        LIMIT 1
      ) lot_row ON true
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
        COALESCE(sel_lc.status, lc_latest.status) AS lab_card_status,
        q.id AS quotation_order_id,
        q.order_no AS quotation_order_no,
        COALESCE(prod.purchase_order_number, q.purchase_order_number) AS purchase_order_number,
        prod.id AS production_order_id,
        prod.order_no AS production_order_no,
        prod.cust_dc_no,
        COALESCE(lot_row.inward_dc_number, prod.order_inward_dc) AS inward_dc_number,
        COALESCE(lot_row.inward_weight, prod.order_inward_weight) AS inward_weight,
        COALESCE(lot_row.used_lot, 0) AS used_lot,
        GREATEST(
          COALESCE(lot_row.inward_weight, prod.order_inward_weight, 0) - COALESCE(lot_row.used_lot, 0),
          0
        ) AS remaining_lot,
        COALESCE(q.calculated_rate, q.total_cost) AS calculated_rate,
        q.confirmed_rate,
        COALESCE(q.quotation_version, 1) AS quotation_version,
        q.process_route_ids AS q_process_route_ids,
        q.finish_route_ids AS q_finish_route_ids,
        ei.process_route_ids AS item_process_route_ids_raw,
        ei.finish_route_ids AS item_finish_route_ids_raw,
        ei.created_at AS line_created_at,
        GREATEST(
          COALESCE(e.updated_at, e.created_at, NOW()),
          COALESCE(ei.updated_at, ei.created_at, NOW())
        ) AS line_updated_at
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

    const tryParseIds = (v: unknown): number[] => {
      if (v == null) return [];
      if (Array.isArray(v)) {
        return v.map(x => Number(x)).filter(x => !Number.isNaN(x));
      }
      if (typeof v === 'string') {
        const s = v.trim();
        if (!s) return [];
        try {
          const j = JSON.parse(s);
          return Array.isArray(j)
            ? j.map(x => Number(x)).filter(x => !Number.isNaN(x))
            : [];
        } catch {
          return [];
        }
      }
      return [];
    };

    const mapped: QuotationQueueListRow[] = (rows as Record<string, unknown>[]).map(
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
        labCardStatus:
          r.lab_card_status != null ? String(r.lab_card_status) : null,
        quotationOrderId:
          r.quotation_order_id != null ? Number(r.quotation_order_id) : null,
        quotationOrderNo:
          r.quotation_order_no != null ? String(r.quotation_order_no) : null,
        purchaseOrderNumber:
          r.purchase_order_number != null ? String(r.purchase_order_number) : null,
        productionOrderId:
          r.production_order_id != null ? Number(r.production_order_id) : null,
        productionOrderNo:
          r.production_order_no != null ? String(r.production_order_no) : null,
        custDcNo: r.cust_dc_no != null ? String(r.cust_dc_no) : null,
        inwardDcNumber:
          r.inward_dc_number != null ? String(r.inward_dc_number) : null,
        inwardWeight:
          r.inward_weight != null ? Number(r.inward_weight) : null,
        usedLot: r.used_lot != null ? Number(r.used_lot) : null,
        remainingLot: r.remaining_lot != null ? Number(r.remaining_lot) : null,
        calculatedRate:
          r.calculated_rate != null ? Number(r.calculated_rate) : null,
        confirmedRate:
          r.confirmed_rate != null ? Number(r.confirmed_rate) : null,
        quotationVersion:
          r.quotation_version != null ? Number(r.quotation_version) : null,
        processRouteIds: (() => {
          const fromQ = tryParseIds(r.q_process_route_ids);
          return fromQ.length ? fromQ : tryParseIds(r.item_process_route_ids_raw);
        })(),
        finishRouteIds: (() => {
          const fromQ = tryParseIds(r.q_finish_route_ids);
          return fromQ.length ? fromQ : tryParseIds(r.item_finish_route_ids_raw);
        })(),
        lineCreatedAt:
          r.line_created_at != null ? String(r.line_created_at) : null,
        lineUpdatedAt:
          r.line_updated_at != null ? String(r.line_updated_at) : null,
      }),
    );

    return {rows: mapped, total};
  }
}
