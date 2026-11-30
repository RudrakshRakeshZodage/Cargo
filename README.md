# CargoConnect: AI-Powered Logistics Intelligence Platform

**One Shipment. One Connected Platform. Intelligent Logistics.**

CargoConnect is a production-grade, AI-powered logistics collaboration and predictive intelligence platform that unites **Exporters**, **Freight Forwarders**, **Customs Brokers**, **Transporters**, and **Consignees** in a single synchronized operational ecosystem — eliminating silos, reducing delays, and transforming how global cargo moves.

It combines a **FastAPI + SQLAlchemy 2.0 (SQLite)** operational backend with an in-house **Scikit-Learn ML Engine** (Random Forest delay classification, regression ETA forecasting, Isolation Forest anomaly detection, and OCR document verification) and a **React + Chart.js** enterprise interface — running completely locally with zero paid cloud infrastructure.

![Python](https://img.shields.io/badge/Python-3.13-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-F7931E?style=for-the-badge&logo=scikit-learn&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)

---

## Feature Showcase

| Intelligence Overview | Shipment Analysis & CargoAI |
| :---: | :---: |
| <img src="./1.png" width="430" alt="CargoConnect AI Intelligence Dashboard" /> | <img src="./2.png" width="430" alt="Shipment AI Analysis and CargoAI Assistant" /> |

| Tasks & Handoffs | Models & Pipeline Controls |
| :---: | :---: |
| <img src="./33.png" width="430" alt="Multi-Stakeholder Tasks and Handoffs" /> | <img src="./4.png" width="430" alt="ML Models Evaluation and Pipeline Settings" /> |

---

## Shipment Intelligence & ML Inference Lifecycle

```mermaid
sequenceDiagram
    autonumber
    participant UI as Stakeholder (React UI)
    participant API as FastAPI Backend
    participant DB as SQLite (SQLAlchemy 2.0)
    participant ML as AI Engine (Scikit-Learn)

    UI->>API: Create / Update Shipment (POST /api/shipments)
    API->>DB: Persist Consignment, Initial Tasks & Timeline Event

    Note over UI,DB: Document Upload & Automated Compliance Audit

    UI->>API: Upload Document (POST /api/documents/upload)
    API->>ML: Run DocumentAssistant Field Extraction & Checks
    ML-->>API: Return Validation Status & Missing Attributes
    API->>DB: Store Document Version & Audit Timeline Log

    Note over UI,ML: Predictive Risk, ETA & Anomaly Pipeline

    UI->>API: Analyze Shipment (POST /api/ai/analyze/{id})
    API->>DB: Load Live Tasks, Docs, Customs & Telemetry State
    API->>ML: Execute RandomForest, ETA Regressor & IsolationForest
    ML-->>API: Return Delay Prob, ETA Delta, Anomalies & Actions
    API->>DB: Save Snapshot, AI Trend History & Audit Event
    API-->>UI: Update Risk Charts, Gauges & Recommendations

    loop CargoAI Assistant & Live Fleet Monitoring
        UI->>API: Query CargoAI / Summary (POST /api/chat/query)
        API->>DB: Retrieve High-Risk, Delayed & Pending Records
        API-->>UI: Return Grounded Answer & Shipment Navigation Links
    end
```

---

## Core AI Intelligence Engine (`backend/ai_engine/`)

> **Demonstration Models Notice:** Models are trained on a synthetic multi-modal logistics dataset (`4,000` samples across Ocean, Air, Road, and Rail routes) via `backend/ai_engine/train_models.py`. They are labeled as demonstration models and can be retrained on real historical TMS/telematics data.

| Component | Algorithm / Module | Verified Metrics / Output |
| :--- | :--- | :--- |
| **Delay Prediction** | `RandomForestClassifier` (`delay_prediction.py`) | **89.4%** Accuracy · **89.1%** Precision · **81.0%** Recall · **0.849** F1 (`delay_model.joblib`) |
| **Intelligent ETA** | `RandomForestRegressor` (`eta_prediction.py`) | **±3.30h** MAE · **4.18h** RMSE · **0.866** R² Score (`eta_model.joblib`) |
| **Anomaly Detection** | `IsolationForest` (`anomaly_detection.py`) | `8.0%` contamination rate · Flags inactivity gaps, gate stalls & doc rejections (`anomaly_model.joblib`) |
| **Document Assistant** | Rule + OCR Parser (`document_assistant.py`) | Extracts fields, detects missing attributes (e.g., Incoterms), checks weight/consignee deltas |
| **Recommendations** | Role-Linked Engine (`recommendation_engine.py`) | Prioritized mitigation actions bound to database shipments & clickable UI triggers |
| **CargoAI Assistant** | DB-Grounded Service (`backend/routers/chat.py`) | Answers high-risk, delay, customs, missing-doc, ETA, and overdue-task queries from live SQLite records |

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
