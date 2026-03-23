from fastapi import APIRouter
from app.models.property import ChatRequest, ChatResponse
from app.services.chatbot_service import process_chat

router = APIRouter(prefix="/chat", tags=["Chatbot"])


@router.post("/", response_model=ChatResponse)
async def chat(request: ChatRequest):
    return await process_chat(
        message=request.message,
        history=request.conversation_history,
        property_id=request.property_id,
        session_id=request.session_id,
    )


@router.get("/suggestions")
async def get_starter_suggestions():
    return {
        "suggestions": [
            "Show me all properties under review",
            "Which properties have critical anomalies?",
            "Tell me about PROP-001",
            "What is the AVM range for PROP-003?",
            "Show me the comparable sales for PROP-002",
            "What market conditions affect PROP-004?",
            "Explain the condition conflict on PROP-001",
            "What is the risk score for PROP-005?",
        ]
    }
