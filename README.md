# Fannie Mae Property Valuation Intelligence

An AI-powered platform for collateral risk review, anomaly detection, and valuation analysis.

## Features

- **Anomaly Detection** — Automatically flags discrepancies between appraisals, BPOs, AVMs, and vendor condition data
- **Vendor Alignment** — Side-by-side comparison of HouseCanary, RedBell, MLS, and Zillow property condition ratings
- **AVM Analysis** — Floor/ceiling/range guidance from Quantarium, HouseCanary, ClearCapital, and Collateral Analytics
- **AI Chatbot** — Drill-down chatbot for property, comparable, and market questions (powered by Claude)
- **Analyst Workflow** — Review, annotate, and resolve anomalies with full audit trail

## Quick Start

### With Docker Compose

```bash
cp backend/.env.example backend/.env
# Add your ANTHROPIC_API_KEY to .env (optional — falls back to rule-based responses)
docker-compose up
```

- Frontend: http://localhost:3000
- API Docs: http://localhost:8000/docs

### Local Development

**Backend:**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Architecture

```
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application
│   │   ├── models/property.py   # Pydantic data models
│   │   ├── api/
│   │   │   ├── properties.py    # Property & anomaly endpoints
│   │   │   ├── avm.py           # AVM analysis endpoints
│   │   │   └── chat.py          # Chatbot endpoint
│   │   ├── services/
│   │   │   ├── anomaly_service.py   # Anomaly detection engine
│   │   │   └── chatbot_service.py   # AI chatbot with intent routing
│   │   └── data/mock_data.py        # Realistic sample property data
│   └── requirements.txt
└── frontend/
    └── src/
        ├── pages/
        │   ├── Dashboard.tsx         # KPI overview, priority queue
        │   ├── PropertiesPage.tsx    # Property list with filters
        │   ├── PropertyDetailPage.tsx # Full property drill-down
        │   ├── AVMPage.tsx           # AVM range visualization
        │   └── ChatPage.tsx          # AI assistant interface
        └── services/api.ts           # API client
```

## Anomaly Detection Rules

| Anomaly Type | Threshold | Severity |
|---|---|---|
| Appraisal-BPO Divergence | ≥20% | Critical |
| Appraisal-BPO Divergence | ≥15% | High |
| Appraisal-BPO Divergence | ≥10% | Medium |
| Appraisal Above AVM Ceiling | ≥5% | High |
| Appraisal Above AVM Ceiling | ≥2% | Medium |
| AVM Model Variance | ≥10% | High |
| Condition Rating Conflict | ≥2 steps | High |
| High LTV + Adverse Condition | LTV >80% + 2+ Fair/Poor vendors | High/Medium |

## AI Chatbot Capabilities

The chatbot supports drill-down queries across these intent categories:
- `property_value` — Appraisal, BPO, AVM comparison
- `avm_range` — Floor/ceiling/range by model
- `property_condition` — Vendor condition alignment
- `anomaly_review` — Active flags and severity
- `comparable_analysis` — Comp sales and adjustments
- `market_data` — MSA trends, inventory, DOM
- `loan_risk` — LTV, risk score, exposure

When `ANTHROPIC_API_KEY` is set, the chatbot uses Claude claude-sonnet-4-6 with full property context.
Without the key, it uses deterministic rule-based responses covering all intents.
