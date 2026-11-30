# CargoConnect AI-Powered Smart Logistics Intelligence Platform

**One Shipment. One Connected Platform. Intelligent Logistics.**

CargoConnect is a production-grade, AI-powered logistics collaboration and predictive intelligence platform that unites Exporters, Freight Forwarders, Customs Brokers, Transporters, and Consignees in a single synchronized operational ecosystem — eliminating silos, reducing delays, and transforming how global cargo moves.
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

### 3. Realistic End-to-End Demonstration (`CG-2026-001`)

An interactive walkthrough modal is embedded in the platform to demonstrate all 11 lifecycle stages:
1. **Exporter** creates shipment booking.
2. **Freight Forwarder** confirms space allocation on CSCL Globe.
3. **Customs Broker** lodges commercial compliance files.
4. **AI Document Assistant** flags missing Incoterms and weight delta.
5. **Customs Broker** corrects and approves document.
6. **Transporter** accepts gate pickup assignment.
7. **AI Model** executes live inference (`/api/ai/analyze/CG-2026-001`).
8. **CargoAI** recommends prioritized mitigations.
9. **Transporter** dispatches container and updates status to *In Transit*.
10. Dynamic metrics and risk distributions update across platform.
11. Every action is permanently recorded in the immutable audit timeline.

---

## 🚀 Quick Start Guide

### 1. Launch the Consolidated Platform

```bash
# From workspace root:
python run_platform.py
```
Open your browser to: **`http://localhost:8000`**

### 2. Frontend Development Server (Optional)

If developing frontend live with hot module reload:
```bash
# Terminal 1: Backend
uvicorn backend.main:app --port 8000 --reload

# Terminal 2: Vite Dev Server
cd frontend
npm run dev
```
Open **`http://localhost:3000`** (requests are proxied to port 8000).

---

## 📊 Database & Seed Scenarios.

Database: **SQLite with SQLAlchemy 2.0** (`backend/cargoconnect.db`).
Pre-seeded with 7 multi-modal shipments spanning **Air**, **Ocean**, **Road**, and **Rail**:
- `CG-2026-001`: High-Precision Lithography Equipment (Ocean: Shanghai ➔ Rotterdam)
- `CG-2026-002`: Aviation Spares (Air: Frankfurt ➔ New York)
- `CG-2026-003`: Induction Motors (Ocean: Yokohama ➔ Hamburg — Delayed in Suez)
- `CG-2026-004`: Pharmaceutical Vaccines (Air: Zurich ➔ Singapore)
- `CG-2026-005`: Automotive Steel Coils (Rail: Chicago ➔ Monterrey)
- `CG-2026-006`: Solar Inverters (Ocean: Ningbo ➔ Long Beach)
- `CG-2026-007`: IoT Audio Devices (Road: Dallas ➔ Atlanta — Delivered)
