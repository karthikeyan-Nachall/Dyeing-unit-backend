import {BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {
  BatchRepository,
  BatchRouteProgressRepository,
  DeliveryInvoiceRepository,
  EnquiryItemRepository,
  EnquiryItemSavedMlrRepository,
  LabCardRepository,
  MachineMasterRepository,
  OrderRepository,
} from '../repositories';

export type BatchWeightLossRow = {
  batchId: string;
  inputKg: number;
  outputKg: number;
  lossKg: number;
  quantity: number;
};

export type ProductionWeightLossSummary = {
  totalWeightLossKg: number;
  totalInputKg: number;
  totalOutputKg: number;
  batches: BatchWeightLossRow[];
};

export type MachineUsageRow = {
  machineMasterId: number;
  machineCode: string;
  machineName: string;
  batchCount: number;
  totalHours: number;
  totalKg: number;
};

@injectable({scope: BindingScope.TRANSIENT})
export class ReportsService {
  constructor(
    @repository(BatchRepository)
    private batchRepository: BatchRepository,
    @repository(BatchRouteProgressRepository)
    private batchRouteProgressRepository: BatchRouteProgressRepository,
    @repository(MachineMasterRepository)
    private machineMasterRepository: MachineMasterRepository,
    @repository(OrderRepository)
    private orderRepository: OrderRepository,
    @repository(LabCardRepository)
    private labCardRepository: LabCardRepository,
    @repository(DeliveryInvoiceRepository)
    private deliveryInvoiceRepository: DeliveryInvoiceRepository,
    @repository(EnquiryItemRepository)
    private enquiryItemRepository: EnquiryItemRepository,
    @repository(EnquiryItemSavedMlrRepository)
    private savedMlrRepository: EnquiryItemSavedMlrRepository,
  ) {}

  async getProductionWeightLoss(
    enquiryItemId: number,
  ): Promise<ProductionWeightLossSummary> {
    const batches = await this.batchRepository.find({
      where: {enquiryItemId} as object,
      order: ['id ASC'],
    });

    const batchRows: BatchWeightLossRow[] = [];
    let totalInputKg = 0;
    let totalOutputKg = 0;

    for (const batch of batches) {
      if (!batch.id) continue;
      const progress = await this.batchRouteProgressRepository.find({
        where: {batchInternalId: batch.id} as object,
        order: ['stepSequence ASC'],
      });
      const completed = progress.filter(p => p.status === 'completed');
      const batchQty = Number(batch.quantity ?? 0);

      let inputKg = batchQty;
      let outputKg = batchQty;

      if (completed.length > 0) {
        const sorted = [...completed].sort(
          (a, b) => Number(a.stepSequence) - Number(b.stepSequence),
        );
        const firstIn = sorted[0]?.inWeight;
        if (firstIn != null && Number(firstIn) > 0) {
          inputKg = Number(firstIn);
        }
        for (let i = sorted.length - 1; i >= 0; i--) {
          const out = sorted[i]?.outWeight;
          if (out != null && Number(out) >= 0) {
            outputKg = Number(out);
            break;
          }
        }
      }

      const lossKg = Math.max(0, Math.round((inputKg - outputKg) * 100) / 100);
      totalInputKg += inputKg;
      totalOutputKg += outputKg;
      batchRows.push({
        batchId: batch.batchId,
        inputKg: Math.round(inputKg * 100) / 100,
        outputKg: Math.round(outputKg * 100) / 100,
        lossKg,
        quantity: batchQty,
      });
    }

    const totalWeightLossKg = Math.max(
      0,
      Math.round((totalInputKg - totalOutputKg) * 100) / 100,
    );

    return {
      totalWeightLossKg,
      totalInputKg: Math.round(totalInputKg * 100) / 100,
      totalOutputKg: Math.round(totalOutputKg * 100) / 100,
      batches: batchRows,
    };
  }

  async getMachineUsageReport(): Promise<MachineUsageRow[]> {
    const batches = await this.batchRepository.find({
      where: {machineMasterId: {neq: null}} as object,
    });
    const machines = await this.machineMasterRepository.find();
    const machineMap = new Map(
      machines.map(m => [Number(m.machineMasterId), m]),
    );

    const agg = new Map<
      number,
      {batchCount: number; totalHours: number; totalKg: number}
    >();

    for (const b of batches) {
      const mid = Number(b.machineMasterId);
      if (!mid) continue;
      const progress = b.id
        ? await this.batchRouteProgressRepository.find({
            where: {batchInternalId: b.id} as object,
          })
        : [];
      let hours = 0;
      for (const p of progress) {
        if (p.processStartTime && p.processEndTime) {
          const start = new Date(p.processStartTime).getTime();
          const end = new Date(p.processEndTime).getTime();
          if (end > start) hours += (end - start) / (1000 * 60 * 60);
        }
      }
      const cur = agg.get(mid) ?? {batchCount: 0, totalHours: 0, totalKg: 0};
      cur.batchCount += 1;
      cur.totalHours += hours;
      cur.totalKg += Number(b.quantity ?? 0);
      agg.set(mid, cur);
    }

    return Array.from(agg.entries())
      .map(([machineMasterId, stats]) => {
        const m = machineMap.get(machineMasterId);
        return {
          machineMasterId,
          machineCode: m?.machineCode ?? String(machineMasterId),
          machineName: m?.machineName ?? '—',
          batchCount: stats.batchCount,
          totalHours: Math.round(stats.totalHours * 100) / 100,
          totalKg: Math.round(stats.totalKg * 100) / 100,
        };
      })
      .sort((a, b) => b.totalHours - a.totalHours);
  }

  async getLineReportBundle(enquiryId: number, enquiryItemId: number) {
    const item = await this.enquiryItemRepository.findById(enquiryItemId);
    if (Number(item.enquiryId) !== Number(enquiryId)) {
      return null;
    }

    const orders = await this.orderRepository.find({
      where: {enquiryItemId} as object,
      order: ['id DESC'],
    });
    const quotation = orders.find(o => (o.orderType || '').toUpperCase() === 'QUOTATION');
    const production = orders.find(o => (o.orderType || '').toUpperCase() === 'ORDER');

    let labCard = null;
    if (item.selectedLabCardId) {
      try {
        labCard = await this.labCardRepository.findById(item.selectedLabCardId);
      } catch {
        /* ignore */
      }
    }
    if (!labCard) {
      const cards = await this.labCardRepository.find({
        where: {enquiryItemId, status: 'Selected'} as object,
        limit: 1,
      });
      labCard = cards[0] ?? null;
    }

    const invoice = await this.deliveryInvoiceRepository.findOne({
      where: {enquiryItemId} as object,
    });

    const machineUsage = await this.getMachineUsageReport();

    const [batches, savedMlr, weightLoss] = await Promise.all([
      this.batchRepository.find({
        where: {enquiryItemId} as object,
        order: ['id ASC'],
      }),
      this.savedMlrRepository.findOne({where: {enquiryItemId} as object}),
      this.getProductionWeightLoss(enquiryItemId),
    ]);

    return {
      enquiryId,
      enquiryItemId,
      lineNo: item.lineNo,
      quotation,
      productionOrder: production,
      labCard,
      invoice,
      machineUsage,
      batches,
      savedMlr,
      weightLoss,
    };
  }
}
