from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum
from datetime import date


class PropertyCondition(str, Enum):
    EXCELLENT = "Excellent"
    GOOD = "Good"
    AVERAGE = "Average"
    FAIR = "Fair"
    POOR = "Poor"


class AnomalySeverity(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class AnomalyStatus(str, Enum):
    PENDING = "Pending"
    UNDER_REVIEW = "Under Review"
    RESOLVED = "Resolved"
    DISMISSED = "Dismissed"


class VendorConditionData(BaseModel):
    vendor: str
    condition: PropertyCondition
    score: float  # 0-100
    source_date: date
    confidence: float  # 0-1
    notes: Optional[str] = None


class AppraisalData(BaseModel):
    appraiser_id: str
    appraiser_name: str
    appraisal_value: float
    effective_date: date
    condition_rating: PropertyCondition
    gla: int  # gross living area sq ft
    above_grade_rooms: int
    bedroom_count: int
    bathroom_count: float
    basement_sqft: Optional[int] = None
    garage_spaces: Optional[int] = None
    neighborhood_rating: str
    market_conditions: str
    notes: Optional[str] = None


class BPOData(BaseModel):
    broker_id: str
    broker_name: str
    bpo_value: float
    effective_date: date
    condition: PropertyCondition
    as_is_value: float
    as_repaired_value: float
    estimated_repair_cost: float
    days_on_market_estimate: int
    notes: Optional[str] = None


class AVMResult(BaseModel):
    vendor: str
    value: float
    floor_value: float
    ceiling_value: float
    confidence_score: float
    effective_date: date
    model_version: str
    fsd: float  # forecast standard deviation


class AVMSummary(BaseModel):
    property_id: str
    avm_results: List[AVMResult]
    consensus_value: float
    consensus_floor: float
    consensus_ceiling: float
    consensus_range: float
    variance_pct: float
    reconciled_value: Optional[float] = None


class Anomaly(BaseModel):
    anomaly_id: str
    property_id: str
    anomaly_type: str
    severity: AnomalySeverity
    status: AnomalyStatus
    description: str
    affected_fields: List[str]
    detected_value: Any
    expected_range: Optional[Dict[str, Any]] = None
    flagged_date: date
    analyst_notes: Optional[str] = None
    resolution_date: Optional[date] = None


class Comparable(BaseModel):
    comp_id: str
    address: str
    city: str
    state: str
    zip_code: str
    sale_price: float
    sale_date: date
    gla: int
    bedroom_count: int
    bathroom_count: float
    lot_size: int
    year_built: int
    condition: PropertyCondition
    distance_miles: float
    price_per_sqft: float
    adjustments: Dict[str, float] = {}
    adjusted_price: float


class Property(BaseModel):
    property_id: str
    address: str
    city: str
    state: str
    zip_code: str
    county: str
    msa: str
    latitude: float
    longitude: float
    year_built: int
    gla: int
    lot_size: int
    bedroom_count: int
    bathroom_count: float
    garage_spaces: Optional[int] = None
    basement_sqft: Optional[int] = None
    property_type: str
    loan_amount: float
    ltv: float
    appraisal: Optional[AppraisalData] = None
    bpo: Optional[BPOData] = None
    vendor_conditions: List[VendorConditionData] = []
    avm_summary: Optional[AVMSummary] = None
    comparables: List[Comparable] = []
    anomalies: List[Anomaly] = []
    overall_risk_score: float = 0.0
    review_priority: str = "Normal"


class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    timestamp: Optional[str] = None
    context: Optional[Dict[str, Any]] = None


class ChatRequest(BaseModel):
    message: str
    property_id: Optional[str] = None
    conversation_history: List[ChatMessage] = []
    session_id: Optional[str] = None


class ChatResponse(BaseModel):
    message: str
    intent: str
    property_id: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    follow_up_suggestions: List[str] = []
    session_id: Optional[str] = None


class AnalystReviewRequest(BaseModel):
    anomaly_id: str
    status: AnomalyStatus
    analyst_notes: str
    analyst_id: str
