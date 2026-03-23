from fastapi import APIRouter, HTTPException
from app.data.mock_data import MOCK_PROPERTIES

router = APIRouter(prefix="/avm", tags=["AVM"])


@router.get("/{property_id}")
async def get_avm_data(property_id: str):
    prop = next((p for p in MOCK_PROPERTIES if p.property_id == property_id), None)
    if not prop:
        raise HTTPException(status_code=404, detail=f"Property {property_id} not found")
    if not prop.avm_summary:
        raise HTTPException(status_code=404, detail="No AVM data for this property")

    summary = prop.avm_summary
    appraisal_val = prop.appraisal.appraisal_value if prop.appraisal else None

    result = {
        "property_id": property_id,
        "address": f"{prop.address}, {prop.city}, {prop.state}",
        "consensus_value": summary.consensus_value,
        "consensus_floor": summary.consensus_floor,
        "consensus_ceiling": summary.consensus_ceiling,
        "consensus_range": summary.consensus_range,
        "variance_pct": summary.variance_pct,
        "reconciled_value": summary.reconciled_value,
        "models": [
            {
                "vendor": r.vendor,
                "value": r.value,
                "floor_value": r.floor_value,
                "ceiling_value": r.ceiling_value,
                "confidence_score": r.confidence_score,
                "fsd": r.fsd,
                "effective_date": r.effective_date.isoformat(),
                "model_version": r.model_version,
            }
            for r in summary.avm_results
        ],
        "appraisal_value": appraisal_val,
        "appraisal_vs_consensus": (
            round((appraisal_val - summary.consensus_value) / summary.consensus_value * 100, 2)
            if appraisal_val else None
        ),
        "appraisal_above_ceiling": (
            appraisal_val > summary.consensus_ceiling if appraisal_val else False
        ),
    }
    return result


@router.get("/")
async def get_all_avm_summary():
    results = []
    for prop in MOCK_PROPERTIES:
        if prop.avm_summary:
            s = prop.avm_summary
            appraisal_val = prop.appraisal.appraisal_value if prop.appraisal else None
            results.append({
                "property_id": prop.property_id,
                "address": f"{prop.address}, {prop.city}, {prop.state}",
                "consensus_value": s.consensus_value,
                "consensus_floor": s.consensus_floor,
                "consensus_ceiling": s.consensus_ceiling,
                "variance_pct": s.variance_pct,
                "appraisal_value": appraisal_val,
                "appraisal_above_ceiling": appraisal_val > s.consensus_ceiling if appraisal_val else False,
            })
    return results
