export type PropertyCondition = 'Excellent' | 'Good' | 'Average' | 'Fair' | 'Poor'
export type AnomalySeverity = 'Critical' | 'High' | 'Medium' | 'Low'
export type AnomalyStatus = 'Pending' | 'Under Review' | 'Resolved' | 'Dismissed'

export interface VendorConditionData {
  vendor: string
  condition: PropertyCondition
  score: number
  source_date: string
  confidence: number
  notes?: string
}

export interface AppraisalData {
  appraiser_id: string
  appraiser_name: string
  appraisal_value: number
  effective_date: string
  condition_rating: PropertyCondition
  gla: number
  above_grade_rooms: number
  bedroom_count: number
  bathroom_count: number
  garage_spaces?: number
  basement_sqft?: number
  neighborhood_rating: string
  market_conditions: string
  notes?: string
}

export interface BPOData {
  broker_id: string
  broker_name: string
  bpo_value: number
  effective_date: string
  condition: PropertyCondition
  as_is_value: number
  as_repaired_value: number
  estimated_repair_cost: number
  days_on_market_estimate: number
  notes?: string
}

export interface AVMResult {
  vendor: string
  value: number
  floor_value: number
  ceiling_value: number
  confidence_score: number
  effective_date: string
  model_version: string
  fsd: number
}

export interface AVMSummary {
  property_id: string
  avm_results: AVMResult[]
  consensus_value: number
  consensus_floor: number
  consensus_ceiling: number
  consensus_range: number
  variance_pct: number
  reconciled_value?: number
}

export interface Anomaly {
  anomaly_id: string
  property_id: string
  anomaly_type: string
  severity: AnomalySeverity
  status: AnomalyStatus
  description: string
  affected_fields: string[]
  detected_value: Record<string, unknown>
  expected_range?: Record<string, unknown>
  flagged_date: string
  analyst_notes?: string
  resolution_date?: string
}

export interface Comparable {
  comp_id: string
  address: string
  city: string
  state: string
  zip_code: string
  sale_price: number
  sale_date: string
  gla: number
  bedroom_count: number
  bathroom_count: number
  lot_size: number
  year_built: number
  condition: PropertyCondition
  distance_miles: number
  price_per_sqft: number
  adjustments: Record<string, number>
  adjusted_price: number
}

export interface Property {
  property_id: string
  address: string
  city: string
  state: string
  zip_code: string
  county: string
  msa: string
  latitude: number
  longitude: number
  year_built: number
  gla: number
  lot_size: number
  bedroom_count: number
  bathroom_count: number
  garage_spaces?: number
  basement_sqft?: number
  property_type: string
  loan_amount: number
  ltv: number
  appraisal?: AppraisalData
  bpo?: BPOData
  vendor_conditions: VendorConditionData[]
  avm_summary?: AVMSummary
  comparables: Comparable[]
  anomalies: Anomaly[]
  overall_risk_score: number
  review_priority: string
}

export interface PropertySummary {
  property_id: string
  address: string
  city: string
  state: string
  zip_code: string
  msa: string
  loan_amount: number
  ltv: number
  appraisal_value?: number
  bpo_value?: number
  avm_consensus?: number
  anomaly_count: number
  critical_anomaly_count: number
  overall_risk_score: number
  review_priority: string
}

export interface MarketData {
  msa: string
  median_home_price: number
  yoy_appreciation: number
  avg_dom: number
  list_to_sale_ratio: number
  inventory_months: number
  forecast_12m: number
  risk_index: number
}

export interface AnomalySummary {
  total: number
  by_severity: Record<AnomalySeverity, number>
  by_status: Record<AnomalyStatus, number>
  by_type: Record<string, number>
  urgent_properties: string[]
  high_priority_properties: string[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp?: string
  context?: Record<string, unknown>
}

export interface ChatResponse {
  message: string
  intent: string
  property_id?: string
  data?: Record<string, unknown>
  follow_up_suggestions: string[]
  session_id?: string
}
