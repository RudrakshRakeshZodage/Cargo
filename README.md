# CargoConnect: AI-Powered Logistics Intelligence Platform

**One Shipment. One Connected Platform. Intelligent Logistics.**

CargoConnect is a production-grade AI-powered logistics collaboration and predictive intelligence platform that unites **Exporters**, **Freight Forwarders**, **Customs Brokers**, **Transporters**, and **Consignees** in a single synchronized operational ecosystem..

---

## 🌟 Core System Architecture

### 1. Dedicated AI Intelligence Engine (`backend/ai_engine/`)

- **A. Shipment Delay Prediction Model (`delay_prediction.py`)**:
  - Algorithm: **Random Forest Classifier** (`backend/ai_engine/models/delay_model.joblib`)
  - Cross-Validation Metrics: **89.4% Accuracy**, **89.1% Precision**, **81.0% Recall**, **0.849 F1-Score**.
  - Output: Delay Probability (0–100%), 4-tier Risk Classification (Low, Medium, High, Critical), Predicted Delay Duration, Contributing Factor Weights, and Preventive Directives.

- **B. Intelligent ETA Prediction Model (`eta_prediction.py`)**:
  - Algorithm: **Random Forest Regressor** (`backend/ai_engine/models/eta_model.joblib`)
  - Evaluation: **MAE: ±3.30 Hours**, **RMSE: 4.18 Hours**, **R² Score: 0.866**.
  - Output: Continuous arrival delta, revised arrival timestamp, confidence interval (± hours), and confidence level percentage.

- **C. Anomaly Detection Engine (`anomaly_detection.py`)**:
  - Algorithm: **Isolation Forest** (`backend/ai_engine/models/anomaly_model.joblib`)
  - Detects: Telematics gaps/inactivity, milestone divergence, customs clearance stalls, and repeated document rejections.

- **D. Intelligent Document Assistant (`document_assistant.py`)**:
  - Capabilities: Semantic OCR classification, schema validation (Commercial Invoice, Bill of Lading, Packing List, Customs Declaration), missing field warnings, and weight/entity divergence checks.
  - Transparent Disclaimer: *Operational verification decision aid; not legally authoritative customs certification.*

- **E. AI Logistics Recommendation Engine (`recommendation_engine.py`)**:
  - Generates context-aware, role-targeted operational mitigation actions directly linked to database records with clickable dispatch triggers.

---

### 2. Omnipresent AI Assistant: CargoAI (`backend/routers/chat.py`)

Accessible via the floating button across every screen. Queries live SQLite database records:
- High/critical risk consignments.
- Delay likelihoods and estimated schedule slippages.
- Pending customs clearances and rejected documents.
- Target shipment lookups (e.g. *"What is the predicted ETA of CG-2026-001?"*).
- Overdue tasks and daily operational priorities.

---

## End-to-End Scenario (`CG-2026-001`)

Click **Walkthrough Tour** in the sidebar to step through the complete multi-stakeholder workflow:

1. **Exporter** creates booking `CG-2026-001` (Shanghai, CN -> Rotterdam, NL).
2. **Freight Forwarder** confirms vessel allocation aboard *CSCL Globe*.
3. **Customs Broker** lodges Commercial Invoice and Bill of Lading.
4. **Document Assistant** flags missing Incoterms and a 300 kg weight delta.
5. **Customs Broker** approves the reconciled compliance document.
6. **Transporter** reviews terminal gate handoff tasks.
7. **AI Engine** runs live ML inference (`POST /api/ai/analyze/CG-2026-001`) and updates the risk trend chart.
8. **CargoAI** surfaces actionable mitigations grounded in database state.
9. **Transporter** updates status to **In Transit** (`PATCH /api/shipments/CG-2026-001/status`).
10. Dashboard risk distribution and ETA forecasts update across the platform.
11. Every step is recorded chronologically in the shipment audit timeline.

---

## Quick Start

### 1. Install Dependencies & Train Models (if needed)

```bash
pip install fastapi uvicorn pydantic sqlalchemy pandas numpy scikit-learn joblib python-multipart httpx
python -m backend.ai_engine.train_models
```

### 2. Build Frontend & Launch Consolidated Platform

```bash
cd frontend
npm install
npm run build
cd ..

python run_platform.py
```

Open **`http://localhost:8000`** in your browser.

### 3. Development Mode (Hot Reload)

```bash
# Terminal 1 — FastAPI API Server
uvicorn backend.main:app --port 8000 --reload

# Terminal 2 — Vite Dev Server (proxies /api -> localhost:8000)
cd frontend
npm run dev
```

---

## Project Structure

```text
Cargo/
├── backend/
│   ├── ai_engine/
│   │   ├── models/                # delay_model.joblib, eta_model.joblib, anomaly_model.joblib, model_metadata.json
│   │   ├── anomaly_detection.py
│   │   ├── data_preprocessing.py
│   │   ├── delay_prediction.py
│   │   ├── document_assistant.py
│   │   ├── eta_prediction.py
│   │   ├── inference.py
│   │   ├── model_evaluation.py
│   │   ├── recommendation_engine.py
│   │   ├── schemas.py
│   │   └── train_models.py
│   ├── routers/
│   │   ├── ai.py                  # /api/ai/analyze, /dashboard-summary, /model-status, /retrain
│   │   ├── chat.py                # /api/chat/query (CargoAI)
│   │   ├── documents.py           # /api/documents/upload, /{id}/action
│   │   ├── shipments.py           # /api/shipments CRUD & status updates
│   │   └── tasks.py               # /api/tasks CRUD & completion
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── schemas.py
│   └── seed.py
├── frontend/
│   └── src/
│       ├── components/            # Sidebar, Header, CargoAIChat, DemoTourModal
│       ├── context/               # AppContext (role switcher, toasts, alerts)
│       └── pages/                 # AIIntelligenceDashboard, ShipmentsPage, ShipmentDetailPage, DocumentsPage, TasksPage, SettingsPage
├── run_platform.py
└── README.md
```
