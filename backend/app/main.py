from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.assessment_routes import router as assessment_router
from app.api.curriculum_routes import router as curriculum_router
from app.api.routes import router as api_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")
app.include_router(curriculum_router, prefix="/api/v1")
app.include_router(assessment_router, prefix="/api/v1")
