"""
AISP AI Service - Main Application
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.logging import setup_logging
from app.api.routes import router

# Setup logging
setup_logging()

# Create FastAPI app
app = FastAPI(
    title="AISP AI Service",
    description="AI服务 - Multi-Agent编排和评估",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # TODO: Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(router, prefix="/api/v1", tags=["AI Service"])

@app.on_event("startup")
async def startup_event():
    """应用启动事件"""
    from app.core.logging import logger
    logger.info("🚀 AISP AI Service starting up...")
    logger.info(f"Environment: {settings.environment}")
    logger.info(f"Host: {settings.host}:{settings.port}")

@app.on_event("shutdown")
async def shutdown_event():
    """应用关闭事件"""
    from app.core.logging import logger
    logger.info("🛑 AISP AI Service shutting down...")

@app.get("/")
async def root():
    """根路径"""
    return {
        "service": "AISP AI Service",
        "version": "1.0.0",
        "status": "running"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level=settings.log_level.lower()
    )
