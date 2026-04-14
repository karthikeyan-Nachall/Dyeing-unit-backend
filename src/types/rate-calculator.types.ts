/**
 * Request payload for the rate calculator API
 */
export interface RateCalculatorRequest {
  customer_id: number;
  color_name?: string;     // optional – use this OR lab_master_id
  lab_master_id?: number;  // optional – use this OR color_name
  quantity?: number;       // in kg (optional)
  weight?: number;         // in kg (optional, used for percentage calculation)
}

/**
 * A single line item within a process stage
 */
export interface StageItem {
  item_name: string;   // chemical_name or dye_name
  item_type: 'chemical' | 'dye';
  percentage: number;
  quantity: number;    // (percentage * weight) / 100
  rate: number;        // base_rate from ChemicalMaster or DyeMaster
  amount: number;      // quantity * rate
}

/**
 * Stage breakdown with items and subtotal
 */
export interface StageBreakdown {
  stage_id: number;
  stage_name: string;
  items: StageItem[];
  stage_chemical_cost: number;
  stage_dye_cost: number;
  stage_total: number;
}

/**
 * Full response from the rate calculator
 */
export interface RateCalculatorResponse {
  customer_id: number;
  lab_master_id: number;
  lab_name: string;
  color_name?: string;
  stages: StageBreakdown[];
  total_chemical_cost: number;
  total_dye_cost: number;
  grand_total: number;
}
