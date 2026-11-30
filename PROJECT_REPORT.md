# CargoConnect — Project Report

**Project Title:** CargoConnect: AI-Powered Logistics Intelligence & Collaboration Platform  
**Version:** `2.1.0`  
**Repository:** [RudrakshRakeshZodage/Cargo](https://github.com/RudrakshRakeshZodage/Cargo)  

---

## 1. Problem Statement

Global multi-modal freight logistics involves continuous coordination across fragmented stakeholders—**Exporters**, **Freight Forwarders**, **Customs Brokers**, **Transporters**, and **Consignees**. Traditional supply chain workflows suffer from:

1. **Operational Silos & Blind Handoffs:** Shipment milestones, compliance documents, and task handoffs live in disconnected spreadsheets and email threads, delaying exception visibility until cargo is already stuck at a port or customs gate.
2. **Reactive Delay Management:** Conventional tracking only reports delays after they happen rather than predicting schedule slippage from upstream signals (e.g., rejected invoices, prolonged customs holds, or telematics inactivity).
3. **Manual Document Auditing Bottlenecks:** High-value consignments frequently stall in customs due to missing fields (such as Incoterms) or weight/consignee mismatches between Commercial Invoices, Bills of Lading, and booking manifests.
4. **Lack of Grounded Operational Decision Support:** Operators must cross-reference multiple tables to answer basic triage questions (*"Which shipments are at critical risk?"*, *"What tasks are overdue?"*) and decide who needs to act next.

**CargoConnect** solves these challenges by unifying all stakeholders onto a single FastAPI + React operational platform backed by a 5-component Scikit-Learn / rule-assisted AI intelligence engine (`DelayPredictor`, `ETAPredictor`, `AnomalyDetector`, `DocumentAssistant`, and `RecommendationEngine`) and a database-grounded conversational assistant (**CargoAI**).

---

## 2. System Architecture

CargoConnect is structured as a consolidated web application where the FastAPI backend (`backend/main.py`) serves both RESTful APIs (`/api/*`) and the compiled React single-page application (`frontend/dist`), with Vite dev-server proxying during development (`frontend/vite.config.js`).

```mermaid
flowchart TD
    subgraph ClientLayer["Presentation Layer (React 18 + Tailwind CSS + Chart.js)"]
        UI["Web UI Pages (Dashboard, Shipments, Detail, Documents, Tasks, Settings)"]
        CTX["AppContext (Role Switcher: 6 Roles, Toasts, Navigation)"]
        CHATUI["CargoAI Floating Assistant & DemoTourModal"]
        UI --> CTX
        CHATUI --> CTX
    end

    subgraph APILayer["Application & API Layer (FastAPI v2.1.0)"]
        MAIN["FastAPI App + CORS + Static SPA Mount"]
        R_SHIP["/api/shipments Router"]
        R_DOC["/api/documents Router"]
        R_TASK["/api/tasks Router"]
        R_AI["/api/ai Router"]
        R_CHAT["/api/chat Router"]
        MAIN --> R_SHIP
        MAIN --> R_DOC
        MAIN --> R_TASK
        MAIN --> R_AI
        MAIN --> R_CHAT
    end

    subgraph AILayer["AI Intelligence Engine (backend/ai_engine/)"]
        PREP["data_preprocessing.py (15-Feature Vectorizer)"]
        INF["AIInferenceService (Composite Risk Scorer)"]
        M_DELAY["DelayPredictor (RandomForestClassifier)"]
        M_ETA["ETAPredictor (RandomForestRegressor)"]
        M_ANOM["AnomalyDetector (IsolationForest + Rules)"]
        M_DOC["DocumentAssistant (OCR Regex & Schema Audit)"]
        M_REC["RecommendationEngine (Role-Targeted Actions)"]

        INF --> PREP
        INF --> M_DELAY
        INF --> M_ETA
        INF --> M_ANOM
        INF --> M_REC
    end

    subgraph DataLayer["Persistence & Artifacts"]
        ORM["SQLAlchemy 2.0 ORM (models.py)"]
        DB[("SQLite Database (cargoconnect.db)")]
        JOBLIB["Serialized ML Models (.joblib + model_metadata.json)"]
        ORM --> DB
    end

    ClientLayer -->|"HTTP / JSON (REST)"| APILayer
    R_SHIP --> ORM
    R_TASK --> ORM
    R_DOC --> M_DOC
    R_DOC --> ORM
    R_AI --> INF
    R_AI --> ORM
    R_CHAT --> ORM
    M_DELAY --> JOBLIB
    M_ETA --> JOBLIB
    M_ANOM --> JOBLIB
```

### Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React `18.2.0`, Vite `5.1.6`, Tailwind CSS `3.4.1`, Chart.js `4.4.2` (`react-chartjs-2`), `lucide-react` |
| **Backend API** | Python `3.13`, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy `2.0` |
| **Database** | SQLite (`backend/cargoconnect.db`) with automatic startup seeding (`backend/seed.py`) |
| **Machine Learning** | Scikit-Learn (`RandomForestClassifier`, `RandomForestRegressor`, `IsolationForest`), Pandas, NumPy, Joblib |

---

## 3. Database Architecture & Schema Diagram

CargoConnect uses SQLite (`backend/cargoconnect.db`) managed through five SQLAlchemy ORM models defined in `backend/models.py`. Every `Shipment` acts as the parent aggregate with `cascade="all, delete-orphan"` relationships to tasks, documents, timeline audit events, and historical AI analysis snapshots.

```mermaid
erDiagram
    SHIPMENTS ||--o{ SHIPMENT_TASKS : "has"
    SHIPMENTS ||--o{ SHIPMENT_DOCUMENTS : "requires"
    SHIPMENTS ||--o{ SHIPMENT_TIMELINE_EVENTS : "logs"
    SHIPMENTS ||--o{ SHIPMENT_AI_ANALYSES : "tracks"

    SHIPMENTS {
        string id PK "e.g. CG-2026-001"
        string title
        string origin
        string destination
        string transport_mode "Ocean | Air | Road | Rail"
        string status "Booked | Cargo Received | Customs Clearance | In Transit | Out for Delivery | Delivered | Delayed"
        string current_location
        float progress_pct
        float distance_km
        float weight_kg
        float volume_cbm
        string consignee_name
        string shipper_name
        string carrier_name
        datetime departure_date
        datetime estimated_delivery
        datetime actual_delivery
        string customs_status "Pending | In Review | Approved | Held | Rejected"
        float customs_duration_hours
        float inactivity_hours
        int operational_exceptions_count
        float risk_score
        string risk_level "Low | Medium | High | Critical"
        float delay_probability
        float predicted_delay_hours
        datetime predicted_eta
        datetime last_ai_analysis
        datetime created_at
        datetime updated_at
    }

    SHIPMENT_TASKS {
        string id PK "UUID"
        string shipment_id FK
        string title
        string assigned_role "Exporter | Freight Forwarder | Customs Broker | Transporter | Consignee"
        string status "Pending | In Progress | Completed | Blocked"
        string priority "Low | Medium | High | Urgent"
        datetime due_date
        datetime created_at
        datetime completed_at
    }

    SHIPMENT_DOCUMENTS {
        string id PK "UUID"
        string shipment_id FK
        string document_type "Commercial Invoice | Bill of Lading | Packing List | Certificate of Origin | Customs Declaration"
        string filename
        string file_url
        string file_size
        string uploaded_by_role
        string status "Pending | In Review | Approved | Rejected"
        int version
        string validation_status "Verified | Attention Needed | Action Required"
        float confidence_score
        text extracted_fields_json
        string rejection_reason
        datetime created_at
    }

    SHIPMENT_TIMELINE_EVENTS {
        string id PK "UUID"
        string shipment_id FK
        string event_type "BOOKING_CREATED | STATUS_CHANGE | DOC_UPLOADED | DOC_APPROVED | DOC_REJECTED | TASK_CREATED | TASK_COMPLETED | AI_ANALYSIS | RECOMMENDATION_EXECUTED"
        string title
        text description
        string actor_role
        string actor_name
        text metadata_json
        datetime created_at
    }

    SHIPMENT_AI_ANALYSES {
        string id PK "UUID"
        string shipment_id FK
        float risk_score
        string risk_level
        float delay_probability
        float predicted_delay_hours
        datetime original_eta
        datetime predicted_eta
        text anomalies_json
        text recommendations_json
        text contributing_factors_json
        text preventive_actions_json
        datetime analyzed_at
    }
```

---

## 4. End-to-End Flow of the Project

### 4.1 Operational & ML Inference Workflow

1. **Startup & Auto-Seeding (`backend/main.py`):** On FastAPI startup, `Base.metadata.create_all` ensures all 5 SQLite tables exist. If `shipments` is empty, `seed_database()` populates realistic multi-modal scenarios centered around `CG-2026-001`.
2. **Role-Based Stakeholder Collaboration (`frontend/src/context/AppContext.jsx`):** Users switch across 6 operational perspectives (**Freight Forwarder**, **Exporter**, **Customs Broker**, **Transporter**, **Consignee**, **Admin**) to execute role-relevant tasks, document sign-offs, and status updates.
3. **Shipment Creation & Lifecycle (`POST /api/shipments`, `PATCH /api/shipments/{id}/status`):** Creating a shipment persists the consignment, logs a `BOOKING_CREATED` audit event, and auto-provisions 3 default tasks (Export Declaration, Vessel/Flight Booking, Customs Clearance). Moving a shipment to `In Transit` or `Delivered` automatically updates `Pending`/`In Review` customs status to `Approved` and records a `STATUS_CHANGE` timeline entry.
4. **Automated Document Intelligence (`POST /api/documents/upload` & `POST /api/documents/{id}/action`):**
   - `DocumentAssistant` classifies the document type, extracts reference IDs, declared weights, currencies, and Incoterms via regex/token patterns, and checks schema completeness against `DOCUMENT_TYPE_SCHEMAS`.
   - Cross-checks declared weight (`>10%` deviation triggers a High-severity inconsistency) and consignee name against the parent `Shipment` record.
   - Assigns `validation_status` (`Verified`, `Attention Needed`, `Action Required`) and `confidence_score` (`0.96`, `0.82`, `0.65`), incrementing document `version` on re-uploads.
   - Once all customs-related documents are approved via `/action`, `shipment.customs_status` advances to `Approved`.
5. **Predictive AI Pipeline (`POST /api/ai/analyze/{shipment_id}`):**
   - Extracts live DB counts (`remaining_tasks_count`, `pending_documents_count`, `rejected_documents_count`) plus shipment telemetry (`distance_km`, `inactivity_hours`, `customs_duration_hours`, `operational_exceptions_count`, `progress_pct`) into a **15-dimensional numeric feature vector** (`extract_features_vector`).
   - Runs **DelayPredictor** (`RandomForestClassifier`), **ETAPredictor** (`RandomForestRegressor`), **AnomalyDetector** (`IsolationForest` + deterministic operational thresholds), and **RecommendationEngine**.
   - Computes the **Composite Risk Score (0–100)**:
     $$\text{Risk Score} = 0.65 \times \text{Delay Prob} + 0.25 \times (\text{Anomaly Score} \times 100) + 0.10 \times \min(100, \text{Exceptions} \times 20)$$
   - Maps score to 4 risk tiers (`Low < 25`, `Medium 25–49.9`, `High 50–74.9`, `Critical >= 75`), updates the `Shipment` snapshot, appends a `ShipmentAIAnalysisRecord` for trend charts, and logs an `AI_ANALYSIS` event.
6. **CargoAI Assistant (`POST /api/chat/query`):** Parses natural-language operational queries (by shipment ID regex `CG-YYYY-NNN`, risk level, delay probability, customs holds, missing/rejected documents, overdue tasks, or recent timeline activity) directly against live SQLite tables and returns structured markdown replies with one-click UI navigation actions.

```mermaid
flowchart LR
    A["1. Exporter Creates Booking"] --> B["2. Forwarder Confirms Carrier & Tasks"]
    B --> C["3. Broker Uploads Compliance Docs"]
    C --> D["4. DocumentAssistant Audits Schema & Weight"]
    D -->|Attention Needed| E["5a. Broker Reconciles & Approves Doc"]
    D -->|Verified| F["5b. Customs Marked Approved"]
    E --> F
    F --> G["6. AIInferenceService Runs RF + IsolationForest"]
    G --> H["7. Dashboard Risk, ETA & Recommendations Update"]
    H --> I["8. Transporter Advances Status to In Transit / Delivered"]
    I --> J["9. Full Audit Trail Persisted in Timeline & History"]
```

---

## 5. REST API Reference

All endpoints are served under `/api` via FastAPI (`backend/main.py` and `backend/routers/`).

### 5.1 System & Health (`backend/main.py`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns service health status, active AI engine summary, and version (`2.1.0`). |
| `POST` | `/api/reset-demo` | Drops, recreates, and re-seeds the SQLite database to its initial demonstration state. |

### 5.2 Shipments (`backend/routers/shipments.py`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/shipments` | Lists shipments with optional filters: `status`, `risk_level`, `transport_mode`, and `search`. |
| `GET` | `/api/shipments/{shipment_id}` | Fetches full shipment record with nested `tasks`, `documents`, `timeline_events`, and `ai_analyses`. |
| `POST` | `/api/shipments` | Creates a new shipment, initial `BOOKING_CREATED` timeline event, and 3 default stakeholder tasks. |
| `PATCH` | `/api/shipments/{shipment_id}/status` | Updates status, location, and progress; auto-approves pending customs if moving to `In Transit`/`Delivered`. |
| `DELETE` | `/api/shipments/{shipment_id}` | Deletes a shipment and cascades deletion to child tasks, documents, events, and AI records. |

### 5.3 AI Intelligence & ML Pipeline (`backend/routers/ai.py`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/ai/analyze/{shipment_id}` | Runs live inference (`DelayPredictor`, `ETAPredictor`, `AnomalyDetector`, `RecommendationEngine`) and persists results. |
| `GET` | `/api/ai/dashboard-summary` | Aggregates fleet-wide risk score, high-risk/delay/anomaly counts, performance split, insights, and top 6 recommendations. |
| `POST` | `/api/ai/execute-recommendation` | Logs execution of a recommended mitigation action onto the shipment audit timeline. |
| `GET` | `/api/ai/model-status` | Returns `model_metadata.json` containing dataset info, feature names, and evaluation metrics. |
| `POST` | `/api/ai/retrain` | Retrains all 3 Scikit-Learn models (`train_and_persist_all_models()`) and hot-reloads them into `ai_service`. |

### 5.4 Documents (`backend/routers/documents.py`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/documents/shipment/{shipment_id}` | Lists all documents uploaded for a specific shipment ordered by creation date. |
| `POST` | `/api/documents/upload` | Accepts multipart form upload metadata + `extracted_text`, runs `DocumentAssistant`, versions document, and logs event. |
| `POST` | `/api/documents/{document_id}/action` | Approves or rejects a document (`DocumentAction`), updates `validation_status`, and auto-updates `customs_status` when cleared. |

### 5.5 Tasks (`backend/routers/tasks.py`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/tasks/shipment/{shipment_id}` | Lists operational handoff tasks for a shipment ordered chronologically. |
| `POST` | `/api/tasks` | Creates a new role-assigned task and logs a `TASK_CREATED` timeline event. |
| `PATCH` | `/api/tasks/{task_id}` | Updates task `status`, `priority`, or `assigned_role`; stamps `completed_at` and logs `TASK_COMPLETED`/`TASK_UPDATED`. |

### 5.6 CargoAI Chat (`backend/routers/chat.py`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/chat/query` | Processes natural-language queries against live SQLite data and returns grounded answers, `relevant_shipment_ids`, follow-up `suggestions`, and UI `actions`. |

---

## 6. Dataset Size, Features & ML Model Evaluation

### 6.1 ML Training Dataset (`backend/ai_engine/train_models.py`)

Because real proprietary telematics data is external to the repository, CargoConnect includes a deterministic synthetic multi-modal logistics dataset generator (`generate_synthetic_dataset`, `random_seed=42`):

| Attribute | Value / Specification |
| :--- | :--- |
| **Total Samples** | **4,000** synthetic multi-modal shipment records |
| **Train / Test Split** | **80% / 20%** (`3,200` training samples / `800` hold-out evaluation samples) |
| **Feature Count** | **15 numeric features** per sample (`float32` vector) |
| **Transport Mode Mix** | Ocean (`45%`, 2,000–22,000 km), Air (`25%`, 1,500–11,000 km), Road (`20%`, 80–2,000 km), Rail (`10%`, 400–3,500 km) |
| **Feature List** | `distance_km`, `mode_Ocean`, `mode_Air`, `mode_Road`, `mode_Rail`, `status_progress`, `remaining_tasks_count`, `pending_documents_count`, `rejected_documents_count`, `historical_route_delay_avg_hours`, `customs_held_or_rejected`, `customs_duration_hours`, `operational_exceptions_count`, `inactivity_hours`, `current_progress_pct` |

### 6.2 Trained Model Artifacts & Verified Metrics (`backend/ai_engine/models/model_metadata.json`)

| Model | File & Size | Hyperparameters | Evaluation Metrics (Test Split, $N=800$) |
| :--- | :--- | :--- | :--- |
| **Delay Classifier** | `delay_model.joblib` (`2.88 MB` / `2,879,817 B`) | `RandomForestClassifier(n_estimators=100, max_depth=10)` | Accuracy: **89.38%** · Precision: **89.14%** · Recall: **80.95%** · F1: **0.8485** |
| **ETA Regressor** | `eta_model.joblib` (`6.94 MB` / `6,943,345 B`) | `RandomForestRegressor(n_estimators=100, max_depth=10)` | MAE: **3.301 hrs** · RMSE: **4.18 hrs** · R² Score: **0.866** |
| **Anomaly Detector** | `anomaly_model.joblib` (`1.48 MB` / `1,482,265 B`) | `IsolationForest(n_estimators=100, contamination=0.08)` | Contamination Rate: **8.0%** (combined with 5 operational threshold checks) |

### 6.3 Operational Demonstration Seed Dataset (`backend/seed.py`)

When initialized, `seed_database()` populates SQLite with a complete multi-stakeholder demonstration dataset:

| Table | Seeded Records | Coverage Highlights |
| :--- | :---: | :--- |
| `shipments` | **7** | `CG-2026-001` through `CG-2026-007` across Ocean (3), Air (2), Rail (1), and Road (1); Low, Medium, High, and Critical risk tiers |
| `shipment_documents` | **8** | Commercial Invoices, Bills of Lading, Air Waybills, and Consignment Notes (including `CG-2026-001` missing Incoterms & 300 kg delta) |
| `shipment_tasks` | **10** | Role-assigned tasks across Exporter, Freight Forwarder, Customs Broker, and Transporter |
| `shipment_timeline_events` | **10** | Chronological booking, status, document upload, and AI analysis audit logs |
| `shipment_ai_analyses` | **16** | Historical baseline + recent AI risk snapshots enabling multi-point risk trend visualization |

---

## 7. Frontend Pages & User Experience

| Page / Component | File | Key Capabilities |
| :--- | :--- | :--- |
| **Intelligence Overview** | `AIIntelligenceDashboard.jsx` | Fleet KPIs, risk distribution & performance Chart.js visualizations, anomaly feed, and one-click AI recommendations. |
| **Shipments Directory** | `ShipmentsPage.jsx` | Searchable, filterable consignment table (by status, risk level, transport mode) + new shipment booking modal. |
| **Shipment Detail** | `ShipmentDetailPage.jsx` | Live AI inference trigger, risk trend chart, ETA variance, stakeholder status transitions, and full audit timeline. |
| **Document Audit** | `DocumentsPage.jsx` | Document upload with real-time `DocumentAssistant` schema/weight verification and Broker Approve/Reject controls. |
| **Tasks & Handoffs** | `TasksPage.jsx` | Cross-stakeholder task board with role filtering, priority badges, and completion tracking. |
| **Models & Settings** | `SettingsPage.jsx` | Displays live `model_metadata.json` metrics, triggers `/api/ai/retrain`, and resets demo database state. |
| **CargoAI & Tour** | `CargoAIChat.jsx`, `DemoTourModal.jsx` | Omnipresent DB-grounded chat drawer and guided 11-step multi-stakeholder walkthrough on `CG-2026-001`. |
