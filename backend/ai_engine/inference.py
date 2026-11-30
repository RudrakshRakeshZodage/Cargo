from datetime import datetime
from typing import Dict, Any, List
from .delay_prediction import DelayPredictor
from .eta_prediction import ETAPredictor
from .anomaly_detection import AnomalyDetector
from .recommendation_engine import RecommendationEngine
from .schemas import ComprehensiveAIAnalysis

class AIInferenceService:
    def __init__(self):
        self.delay_predictor = DelayPredictor()
        self.eta_predictor = ETAPredictor()
        self.anomaly_detector = AnomalyDetector()
        self.recommendation_engine = RecommendationEngine()

    def analyze_shipment(self, shipment_data: Dict[str, Any], original_eta_str: str = None) -> ComprehensiveAIAnalysis:
        shipment_id = shipment_data.get("shipment_id", "CG-DEMO")
        orig_eta = original_eta_str or shipment_data.get("estimated_delivery", datetime.utcnow().isoformat())

        # 1. Delay Prediction
        delay_res = self.delay_predictor.predict(shipment_data)

        # 2. ETA Prediction
        eta_res = self.eta_predictor.predict(shipment_data, orig_eta)

        # 3. Anomaly Detection
        anomaly_res = self.anomaly_detector.detect(shipment_data)

        # 4. Actionable Recommendations
        recs = self.recommendation_engine.generate_recommendations(shipment_data, delay_res.risk_level)

        # Composite Logistics Risk Score (0 - 100)
        # Weighted combination of delay probability, anomaly severity, and exception flags
        composite_score = round(
            delay_res.delay_probability * 0.65 +
            (anomaly_res.anomaly_score * 100.0) * 0.25 +
            min(100.0, float(shipment_data.get("operational_exceptions_count", 0)) * 20.0) * 0.10,
            1
        )
        composite_score = min(100.0, max(0.0, composite_score))

        if composite_score >= 75.0:
            risk_level = "Critical"
        elif composite_score >= 50.0:
            risk_level = "High"
        elif composite_score >= 25.0:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        return ComprehensiveAIAnalysis(
            shipment_id=shipment_id,
            risk_score=composite_score,
            risk_level=risk_level,
            delay_prediction=delay_res,
            eta_prediction=eta_res,
            anomaly_detection=anomaly_res,
            recommendations=recs,
            analyzed_at=datetime.utcnow().isoformat()
        )

# Global singleton
ai_service = AIInferenceService()
