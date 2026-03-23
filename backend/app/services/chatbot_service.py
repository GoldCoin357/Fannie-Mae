"""
Chatbot service for property valuation queries.
Supports drill-down into property, comparable, and market data.
Uses Claude API when available, falls back to rule-based responses.
"""
import os
import re
from typing import List, Dict, Optional, Tuple, Any
from app.models.property import ChatMessage, ChatResponse, Property
from app.data.mock_data import MOCK_PROPERTIES, MOCK_MARKET_DATA

try:
    import anthropic
    ANTHROPIC_AVAILABLE = True
except ImportError:
    ANTHROPIC_AVAILABLE = False

INTENT_PATTERNS = {
    "property_value": [
        r"(value|worth|appraisal|avm|price|valuation)",
        r"(how much|what is the|tell me the|show me the).*(value|price|worth)",
    ],
    "property_condition": [
        r"(condition|state|quality|rating|score)",
        r"(what.*condition|how.*condition|vendor.*condition|house.*canary|redbell|zillow|mls)",
    ],
    "anomaly_review": [
        r"(anomal|flag|issue|problem|discrepan|conflict|alert|risk)",
        r"(what.*wrong|any.*issue|review.*status|pending.*review)",
    ],
    "comparable_analysis": [
        r"(comp|comparable|similar.*home|nearby.*sale|recent.*sale|sold.*near)",
        r"(what.*sold|show.*comp|list.*comp)",
    ],
    "market_data": [
        r"(market|trend|appreciation|inventory|dom|days on market|msa|area)",
        r"(how.*market|what.*market|market.*condition|area.*trend)",
    ],
    "avm_range": [
        r"(floor|ceiling|range|spread|avm model|quantarium|clear capital|collateral analytics)",
        r"(what.*floor|what.*ceiling|value.*range|model.*value)",
    ],
    "loan_risk": [
        r"(ltv|loan.to.value|risk|collateral|exposure)",
        r"(what.*ltv|how.*risky|risk.*score|loan.*amount)",
    ],
    "property_list": [
        r"(list|show all|all propert|which propert|properties)",
        r"(show.*propert|list.*propert|all.*loan)",
    ],
}


def classify_intent(message: str) -> str:
    msg_lower = message.lower()
    for intent, patterns in INTENT_PATTERNS.items():
        for pattern in patterns:
            if re.search(pattern, msg_lower):
                return intent
    return "general"


def extract_property_id(message: str, properties: List[Property]) -> Optional[str]:
    """Try to extract a property ID or address reference from user message."""
    msg_upper = message.upper()
    for prop in properties:
        if prop.property_id.upper() in msg_upper:
            return prop.property_id
        if prop.address.lower() in message.lower():
            return prop.property_id
        # Partial address match
        street_parts = prop.address.lower().split()
        if len(street_parts) >= 2 and all(p in message.lower() for p in street_parts[:2]):
            return prop.property_id
    return None


def get_property_context(property_id: str) -> Optional[Dict[str, Any]]:
    """Build context dict for a specific property."""
    prop = next((p for p in MOCK_PROPERTIES if p.property_id == property_id), None)
    if not prop:
        return None
    return {
        "property_id": prop.property_id,
        "address": prop.address,
        "city": prop.city,
        "state": prop.state,
        "appraisal_value": prop.appraisal.appraisal_value if prop.appraisal else None,
        "bpo_value": prop.bpo.bpo_value if prop.bpo else None,
        "avm_consensus": prop.avm_summary.consensus_value if prop.avm_summary else None,
        "avm_floor": prop.avm_summary.consensus_floor if prop.avm_summary else None,
        "avm_ceiling": prop.avm_summary.consensus_ceiling if prop.avm_summary else None,
        "condition_appraisal": prop.appraisal.condition_rating.value if prop.appraisal else None,
        "vendor_conditions": [{
            "vendor": v.vendor, "condition": v.condition.value, "score": v.score
        } for v in prop.vendor_conditions],
        "anomaly_count": len(prop.anomalies),
        "anomalies": [{"type": a.anomaly_type, "severity": a.severity.value, "description": a.description}
                      for a in prop.anomalies],
        "risk_score": prop.overall_risk_score,
        "review_priority": prop.review_priority,
        "ltv": prop.ltv,
        "loan_amount": prop.loan_amount,
        "comparables": [{
            "address": c.address, "sale_price": c.sale_price, "adjusted_price": c.adjusted_price,
            "sale_date": c.sale_date.isoformat(), "gla": c.gla, "condition": c.condition.value
        } for c in prop.comparables],
        "msa": prop.msa,
    }


def rule_based_response(intent: str, message: str, property_id: Optional[str]) -> Tuple[str, List[str]]:
    """Fallback rule-based response generator."""
    prop_ctx = get_property_context(property_id) if property_id else None

    if intent == "property_list":
        lines = ["Here are the properties currently under review:\n"]
        for p in MOCK_PROPERTIES:
            lines.append(
                f"**{p.property_id}** — {p.address}, {p.city}, {p.state} | "
                f"Priority: {p.review_priority} | Risk Score: {p.overall_risk_score:.0f} | "
                f"Anomalies: {len(p.anomalies)}"
            )
        suggestions = ["Show me properties with critical anomalies", "What is the highest risk property?"]
        return "\n".join(lines), suggestions

    if not prop_ctx:
        # Generic guidance
        prop_list = ", ".join([p.property_id for p in MOCK_PROPERTIES])
        suggestions = [
            "Show me all properties",
            "Which properties have anomalies?",
            f"Tell me about {MOCK_PROPERTIES[0].property_id}"
        ]
        return (
            f"I can help you analyze properties. Available property IDs: {prop_list}. "
            f"You can ask about a specific property's value, condition, AVM range, comparables, or anomalies.",
            suggestions
        )

    if intent == "property_value":
        appraisal = prop_ctx.get("appraisal_value")
        bpo = prop_ctx.get("bpo_value")
        avm = prop_ctx.get("avm_consensus")
        divergence = None
        if appraisal and bpo:
            divergence = abs(appraisal - bpo) / bpo * 100
        response = (
            f"**Value Summary for {prop_ctx['property_id']} — {prop_ctx['address']}**\n\n"
            f"- Appraisal Value: **${appraisal:,.0f}**\n"
            f"- BPO Value: **${bpo:,.0f}**\n"
            f"- AVM Consensus: **${avm:,.0f}**\n"
            f"- AVM Range: ${prop_ctx['avm_floor']:,.0f} — ${prop_ctx['avm_ceiling']:,.0f}\n"
        )
        if divergence:
            response += f"\n⚠️ Appraisal-BPO divergence: **{divergence:.1f}%**"
        suggestions = ["Show AVM model details", "Show anomalies for this property", "What are the comparables?"]
        return response, suggestions

    elif intent == "avm_range":
        results = next((p.avm_summary.avm_results for p in MOCK_PROPERTIES
                        if p.property_id == property_id), [])
        lines = [f"**AVM Model Values for {prop_ctx['property_id']}**\n"]
        for r in results:
            lines.append(
                f"- **{r.vendor}**: ${r.value:,.0f} "
                f"(Floor: ${r.floor_value:,.0f} | Ceiling: ${r.ceiling_value:,.0f} | "
                f"Confidence: {r.confidence_score * 100:.0f}% | FSD: {r.fsd * 100:.1f}%)"
            )
        lines.append(f"\n**Consensus**: ${prop_ctx['avm_consensus']:,.0f} "
                     f"(Range: ${prop_ctx['avm_floor']:,.0f} – ${prop_ctx['avm_ceiling']:,.0f})")
        suggestions = ["Compare to appraisal", "Show anomalies", "What are the comparables?"]
        return "\n".join(lines), suggestions

    elif intent == "property_condition":
        lines = [f"**Condition Ratings for {prop_ctx['property_id']}**\n"]
        lines.append(f"- Appraiser: **{prop_ctx['condition_appraisal']}**")
        for v in prop_ctx["vendor_conditions"]:
            lines.append(f"- {v['vendor']}: **{v['condition']}** (Score: {v['score']:.0f}/100)")
        suggestions = ["Are there condition anomalies?", "What are the AVM values?"]
        return "\n".join(lines), suggestions

    elif intent == "anomaly_review":
        if not prop_ctx["anomalies"]:
            return f"No active anomalies flagged for {prop_ctx['property_id']}.", ["Show property values", "Show comparables"]
        lines = [f"**Anomalies for {prop_ctx['property_id']}** ({len(prop_ctx['anomalies'])} flagged)\n"]
        for a in prop_ctx["anomalies"]:
            lines.append(f"🔴 **{a['type']}** [{a['severity']}]\n  {a['description']}\n")
        suggestions = ["Show AVM range", "Explain the condition conflict", "What are the BPO notes?"]
        return "\n".join(lines), suggestions

    elif intent == "comparable_analysis":
        comps = prop_ctx["comparables"]
        if not comps:
            return "No comparable sales data available for this property.", []
        lines = [f"**Comparable Sales for {prop_ctx['property_id']}**\n"]
        for c in comps:
            lines.append(
                f"- **{c['address']}**: Sold ${c['sale_price']:,.0f} on {c['sale_date']} "
                f"({c['gla']:,} sqft, {c['condition']} condition) → "
                f"Adjusted: **${c['adjusted_price']:,.0f}**"
            )
        suggestions = ["How do comps compare to the appraisal?", "Show AVM range", "Show anomalies"]
        return "\n".join(lines), suggestions

    elif intent == "market_data":
        msa = prop_ctx.get("msa")
        market = MOCK_MARKET_DATA.get(msa, {})
        if not market:
            return f"No market data available for {msa}.", []
        response = (
            f"**Market Data — {msa}**\n\n"
            f"- Median Home Price: **${market['median_home_price']:,}**\n"
            f"- YoY Appreciation: **{market['yoy_appreciation']:+.1f}%**\n"
            f"- Avg Days on Market: **{market['avg_dom']} days**\n"
            f"- List-to-Sale Ratio: **{market['list_to_sale_ratio']:.2f}**\n"
            f"- Inventory: **{market['inventory_months']:.1f} months**\n"
            f"- 12-Month Forecast: **{market['forecast_12m']:+.1f}%**\n"
            f"- Market Risk Index: **{market['risk_index']:.1f}/100**"
        )
        suggestions = ["How does this affect the collateral?", "Show comparables", "Show property values"]
        return response, suggestions

    elif intent == "loan_risk":
        response = (
            f"**Risk Profile for {prop_ctx['property_id']}**\n\n"
            f"- Loan Amount: **${prop_ctx['loan_amount']:,.0f}**\n"
            f"- LTV: **{prop_ctx['ltv'] * 100:.1f}%**\n"
            f"- Overall Risk Score: **{prop_ctx['risk_score']:.1f}/100**\n"
            f"- Review Priority: **{prop_ctx['review_priority']}**\n"
            f"- Active Anomalies: **{prop_ctx['anomaly_count']}**"
        )
        suggestions = ["Show anomalies", "Show AVM range", "Explain the risk factors"]
        return response, suggestions

    return (
        f"I can provide details on property values, conditions, AVM ranges, comparables, "
        f"market data, and anomalies for {prop_ctx['property_id']}. What would you like to know?",
        ["Show property values", "Show anomalies", "Show AVM range", "Show comparables"]
    )


async def get_claude_response(
    message: str,
    history: List[ChatMessage],
    property_id: Optional[str],
    intent: str
) -> str:
    """Get response from Claude API with property context."""
    if not ANTHROPIC_AVAILABLE:
        return None

    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key or api_key == "your_anthropic_api_key_here":
        return None

    try:
        client = anthropic.Anthropic(api_key=api_key)

        # Build system prompt with property context
        prop_ctx = get_property_context(property_id) if property_id else None
        market_ctx = None
        if prop_ctx:
            market_ctx = MOCK_MARKET_DATA.get(prop_ctx.get("msa"), {})

        system_prompt = """You are an expert property valuation analyst assistant for Fannie Mae's collateral risk team.
You help analysts review mortgage loan files, detect anomalies, and assess property values.

Your expertise includes:
- Appraisal review and UAD compliance
- AVM (Automated Valuation Model) interpretation
- BPO (Broker Price Opinion) analysis
- Property condition assessment from multiple data sources
- Comparable sales analysis (comps)
- Market trend analysis
- Anomaly detection in valuation data

Be precise, professional, and data-driven. Cite specific numbers when available.
Flag any concerns clearly. Suggest follow-up actions when anomalies are found.
"""
        if prop_ctx:
            system_prompt += f"\n\nCurrent Property Context:\n{str(prop_ctx)}"
        if market_ctx:
            system_prompt += f"\n\nMarket Data:\n{str(market_ctx)}"

        messages = []
        for msg in history[-6:]:  # Last 6 messages for context
            messages.append({"role": msg.role, "content": msg.content})
        messages.append({"role": "user", "content": message})

        response = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=system_prompt,
            messages=messages
        )
        return response.content[0].text
    except Exception:
        return None


async def process_chat(
    message: str,
    history: List[ChatMessage],
    property_id: Optional[str],
    session_id: Optional[str] = None
) -> ChatResponse:
    """Main chat processing pipeline."""
    # Resolve property context
    resolved_property_id = property_id
    if not resolved_property_id:
        resolved_property_id = extract_property_id(message, MOCK_PROPERTIES)

    intent = classify_intent(message)

    # Try Claude first
    ai_response = await get_claude_response(message, history, resolved_property_id, intent)

    if ai_response:
        # Generate follow-up suggestions based on intent
        suggestions_map = {
            "property_value": ["Show AVM model breakdown", "Compare to comparables", "Show anomalies"],
            "anomaly_review": ["Show AVM range", "What is the condition conflict?", "Show BPO details"],
            "comparable_analysis": ["How do comps support the value?", "Show market trends"],
            "market_data": ["How does this affect collateral risk?", "Show comparables"],
            "avm_range": ["Compare to appraisal", "What's the confidence level?"],
        }
        suggestions = suggestions_map.get(intent, ["Show all properties", "Show anomaly summary"])
        return ChatResponse(
            message=ai_response,
            intent=intent,
            property_id=resolved_property_id,
            session_id=session_id,
            follow_up_suggestions=suggestions
        )

    # Fallback to rule-based
    response_text, suggestions = rule_based_response(intent, message, resolved_property_id)
    prop_data = get_property_context(resolved_property_id) if resolved_property_id else None

    return ChatResponse(
        message=response_text,
        intent=intent,
        property_id=resolved_property_id,
        data=prop_data,
        follow_up_suggestions=suggestions,
        session_id=session_id
    )
