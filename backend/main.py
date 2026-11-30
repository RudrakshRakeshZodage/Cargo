import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from .database import engine, Base
from .routers import shipments, ai, documents, tasks, chat
from .seed import seed_database

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CargoConnect AI Intelligence Platform",
    description="Enterprise AI-Powered Logistics Collaboration and Predictive Intelligence Engine",
    version="2.1.0"
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers
app.include_router(shipments.router)
app.include_router(ai.router)
app.include_router(documents.router)
app.include_router(tasks.router)
app.include_router(chat.router)

@app.on_event("startup")
def startup_event():
    # If database file is empty or missing shipments, auto-seed
    from .database import SessionLocal
    from .models import Shipment
    db = SessionLocal()
    count = db.query(Shipment).count()
    db.close()
    if count == 0:
        print("[Startup] Initializing and seeding CargoConnect database...")
        seed_database()

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "CargoConnect AI Platform",
        "ai_engine": "Online (RandomForest, IsolationForest, Regression)",
        "version": "2.1.0"
    }

@app.post("/api/reset-demo")
def reset_demo_data():
    seed_database()
    return {"status": "success", "message": "CargoConnect demonstration dataset re-seeded to initial state."}

# Mount static frontend build if present
DIST_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.exists(DIST_DIR):
    app.mount("/assets", StaticFiles(directory=os.path.join(DIST_DIR, "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api"):
            return {"error": "API route not found"}
        file_path = os.path.join(DIST_DIR, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(DIST_DIR, "index.html"))
