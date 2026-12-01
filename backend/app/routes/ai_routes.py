"""AI Agricultural Assistant routes for interactive chat, smart pricing, and crop pathology diagnosis."""

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from app.services import ai_service

ai_bp = Blueprint("ai", __name__)


@ai_bp.post("/chat")
@jwt_required()
def chat():
    """Interactive conversational turn with the AI Agricultural Assistant.

    Request Body:
        message (str): Agricultural question or prompt (required).
        session_id (int): Existing session ID to continue dialogue (optional).
        topic (str): Category ('general', 'pricing', 'crop_health', 'market_trends') (optional).

    Requires:
        Authorization: Bearer <token>
    """
    user_id = int(get_jwt_identity())
    payload = request.get_json(silent=True) or {}

    message = payload.get("message")
    session_id = payload.get("session_id")
    topic = payload.get("topic", "general")
    language = payload.get("language")

    response, status = ai_service.chat_with_assistant(user_id, message, session_id, topic, language)
    return jsonify(response), status


@ai_bp.post("/pricing-advice")
@jwt_required()
def pricing_advice():
    """Get smart crop pricing guidance, fair target bands, and hold-vs-sell recommendations.

    Request Body:
        crop_name (str): Crop commodity title (required).
        quantity (float): Quantity in quintals (required).
        quality_grade (str): 'Grade A', 'Grade B', or 'Grade C' (optional).
        state (str): State/region of origin (optional).

    Requires:
        Authorization: Bearer <token>
    """
    payload = request.get_json(silent=True) or {}

    crop_name = payload.get("crop_name")
    quantity = payload.get("quantity")
    quality_grade = payload.get("quality_grade", "Grade A")
    state = payload.get("state")

    response, status = ai_service.get_crop_pricing_advisory(crop_name, quantity, quality_grade, state)
    return jsonify(response), status


@ai_bp.post("/crop-health")
@jwt_required()
def crop_health():
    """Diagnose crop disease or pest infestation and get organic/chemical treatment protocols.

    Request Body:
        crop_name (str): Name of affected crop (required).
        symptoms (str): Description of visible symptoms, spots, wilting, or pests (required).

    Requires:
        Authorization: Bearer <token>
    """
    payload = request.get_json(silent=True) or {}

    crop_name = payload.get("crop_name")
    symptoms = payload.get("symptoms")

    response, status = ai_service.get_crop_health_advisory(crop_name, symptoms)
    return jsonify(response), status


@ai_bp.get("/sessions")
@jwt_required()
def list_sessions():
    """List all AI advisory chat sessions for the authenticated user.

    Requires:
        Authorization: Bearer <token>
    """
    user_id = int(get_jwt_identity())
    response, status = ai_service.get_user_sessions(user_id)
    return jsonify(response), status


@ai_bp.get("/sessions/<int:session_id>")
@jwt_required()
def get_session(session_id: int):
    """Retrieve full transcript and messages for a specific AI advisory chat session.

    Requires:
        Authorization: Bearer <token> (must be session owner)
    """
    user_id = int(get_jwt_identity())
    response, status = ai_service.get_session_transcript(session_id, user_id)
    return jsonify(response), status


@ai_bp.delete("/sessions/<int:session_id>")
@jwt_required()
def delete_session(session_id: int):
    """Delete an AI advisory chat session and its conversation history.

    Requires:
        Authorization: Bearer <token> (must be session owner)
    """
    user_id = int(get_jwt_identity())
    response, status = ai_service.delete_session(session_id, user_id)
    return jsonify(response), status
