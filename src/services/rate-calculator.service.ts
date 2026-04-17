import { injectable, BindingScope } from '@loopback/core';
import { repository } from '@loopback/repository';
import {
  ColorMasterRepository,
  MlrMasterRepository,
  ProcessStageMasterRepository,
  ChemicalUsageRepository,
  ChemicalMasterRepository,
  DyeMasterRepository,
} from '../repositories';
import {
  RateCalculatorRequest,
  RateCalculatorResponse,
  StageBreakdown,
  StageItem,
} from '../types/rate-calculator.types';

@injectable({ scope: BindingScope.TRANSIENT })
export class RateCalculatorService {
  constructor(
    @repository(ColorMasterRepository)
    private colorMasterRepo: ColorMasterRepository,

    @repository(MlrMasterRepository)
    private mlrMasterRepo: MlrMasterRepository,

    @repository(ProcessStageMasterRepository)
    private processStageRepo: ProcessStageMasterRepository,

    @repository(ChemicalUsageRepository)
    private chemicalUsageRepo: ChemicalUsageRepository,

    @repository(ChemicalMasterRepository)
    private chemicalMasterRepo: ChemicalMasterRepository,

    @repository(DyeMasterRepository)
    private dyeMasterRepo: DyeMasterRepository,
  ) { }

  /**
   * Main entry point: resolve lab, fetch stages in order,
   * compute costs, return structured response.
   */
  async calculate(request: RateCalculatorRequest): Promise<RateCalculatorResponse> {
    const { customer_id, color_name, mlr_id, weight = 1 } = request as any;

    // ─── Step 1: Resolve mlr_id ───────────────────────────────────────
    let resolvedMlrId: number;
    let resolvedColorName: string | undefined;

    if (mlr_id != null) {
      // Use provided mlr_id directly
      resolvedMlrId = mlr_id;
    } else if (color_name) {
      // Find color by name (case-insensitive)
      const [colorRecord] = await this.colorMasterRepo.find({
        where: { colorName: color_name } as object,
        limit: 1,
      });

      if (!colorRecord) {
        throw new Error(`Color "${color_name}" not found in ColorMaster.`);
      }

      // Find testing matched to color? We could enforce unique color to MLR.
      // But the spec says 'choose color -> auto gen MLR'.
      const [mlrRecord] = await this.mlrMasterRepo.find({
        where: { colorMasterId: colorRecord.colorMasterId } as object,
        limit: 1,
        order: ['id DESC']
      });

      if (!mlrRecord) {
        throw new Error(
          `No MlrMaster entry mapped to color "${color_name}" (color_master_id=${colorRecord.colorMasterId}).`,
        );
      }

      resolvedMlrId = mlrRecord.id!;
      resolvedColorName = colorRecord.colorName;
    } else {
      throw new Error('Either color_name or mlr_id must be provided.');
    }

    // Fetch lab details for response metadata
    const mlrRecord = await this.mlrMasterRepo.findById(resolvedMlrId);
    if (!mlrRecord) {
      throw new Error(`MlrMaster with id=${resolvedMlrId} not found.`);
    }

    // ─── Step 2: Fetch chemical usages for the given lab ─────────────
    console.log(`RateCalculator: Fetching usages for MLR ID: ${resolvedMlrId}`);
    const allUsageRows = await this.chemicalUsageRepo.find({
      where: { mlrId: Number(resolvedMlrId) } as object,
    });
    console.log(`RateCalculator: Found ${allUsageRows.length} usage rows for MLR ID ${resolvedMlrId}`);

    // Extract unique stage IDs from the usage rows
    const uniqueStageIds = [...new Set(allUsageRows.map(u => Number(u.stageId)))];

    // ─── Step 3: Fetch process stages ─────────────
    const stages = uniqueStageIds.length > 0 
      ? await this.processStageRepo.find({
          where: { stageId: { inq: uniqueStageIds } } as object,
          order: ['stageId ASC'],
        })
      : [];

    // Collect unique chemical and dye IDs
    const chemicalIds = [
      ...new Set(
        allUsageRows
          .filter(u => u.chemicalId != null)
          .map(u => u.chemicalId as number),
      ),
    ];
    const dyeIds = [
      ...new Set(
        allUsageRows
          .filter(u => u.dyeId != null)
          .map(u => u.dyeId as number),
      ),
    ];

    // Batch-fetch chemicals and dyes
    const [chemicals, dyes] = await Promise.all([
      chemicalIds.length
        ? this.chemicalMasterRepo.find({
          where: { chemicalId: { inq: chemicalIds } } as object,
        })
        : Promise.resolve([]),
      dyeIds.length
        ? this.dyeMasterRepo.find({
          where: { dyeId: { inq: dyeIds } } as object,
        })
        : Promise.resolve([]),
    ]);

    // Build lookup maps for O(1) access
    const chemicalMap = new Map(chemicals.map(c => [c.chemicalId as number, c]));
    const dyeMap = new Map(dyes.map(d => [d.dyeId as number, d]));

    // Group usage rows by stageId
    const usageByStage = new Map<number, typeof allUsageRows>();
    for (const row of allUsageRows) {
      const list = usageByStage.get(row.stageId) ?? [];
      list.push(row);
      usageByStage.set(row.stageId, list);
    }

    // ─── Step 5 & 6: Build stage breakdowns ──────────────────────────────────
    let totalChemicalCost = 0;
    let totalDyeCost = 0;

    const stageBreakdowns: StageBreakdown[] = [];

    for (const stage of stages) {
      const usageRows = usageByStage.get(stage.stageId!) ?? [];
      const items: StageItem[] = [];
      let stageChemicalCost = 0;
      let stageDyeCost = 0;

      for (const usage of usageRows) {
        // Skip rows where both chemical_id and dye_id are null
        if (usage.chemicalId == null && usage.dyeId == null) {
          continue;
        }

        let itemName: string;
        let baseRate: number;
        let itemType: 'chemical' | 'dye';

        if (usage.chemicalId != null) {
          const chemical = chemicalMap.get(usage.chemicalId);
          if (!chemical) continue; // safety guard
          itemName = chemical.chemicalName;
          baseRate = Number(chemical.baseRate);
          itemType = 'chemical';
        } else {
          const dye = dyeMap.get(usage.dyeId!);
          if (!dye) continue; // safety guard
          itemName = dye.dyeName;
          baseRate = Number(dye.baseRate);
          itemType = 'dye';
        }

        // Use explicit quantity if provided, else compute from percentage & weight
        let quantity = 0;
        const percentage = Number(usage.percentage);
        if (usage.quantity && Number(usage.quantity) > 0) {
          quantity = this.round2(Number(usage.quantity));
        } else {
          quantity = this.round2((percentage * weight) / 100);
        }

        const rate = this.round2(baseRate);
        const amount = this.round2(quantity * rate);

        const item: StageItem = {
          item_name: itemName,
          item_type: itemType,
          percentage,
          quantity,
          rate,
          amount,
        };

        items.push(item);

        if (itemType === 'chemical') {
          stageChemicalCost += amount;
        } else {
          stageDyeCost += amount;
        }
      }

      const stageChemCostRounded = this.round2(stageChemicalCost);
      const stageDyeCostRounded = this.round2(stageDyeCost);

      stageBreakdowns.push({
        stage_id: stage.stageId!,
        stage_name: stage.stageName,
        items,
        stage_chemical_cost: stageChemCostRounded,
        stage_dye_cost: stageDyeCostRounded,
        stage_total: this.round2(stageChemCostRounded + stageDyeCostRounded),
      });

      totalChemicalCost += stageChemicalCost;
      totalDyeCost += stageDyeCost;
    }

    // ─── Step 7: Final response ───────────────────────────────────────────────
    return {
      customer_id,
      mlr_id: resolvedMlrId,
      mlr_code: mlrRecord.mlrCode,
      color_name: resolvedColorName,
      stages: stageBreakdowns,
      total_chemical_cost: this.round2(totalChemicalCost),
      total_dye_cost: this.round2(totalDyeCost),
      grand_total: this.round2(totalChemicalCost + totalDyeCost),
    };
  }

  /** Round a number to 2 decimal places */
  private round2(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
