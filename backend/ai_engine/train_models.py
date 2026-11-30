import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor, IsolationForest
from sklearn.model_selection import train_test_split
from .data_preprocessing import extract_features_vector, FEATURE_NAMES
from .model_evaluation import evaluate_classification, evaluate_regression

MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(MODELS_DIR, exist_ok=True)

def generate_synthetic_dataset(num_samples: int = 4000, random_seed: int = 42) -> pd.DataFrame:
    """
    Generates a realistic synthetic logistics dataset reflecting real-world multimodal shipment distributions.
    NOTE: Labeled as demonstration training dataset.
    """
    np.random.seed(random_seed)
    modes = np.random.choice(["Ocean", "Air", "Road", "Rail"], size=num_samples, p=[0.45, 0.25, 0.20, 0.10])
    
    distances = []
    for m in modes:
        if m == "Air":
            distances.append(np.random.uniform(1500, 11000))
        elif m == "Ocean":
            distances.append(np.random.uniform(2000, 22000))
        elif m == "Rail":
            distances.append(np.random.uniform(400, 3500))
        else: # Road
            distances.append(np.random.uniform(80, 2000))
    distances = np.array(distances)

    statuses = np.random.choice(
        ["Booked", "Cargo Received", "Customs Clearance", "In Transit", "Out for Delivery", "Delivered"],
        size=num_samples,
        p=[0.10, 0.15, 0.25, 0.35, 0.10, 0.05]
    )
    
    customs_statuses = np.random.choice(
        ["Approved", "In Review", "Pending", "Held", "Rejected"],
        size=num_samples,
        p=[0.60, 0.18, 0.12, 0.07, 0.03]
    )

    remaining_tasks = np.random.poisson(lam=2.0, size=num_samples)
    pending_docs = np.random.binomial(n=4, p=0.25, size=num_samples)
    rejected_docs = np.random.binomial(n=2, p=0.08, size=num_samples)
    historical_delays = np.random.exponential(scale=3.5, size=num_samples)
    customs_durations = np.random.exponential(scale=18.0, size=num_samples)
    exceptions = np.random.binomial(n=3, p=0.12, size=num_samples)
    inactivity = np.random.exponential(scale=8.0, size=num_samples)
    progress_pct = np.random.uniform(5.0, 95.0, size=num_samples)

    records = []
    for i in range(num_samples):
        records.append({
            "transport_mode": modes[i],
            "distance_km": distances[i],
            "current_status": statuses[i],
            "customs_status": customs_statuses[i],
            "remaining_tasks_count": int(remaining_tasks[i]),
            "pending_documents_count": int(pending_docs[i]),
            "rejected_documents_count": int(rejected_docs[i]),
            "historical_route_delay_avg_hours": float(historical_delays[i]),
            "customs_duration_hours": float(customs_durations[i]),
            "operational_exceptions_count": int(exceptions[i]),
            "inactivity_hours": float(inactivity[i]),
            "current_progress_pct": float(progress_pct[i])
        })

    # Ground truth formulation with realistic noise
    y_delay_prob = []
    y_delay_hours = []
    
    for r in records:
        score = 0.0
        score += r["rejected_documents_count"] * 28.0
        score += r["pending_documents_count"] * 12.0
        if r["customs_status"] in ["Held", "Rejected"]:
            score += 35.0
        elif r["customs_status"] in ["In Review", "Pending"]:
            score += 15.0
        if r["inactivity_hours"] > 24:
            score += 20.0
        score += r["operational_exceptions_count"] * 18.0
        score += (r["distance_km"] / 10000.0) * 8.0
        score += np.random.normal(0, 6.0)
        
        prob = np.clip(score, 0.0, 100.0)
        is_delayed = 1 if prob > 45.0 else 0
        y_delay_prob.append(is_delayed)

        # Continuous delay delta
        delay_hrs = max(-2.0, (score / 100.0) * 48.0 + np.random.normal(0, 2.5))
        y_delay_hours.append(delay_hrs)

    X_vectors = np.array([extract_features_vector(r) for r in records])
    return X_vectors, np.array(y_delay_prob), np.array(y_delay_hours)

def train_and_persist_all_models():
    print("[AI Engine] Synthesizing demonstration logistics dataset...")
    X, y_clf, y_reg = generate_synthetic_dataset(num_samples=4000)

    X_train, X_test, y_clf_train, y_clf_test, y_reg_train, y_reg_test = train_test_split(
        X, y_clf, y_reg, test_size=0.2, random_state=42
    )

    # 1. Delay Prediction Model (Random Forest Classifier)
    print("[AI Engine] Training Delay Prediction Model (Random Forest Classifier)...")
    clf = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42)
    clf.fit(X_train, y_clf_train)
    y_clf_pred = clf.predict(X_test)
    clf_metrics = evaluate_classification(y_clf_test, y_clf_pred)
    clf_path = os.path.join(MODELS_DIR, "delay_model.joblib")
    joblib.dump(clf, clf_path)
    print(f"  -> Delay Model saved to {clf_path}. Metrics: {clf_metrics}")

    # 2. ETA Prediction Model (Random Forest Regressor)
    print("[AI Engine] Training Intelligent ETA Prediction Model (Random Forest Regressor)...")
    reg = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
    reg.fit(X_train, y_reg_train)
    y_reg_pred = reg.predict(X_test)
    reg_metrics = evaluate_regression(y_reg_test, y_reg_pred)
    reg_path = os.path.join(MODELS_DIR, "eta_model.joblib")
    joblib.dump(reg, reg_path)
    print(f"  -> ETA Model saved to {reg_path}. Metrics: {reg_metrics}")

    # 3. Anomaly Detection Model (Isolation Forest)
    print("[AI Engine] Training Anomaly Detection Engine (Isolation Forest)...")
    iso = IsolationForest(n_estimators=100, contamination=0.08, random_state=42)
    iso.fit(X_train)
    iso_path = os.path.join(MODELS_DIR, "anomaly_model.joblib")
    joblib.dump(iso, iso_path)
    print(f"  -> Anomaly Detection Model saved to {iso_path}")

    # Save metadata & evaluation summary
    meta = {
        "dataset_type": "Synthetic Demonstration Dataset (Logistics Multi-modal)",
        "demonstration_notice": "Models are trained for demonstration and simulation purposes. Replaceable with real historical shipment telematics.",
        "sample_count": len(X),
        "features": FEATURE_NAMES,
        "classification_metrics": clf_metrics,
        "regression_metrics": reg_metrics,
        "anomaly_contamination_rate": 0.08,
        "trained_at": pd.Timestamp.utcnow().isoformat()
    }
    meta_path = os.path.join(MODELS_DIR, "model_metadata.json")
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=2)

    print(f"[AI Engine] Training pipeline completed successfully. Metadata saved to {meta_path}")

if __name__ == "__main__":
    train_and_persist_all_models()
