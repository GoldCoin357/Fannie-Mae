from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import properties, chat, avm

app = FastAPI(
    title="Fannie Mae Property Valuation Intelligence API",
    description="Anomaly detection, AVM analysis, and AI-powered chatbot for collateral risk review",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(properties.router)
app.include_router(chat.router)
app.include_router(avm.router)


@app.get("/")
async def root():
    return {
        "service": "Fannie Mae Property Valuation Intelligence",
        "version": "1.0.0",
        "endpoints": {
            "properties": "/properties",
            "chat": "/chat",
            "avm": "/avm",
            "docs": "/docs",
        }
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}
