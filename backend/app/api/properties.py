from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from app.data.mock_data import MOCK_PROPERTIES, MOCK_MARKET_DATA
from app.models.property import Property, AnalystReviewRequest, AnomalyStatus
from app.services.anomaly_service import get_anomaly_summary

router = APIRouter(prefix="/properties", tags=["Properties"])


@router.get("/", response_model=List[dict])
async def list_properties(
    priority: Optional[str] = Query(None, description="Filter by review priority"),
    min_risk: Optional[float] = Query(None, description="Minimum risk score"),
):
    props = MOCK_PROPERTIES
    if priority:
        props = [p for p in props if p.review_priority.lower() == priority.lower()]
    if min_risk is not None:
        props = [p for p in props if p.overall_risk_score >= min_risk]

    return [
        {
            "property_id": p.property_id,
            "address": p.address,
            "city": p.city,
            "state": p.state,
            "zip_code": p.zip_code,
            "msa": p.msa,
            "loan_amount": p.loan_amount,
            "ltv": p.ltv,
            "appraisal_value": p.appraisal.appraisal_value if p.appraisal else None,
            "bpo_value": p.bpo.bpo_value if p.bpo else None,
            "avm_consensus": p.avm_summary.consensus_value if p.avm_summary else None,
            "anomaly_count": len(p.anomalies),
            "critical_anomaly_count": len([a for a in p.anomalies if a.severity.value == "Critical"]),
            "overall_risk_score": p.overall_risk_score,
            "review_priority": p.review_priority,
        }
        for p in props
    ]


@router.get("/anomaly-summary")
async def get_anomaly_summary_endpoint():
    return get_anomaly_summary(MOCK_PROPERTIES)


@router.get("/{property_id}", response_model=Property)
async def get_property(property_id: str):
    prop = next((p for p in MOCK_PROPERTIES if p.property_id == property_id), None)
    if not prop:
        raise HTTPException(status_code=404, detail=f"Property {property_id} not found")
    return prop


@router.get("/{property_id}/market")
async def get_property_market(property_id: str):
    prop = next((p for p in MOCK_PROPERTIES if p.property_id == property_id), None)
    if not prop:
        raise HTTPException(status_code=404, detail=f"Property {property_id} not found")
    market = MOCK_MARKET_DATA.get(prop.msa)
    if not market:
        raise HTTPException(status_code=404, detail=f"No market data for {prop.msa}")
    return market


@router.patch("/{property_id}/anomalies/{anomaly_id}")
async def update_anomaly(property_id: str, anomaly_id: str, review: AnalystReviewRequest):
    prop = next((p for p in MOCK_PROPERTIES if p.property_id == property_id), None)
    if not prop:
        raise HTTPException(status_code=404, detail=f"Property {property_id} not found")

    anomaly = next((a for a in prop.anomalies if a.anomaly_id == anomaly_id), None)
    if not anomaly:
        raise HTTPException(status_code=404, detail=f"Anomaly {anomaly_id} not found")

    anomaly.status = review.status
    anomaly.analyst_notes = review.analyst_notes
    if review.status in [AnomalyStatus.RESOLVED, AnomalyStatus.DISMISSED]:
        from datetime import date
        anomaly.resolution_date = date.today()

    return {"message": "Anomaly updated", "anomaly": anomaly}
