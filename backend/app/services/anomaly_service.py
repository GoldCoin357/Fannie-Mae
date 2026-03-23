"""
Anomaly detection service for property valuation data.
Flags discrepancies between appraisals, BPOs, AVMs, and vendor condition data.
"""
from typing import List, Dict, Optional, Tuple
from app.models.property import (
    Property, Anomaly, AnomalySeverity, AnomalyStatus,
    PropertyCondition, VendorConditionData
)
from datetime import date
import uuid

CONDITION_ORDER = {
    PropertyCondition.EXCELLENT: 5,
    PropertyCondition.GOOD: 4,
    PropertyCondition.AVERAGE: 3,
    PropertyCondition.FAIR: 2,
    PropertyCondition.POOR: 1,
}

THRESHOLDS = {
    "appraisal_bpo_divergence_critical": 0.20,   # 20% -> Critical
    "appraisal_bpo_divergence_high": 0.15,        # 15% -> High
    "appraisal_bpo_divergence_medium": 0.10,      # 10% -> Medium
    "appraisal_avm_above_ceiling_high": 0.05,     # 5% above AVM ceiling -> High
    "appraisal_avm_above_ceiling_medium": 0.02,   # 2% above AVM ceiling -> Medium
    "avm_variance_high": 0.10,                    # 10% variance across AVM models -> High
    "avm_variance_medium": 0.05,                  # 5% variance -> Medium
    "condition_conflict_steps": 2,                # >=2 step gap between ratings -> High
    "ltv_condition_threshold": 0.80,              # LTV over 80% with Average/Fair condition
}


def detect_anomalies(prop: Property) -> List[Anomaly]:
    """Run all anomaly detection checks on a property and return flagged anomalies."""
    anomalies = []

    if prop.appraisal and prop.bpo:
        anomaly = _check_appraisal_bpo_divergence(prop)
        if anomaly:
            anomalies.append(anomaly)

    if prop.appraisal and prop.avm_summary:
        anomaly = _check_appraisal_vs_avm(prop)
        if anomaly:
            anomalies.append(anomaly)

    if prop.avm_summary and len(prop.avm_summary.avm_results) >= 2:
        anomaly = _check_avm_variance(prop)
        if anomaly:
            anomalies.append(anomaly)

    if prop.appraisal and prop.bpo and prop.vendor_conditions:
        anomaly = _check_condition_conflict(prop)
        if anomaly:
            anomalies.append(anomaly)

    if prop.ltv and prop.vendor_conditions:
        anomaly = _check_ltv_condition_risk(prop)
        if anomaly:
            anomalies.append(anomaly)

    return anomalies


def _check_appraisal_bpo_divergence(prop: Property) -> Optional[Anomaly]:
    appraisal_val = prop.appraisal.appraisal_value
    bpo_val = prop.bpo.bpo_value
    divergence = abs(appraisal_val - bpo_val) / bpo_val

    if divergence >= THRESHOLDS["appraisal_bpo_divergence_critical"]:
        severity = AnomalySeverity.CRITICAL
    elif divergence >= THRESHOLDS["appraisal_bpo_divergence_high"]:
        severity = AnomalySeverity.HIGH
    elif divergence >= THRESHOLDS["appraisal_bpo_divergence_medium"]:
        severity = AnomalySeverity.MEDIUM
    else:
        return None

    direction = "exceeds" if appraisal_val > bpo_val else "is below"
    return Anomaly(
        anomaly_id=f"ANO-{prop.property_id}-APPRAISE-BPO-{str(uuid.uuid4())[:6].upper()}",
        property_id=prop.property_id,
        anomaly_type="Appraisal-BPO Value Divergence",
        severity=severity,
        status=AnomalyStatus.PENDING,
        description=(
            f"Appraisal value (${appraisal_val:,.0f}) {direction} BPO value "
            f"(${bpo_val:,.0f}) by ${abs(appraisal_val - bpo_val):,.0f} "
            f"({divergence * 100:.1f}%). Threshold: {THRESHOLDS['appraisal_bpo_divergence_medium'] * 100:.0f}%."
        ),
        affected_fields=["appraisal.appraisal_value", "bpo.bpo_value"],
        detected_value={"appraisal": appraisal_val, "bpo": bpo_val, "divergence_pct": round(divergence * 100, 2)},
        expected_range={"max_divergence_pct": THRESHOLDS["appraisal_bpo_divergence_medium"] * 100},
        flagged_date=date.today(),
    )


def _check_appraisal_vs_avm(prop: Property) -> Optional[Anomaly]:
    appraisal_val = prop.appraisal.appraisal_value
    ceiling = prop.avm_summary.consensus_ceiling
    consensus = prop.avm_summary.consensus_value

    if appraisal_val <= ceiling:
        return None

    overage_pct = (appraisal_val - ceiling) / ceiling

    if overage_pct >= THRESHOLDS["appraisal_avm_above_ceiling_high"]:
        severity = AnomalySeverity.HIGH
    else:
        severity = AnomalySeverity.MEDIUM

    return Anomaly(
        anomaly_id=f"ANO-{prop.property_id}-AVM-{str(uuid.uuid4())[:6].upper()}",
        property_id=prop.property_id,
        anomaly_type="Appraisal Above AVM Ceiling",
        severity=severity,
        status=AnomalyStatus.PENDING,
        description=(
            f"Appraisal value (${appraisal_val:,.0f}) exceeds AVM consensus ceiling "
            f"(${ceiling:,.0f}) by ${appraisal_val - ceiling:,.0f} ({overage_pct * 100:.1f}%). "
            f"AVM consensus: ${consensus:,.0f}."
        ),
        affected_fields=["appraisal.appraisal_value", "avm_summary.consensus_ceiling"],
        detected_value={"appraisal": appraisal_val, "avm_ceiling": ceiling, "overage_pct": round(overage_pct * 100, 2)},
        expected_range={"floor": prop.avm_summary.consensus_floor, "ceiling": ceiling},
        flagged_date=date.today(),
    )


def _check_avm_variance(prop: Property) -> Optional[Anomaly]:
    values = [r.value for r in prop.avm_summary.avm_results]
    if not values:
        return None

    min_val, max_val = min(values), max(values)
    variance_pct = (max_val - min_val) / min_val

    if variance_pct >= THRESHOLDS["avm_variance_high"]:
        severity = AnomalySeverity.HIGH
    elif variance_pct >= THRESHOLDS["avm_variance_medium"]:
        severity = AnomalySeverity.MEDIUM
    else:
        return None

    vendor_values = {r.vendor: r.value for r in prop.avm_summary.avm_results}
    return Anomaly(
        anomaly_id=f"ANO-{prop.property_id}-AVMVAR-{str(uuid.uuid4())[:6].upper()}",
        property_id=prop.property_id,
        anomaly_type="High AVM Model Variance",
        severity=severity,
        status=AnomalyStatus.PENDING,
        description=(
            f"AVM models show {variance_pct * 100:.1f}% variance across vendors "
            f"(range: ${min_val:,.0f} - ${max_val:,.0f}). "
            f"High variance reduces AVM reliability for collateral assessment."
        ),
        affected_fields=["avm_summary.avm_results"],
        detected_value={"vendor_values": vendor_values, "variance_pct": round(variance_pct * 100, 2)},
        expected_range={"max_variance_pct": THRESHOLDS["avm_variance_medium"] * 100},
        flagged_date=date.today(),
    )


def _check_condition_conflict(prop: Property) -> Optional[Anomaly]:
    appraisal_score = CONDITION_ORDER.get(prop.appraisal.condition_rating, 3)
    bpo_score = CONDITION_ORDER.get(prop.bpo.condition, 3)
    vendor_scores = [CONDITION_ORDER.get(v.condition, 3) for v in prop.vendor_conditions]

    # Majority vendor consensus
    from collections import Counter
    vendor_conditions = [v.condition for v in prop.vendor_conditions]
    vendor_consensus = Counter(c.value for c in vendor_conditions).most_common(1)[0][0]
    vendor_consensus_score = CONDITION_ORDER.get(PropertyCondition(vendor_consensus), 3)

    max_gap = max(
        abs(appraisal_score - bpo_score),
        abs(appraisal_score - vendor_consensus_score),
    )

    if max_gap < THRESHOLDS["condition_conflict_steps"]:
        return None

    severity = AnomalySeverity.HIGH if max_gap >= 2 else AnomalySeverity.MEDIUM
    return Anomaly(
        anomaly_id=f"ANO-{prop.property_id}-COND-{str(uuid.uuid4())[:6].upper()}",
        property_id=prop.property_id,
        anomaly_type="Condition Rating Conflict",
        severity=severity,
        status=AnomalyStatus.PENDING,
        description=(
            f"Condition rating conflict: Appraiser rated '{prop.appraisal.condition_rating.value}', "
            f"BPO rated '{prop.bpo.condition.value}', "
            f"vendor consensus is '{vendor_consensus}'. "
            f"Gap of {max_gap} condition steps detected."
        ),
        affected_fields=["appraisal.condition_rating", "bpo.condition", "vendor_conditions"],
        detected_value={
            "appraisal_condition": prop.appraisal.condition_rating.value,
            "bpo_condition": prop.bpo.condition.value,
            "vendor_consensus": vendor_consensus,
            "gap_steps": max_gap
        },
        flagged_date=date.today(),
    )


def _check_ltv_condition_risk(prop: Property) -> Optional[Anomaly]:
    if prop.ltv <= THRESHOLDS["ltv_condition_threshold"]:
        return None

    bad_conditions = {PropertyCondition.FAIR, PropertyCondition.POOR}
    at_risk_vendors = [v for v in prop.vendor_conditions if v.condition in bad_conditions]

    if len(at_risk_vendors) < 2:
        return None

    severity = AnomalySeverity.HIGH if prop.ltv > 0.85 else AnomalySeverity.MEDIUM
    return Anomaly(
        anomaly_id=f"ANO-{prop.property_id}-LTVCOND-{str(uuid.uuid4())[:6].upper()}",
        property_id=prop.property_id,
        anomaly_type="High LTV with Adverse Condition",
        severity=severity,
        status=AnomalyStatus.PENDING,
        description=(
            f"LTV of {prop.ltv * 100:.1f}% exceeds threshold ({THRESHOLDS['ltv_condition_threshold'] * 100:.0f}%) "
            f"while {len(at_risk_vendors)} of {len(prop.vendor_conditions)} vendor sources "
            f"report Fair or Poor condition. Elevated collateral risk."
        ),
        affected_fields=["ltv", "vendor_conditions"],
        detected_value={"ltv": prop.ltv, "adverse_vendor_count": len(at_risk_vendors)},
        expected_range={"max_ltv_for_adverse_condition": THRESHOLDS["ltv_condition_threshold"]},
        flagged_date=date.today(),
    )


def get_anomaly_summary(properties: List[Property]) -> Dict:
    all_anomalies = [a for p in properties for a in p.anomalies]
    return {
        "total": len(all_anomalies),
        "by_severity": {
            "Critical": len([a for a in all_anomalies if a.severity == AnomalySeverity.CRITICAL]),
            "High": len([a for a in all_anomalies if a.severity == AnomalySeverity.HIGH]),
            "Medium": len([a for a in all_anomalies if a.severity == AnomalySeverity.MEDIUM]),
            "Low": len([a for a in all_anomalies if a.severity == AnomalySeverity.LOW]),
        },
        "by_status": {
            "Pending": len([a for a in all_anomalies if a.status == AnomalyStatus.PENDING]),
            "Under Review": len([a for a in all_anomalies if a.status == AnomalyStatus.UNDER_REVIEW]),
            "Resolved": len([a for a in all_anomalies if a.status == AnomalyStatus.RESOLVED]),
            "Dismissed": len([a for a in all_anomalies if a.status == AnomalyStatus.DISMISSED]),
        },
        "by_type": _count_by_type(all_anomalies),
        "urgent_properties": [p.property_id for p in properties if p.review_priority == "Urgent"],
        "high_priority_properties": [p.property_id for p in properties if p.review_priority == "High"],
    }


def _count_by_type(anomalies: List[Anomaly]) -> Dict[str, int]:
    counts = {}
    for a in anomalies:
        counts[a.anomaly_type] = counts.get(a.anomaly_type, 0) + 1
    return counts
