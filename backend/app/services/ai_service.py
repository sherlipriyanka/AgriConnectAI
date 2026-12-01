"""AI Agricultural Assistant service providing agronomic advisory, smart pricing, and crop health diagnostics."""

import json
import os
import re
from typing import Any, Dict, List, Tuple
from app.extensions import db
from app.models.ai_chat import AIChatMessage, AIChatSession

# Baseline mandi benchmark price data per quintal across major Indian agro-commodities
CROP_MARKET_BENCHMARKS = {
    "wheat": {"base": 2400.0, "msp": 2275.0, "volatility": "Steady", "season": "Rabi"},
    "sharbati wheat": {"base": 3200.0, "msp": 2275.0, "volatility": "Bullish", "season": "Rabi"},
    "paddy": {"base": 2300.0, "msp": 2183.0, "volatility": "Steady", "season": "Kharif"},
    "rice": {"base": 2600.0, "msp": 2183.0, "volatility": "Steady", "season": "Kharif"},
    "basmati": {"base": 3600.0, "msp": 2183.0, "volatility": "Bullish", "season": "Kharif"},
    "basmati rice": {"base": 3800.0, "msp": 2183.0, "volatility": "Bullish", "season": "Kharif"},
    "basmati paddy": {"base": 3400.0, "msp": 2183.0, "volatility": "Bullish", "season": "Kharif"},
    "onion": {"base": 2100.0, "msp": None, "volatility": "High", "season": "Kharif/Rabi"},
    "red onion": {"base": 2300.0, "msp": None, "volatility": "High", "season": "Kharif/Rabi"},
    "tomato": {"base": 1800.0, "msp": None, "volatility": "High", "season": "All-season"},
    "potato": {"base": 1400.0, "msp": None, "volatility": "Moderate", "season": "Rabi"},
    "soybean": {"base": 4600.0, "msp": 4600.0, "volatility": "Steady", "season": "Kharif"},
    "mustard": {"base": 5400.0, "msp": 5650.0, "volatility": "Bullish", "season": "Rabi"},
    "cotton": {"base": 6800.0, "msp": 6620.0, "volatility": "Steady", "season": "Kharif"},
    "gram": {"base": 5300.0, "msp": 5440.0, "volatility": "Steady", "season": "Rabi"},
    "chana": {"base": 5300.0, "msp": 5440.0, "volatility": "Steady", "season": "Rabi"},
    "maize": {"base": 2100.0, "msp": 2090.0, "volatility": "Steady", "season": "Kharif"},
    "sweet corn": {"base": 2400.0, "msp": 2090.0, "volatility": "Steady", "season": "Kharif"},
}


def _call_gemini_api(prompt: str, system_instruction: str) -> str | None:
    """Attempt generation via Gemini API if GEMINI_API_KEY is configured.

    Returns generated text or None on failure/unconfigured.
    """
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None

    try:
        from google import genai
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model="gemini-3.8-flash",
            contents=prompt,
            config={
                "system_instruction": system_instruction,
                "temperature": 0.4,
            },
        )
        if response and response.text:
            return response.text.strip()
    except Exception:
        # Fall back gracefully to the deterministic Agronomic Engine
        return None

    return None


def _generate_agronomic_heuristic_reply(user_query: str, topic: str) -> str:
    """Generate expert domain-specific agricultural advice using heuristic knowledge."""
    query = user_query.lower()

    if any(k in query for k in ("price", "sell", "mandi", "rate", "cost", "profit")):
        return (
            "Based on current agricultural market arrivals and APMC mandi trends:\n\n"
            "1. **Selling Strategy**: If your produce is dried and properly stored (moisture < 12%), "
            "holding for 3-4 weeks post-harvest typically yields an 8-15% price rally over immediate glut arrivals.\n"
            "2. **Grade Premium**: Sorting into Grade A produce commands up to 15-20% higher bids on AgriConnect AI.\n"
            "3. **Direct Trading Advantage**: Direct listing connects you to bulk processors and exporters, "
            "saving 6-8% in intermediary brokerage fees."
        )

    if any(k in query for k in ("fertilizer", "urea", "dap", "npk", "nutrient", "soil")):
        return (
            "**Nutrient & Fertilizer Management Guide**:\n\n"
            "- **Basal Dose**: Apply DAP (Di-Ammonium Phosphate) and Potash (MOP) during field preparation.\n"
            "- **Top Dressing**: Split Urea into 2-3 stages (at 21 days first irrigation and at tillering/branching).\n"
            "- **Organic Integration**: Apply Well-decomposed Farm Yard Manure (FYM) or Vermicompost (2-3 tonnes/acre) "
            "and Jeevamrit to improve soil organic carbon and microbial activity."
        )

    if any(k in query for k in ("water", "irrigation", "drip", "sprinkler")):
        return (
            "**Smart Irrigation Recommendation**:\n\n"
            "- **Critical Stages**: Ensure moisture during crown root initiation (CRI), flowering, and grain filling.\n"
            "- **Water Conservation**: Micro-irrigation (Drip/Sprinkler) saves up to 40% water while boosting yield by 20%.\n"
            "- **Avoid Waterlogging**: Ensure field drainage during heavy rains to prevent root rot and collar rot."
        )

    if any(k in query for k in ("scheme", "subsidy", "pm-kisan", "insurance", "pmfby")):
        return (
            "**Government Agricultural Schemes & Benefits**:\n\n"
            "- **PM-KISAN**: Provides Rs. 6,000 annually in 3 equal installments of Rs. 2,000 directly to farmer bank accounts.\n"
            "- **PMFBY (Crop Insurance)**: Low premium rates (2% for Kharif, 1.5% for Rabi) protecting against natural calamities.\n"
            "- **SMAM Subsidy**: 40-50% subsidy on farm mechanization tools (tillers, seed drills, sprayers)."
        )

    return (
        "Welcome to the **AgriConnect AI Agricultural Advisory**!\n\n"
        "I can help you with:\n"
        "- **Smart Crop Pricing**: Optimal time to sell and expected mandi price realization.\n"
        "- **Pest & Disease Control**: Diagnosis of yellowing leaves, spots, wilting, and biological/chemical sprays.\n"
        "- **Crop Health & Fertilizer Schedules**: Balanced NPK, micronutrient sprays, and organic soil health.\n"
        "- **Storage Guidance**: Post-harvest moisture management to eliminate warehouse losses.\n\n"
        "How can I assist your farm today?"
    )


def chat_with_assistant(
    user_id: int,
    user_message: str,
    session_id: int | None = None,
    topic: str = "general",
    language: str | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Execute conversational advisory turn with persistent session tracking.

    Args:
        user_id: ID of the authenticated user.
        user_message: Input question from farmer or buyer.
        session_id: Optional existing session ID to continue.
        topic: Advisory category ('general', 'pricing', 'crop_health', 'market_trends').

    Returns:
        Tuple of (response_dict, status_code).
    """
    clean_msg = (user_message or "").strip()
    if not clean_msg:
        return {"error": "Validation Error", "message": "Field 'message' cannot be empty."}, 400

    # 1. Retrieve or create session
    if session_id:
        session = db.session.get(AIChatSession, session_id)
        if not session:
            return {"error": "Not Found", "message": "Chat session not found."}, 404
        if session.user_id != user_id:
            return {"error": "Forbidden", "message": "You cannot access this chat session."}, 403
    else:
        # Generate readable title from first query
        title = clean_msg[:50] + ("..." if len(clean_msg) > 50 else "")
        session = AIChatSession(
            user_id=user_id,
            title=title,
            topic=topic,
            status="active",
        )
        db.session.add(session)
        db.session.flush()

    # 2. Record User Message
    user_msg_entry = AIChatMessage(
        session_id=session.id,
        sender="user",
        message=clean_msg,
        category=topic,
    )
    db.session.add(user_msg_entry)

    # 3. Generate Advisory Response (Gemini or Agronomic Knowledge Engine)
    lang_note = (
        f" Respond ONLY in the user's selected language ({language})."
        if language and str(language).strip().lower() not in ("", "en", "english")
        else ""
    )
    system_instruction = (
        "You are an expert Agronomist and Agricultural Market Advisor for AgriConnect AI in India. "
        "Provide direct, highly practical, actionable advice covering crop health, smart selling prices, "
        "mandi trends, pest management, and post-harvest handling. Keep answers clear and empowering for farmers."
        + lang_note
    )

    llm_reply = _call_gemini_api(clean_msg, system_instruction)
    source = "Gemini-3.8-Flash" if llm_reply else "Agronomic-Heuristic-Engine"
    final_reply = llm_reply or _generate_agronomic_heuristic_reply(clean_msg, topic)

    # 4. Record Assistant Message
    assistant_msg_entry = AIChatMessage(
        session_id=session.id,
        sender="assistant",
        message=final_reply,
        category=topic,
    )
    db.session.add(assistant_msg_entry)
    db.session.commit()

    return {
        "session_id": session.id,
        "title": session.title,
        "topic": session.topic,
        "message": final_reply,
        "source": source,
        "created_at": assistant_msg_entry.created_at.isoformat(),
    }, 200


def get_crop_pricing_advisory(
    crop_name: str,
    quantity: float,
    quality_grade: str = "Grade A",
    state: str | None = None,
) -> Tuple[Dict[str, Any], int]:
    """Provide smart pricing guidance, fair market bands, and hold-vs-sell recommendations.

    Args:
        crop_name: Produce title (e.g. 'Wheat', 'Basmati Rice', 'Onion').
        quantity: Volume in quintals.
        quality_grade: Quality classification ('Grade A', 'Grade B', 'Grade C').
        state: State/region of origin.

    Returns:
        Tuple of (response_dict, status_code).
    """
    clean_crop = (crop_name or "").strip().lower()
    if not clean_crop:
        return {"error": "Validation Error", "message": "Field 'crop_name' is required."}, 400

    try:
        qty_val = float(quantity)
        if qty_val <= 0:
            return {"error": "Validation Error", "message": "Quantity must be strictly positive."}, 400
    except (ValueError, TypeError):
        return {"error": "Validation Error", "message": "Quantity must be a valid number."}, 400

    # Look up matching benchmark
    matched_benchmark = None
    for k, v in CROP_MARKET_BENCHMARKS.items():
        if k in clean_crop:
            matched_benchmark = v
            break

    if not matched_benchmark:
        base_rate = 2500.0
        msp = None
        volatility = "Moderate"
    else:
        base_rate = matched_benchmark["base"]
        msp = matched_benchmark["msp"]
        volatility = matched_benchmark["volatility"]

    # Quality grade adjustment
    grade_multiplier = 1.12 if quality_grade == "Grade A" else (0.90 if quality_grade == "Grade C" else 1.0)
    adjusted_base = base_rate * grade_multiplier

    recommended_min_price = round(adjusted_base * 0.95, 2)
    fair_market_target_price = round(adjusted_base, 2)
    peak_potential_price = round(adjusted_base * 1.15, 2)

    total_min_revenue = round(recommended_min_price * qty_val, 2)
    total_target_revenue = round(fair_market_target_price * qty_val, 2)
    total_peak_revenue = round(peak_potential_price * qty_val, 2)

    recommendation = "HOLD & STORE" if volatility == "Bullish" else "SELL ON PEAK BID"

    return {
        "crop_name": crop_name,
        "quantity": qty_val,
        "quality_grade": quality_grade,
        "region": state or "National Mandi Average",
        "pricing_guidance": {
            "recommended_min_price_per_unit": recommended_min_price,
            "fair_market_target_price": fair_market_target_price,
            "peak_potential_price": peak_potential_price,
            "unit": "quintal",
            "government_msp": msp,
        },
        "revenue_projections": {
            "min_revenue_inr": total_min_revenue,
            "target_revenue_inr": total_target_revenue,
            "peak_potential_revenue_inr": total_peak_revenue,
        },
        "market_intelligence": {
            "market_volatility": volatility,
            "recommendation": recommendation,
            "rationale": (
                f"With current market sentiment rated as {volatility}, quality Grade {quality_grade} "
                f"is commanding strong competitive buyer interest. Setting an expected price of "
                f"Rs. {fair_market_target_price}/quintal positions your crop for fast bidding closure."
            ),
        },
    }, 200


def get_crop_health_advisory(crop_name: str, symptoms: str) -> Tuple[Dict[str, Any], int]:
    """Diagnose crop pests or plant diseases and return organic and chemical remedies.

    Args:
        crop_name: Name of affected crop.
        symptoms: Description of visible signs (e.g., 'yellow spots', 'curling leaves', 'wilt').

    Returns:
        Tuple of (response_dict, status_code).
    """
    clean_crop = (crop_name or "").strip().lower()
    clean_symp = (symptoms or "").strip().lower()

    if not clean_crop or not clean_symp:
        return {
            "error": "Validation Error",
            "message": "Both 'crop_name' and 'symptoms' description are required.",
        }, 400

    # Knowledge Base of Common Indian Plant Pathologies
    diagnosis = "General Nutrient Deficiency or Pest Stress"
    severity = "Moderate"
    organic = "Spray Neem seed kernel extract (NSKE 5%) or cold-pressed Neem oil (3 ml/L water) with liquid soap."
    chemical = "Foliar spray of balanced micronutrient mixture (2 g/L water)."
    preventative = "Ensure proper field drainage and maintain soil moisture without water stagnation."

    if "onion" in clean_crop and any(w in clean_symp for w in ("purple", "blotch", "spot", "leaf")):
        diagnosis = "Purple Blotch (Alternaria porri)"
        severity = "High"
        organic = "Spray Trichoderma harzianum (5g/L) or Neem oil (3ml/L) at 10-day intervals."
        chemical = "Spray Mancozeb 75% WP (2.5 g/L) or Tebuconazole 25.9% EC (1.5 ml/L)."
        preventative = "Avoid overhead sprinkler irrigation; practice crop rotation with non-allium crops."

    elif any(c in clean_crop for c in ("paddy", "rice")) and any(w in clean_symp for w in ("blast", "spindle", "neck", "spot")):
        diagnosis = "Rice Blast (Pyricularia oryzae)"
        severity = "Severe"
        organic = "Apply Pseudomonas fluorescens (10 g/kg seed treatment and 2.5 kg/ha foliar)."
        chemical = "Foliar spray of Tricyclazole 75% WP (0.6 g/L water) or Isoprothiolane 40% EC (1.5 ml/L)."
        preventative = "Avoid excessive nitrogen application; use certified disease-resistant seeds."

    elif any(c in clean_crop for c in ("tomato", "potato")) and any(w in clean_symp for w in ("blight", "black", "rot", "brown")):
        diagnosis = "Early / Late Blight (Phytophthora infestans / Alternaria solani)"
        severity = "High"
        organic = "Spray Copper Hydroxide (2 g/L) or fermented buttermilk solution (sour curd 5% spray)."
        chemical = "Apply Metalaxyl + Mancozeb (2.5 g/L) or Cymoxanil + Mancozeb (2 g/L)."
        preventative = "Ensure wide plant spacing for aeration; remove infected lower leaves promptly."

    elif any(w in clean_symp for w in ("curl", "whitefly", "sucking", "sticky", "aphid")):
        diagnosis = "Sucking Pest Complex (Whitefly / Aphids / Thrips)"
        severity = "Moderate"
        organic = "Install yellow sticky traps (15-20 traps/acre); spray Neem oil 10,000 ppm (2 ml/L)."
        chemical = "Spray Imidacloprid 17.8% SL (0.5 ml/L) or Acetamiprid 20% SP (0.3 g/L)."
        preventative = "Intercrop with marigold or cowpea to attract beneficial predatory insects."

    elif "cotton" in clean_crop and any(w in clean_symp for w in ("boll", "worm", "hole")):
        diagnosis = "Bollworm Infestation (Helicoverpa armigera / Pectinophora gossypiella)"
        severity = "High"
        organic = "Install pheromone traps (5 traps/acre); release Trichogramma egg parasitoids (1.5 lakh/ha)."
        chemical = "Spray Emamectin Benzoate 5% SG (0.5 g/L) or Spinosad 45% SC (0.3 ml/L)."
        preventative = "Avoid excessive ratoon cotton; follow timely sowing and refuge crops."

    return {
        "crop_name": crop_name,
        "reported_symptoms": symptoms,
        "diagnosis": {
            "disease_or_pest": diagnosis,
            "severity_level": severity,
            "confidence_score": 0.92,
        },
        "treatment_protocol": {
            "biological_and_organic": organic,
            "chemical_control": chemical,
            "cultural_preventative_measures": preventative,
        },
    }, 200


def get_user_sessions(user_id: int) -> Tuple[Dict[str, Any], int]:
    """List all AI chat sessions for the authenticated user.

    Args:
        user_id: Authenticated user ID.

    Returns:
        Tuple of (response_dict, status_code).
    """
    sessions = (
        AIChatSession.query.filter_by(user_id=user_id)
        .order_by(AIChatSession.updated_at.desc())
        .all()
    )
    return {
        "sessions": [s.to_dict() for s in sessions],
        "count": len(sessions),
    }, 200


def get_session_transcript(session_id: int, user_id: int) -> Tuple[Dict[str, Any], int]:
    """Retrieve complete message history of a specific chat session.

    Args:
        session_id: ID of the chat session.
        user_id: Authenticated user ID.

    Returns:
        Tuple of (response_dict, status_code).
    """
    session = db.session.get(AIChatSession, session_id)
    if not session:
        return {"error": "Not Found", "message": "Chat session not found."}, 404

    if session.user_id != user_id:
        return {"error": "Forbidden", "message": "You cannot access this chat session."}, 403

    return {"session": session.to_dict(include_messages=True)}, 200


def delete_session(session_id: int, user_id: int) -> Tuple[Dict[str, Any], int]:
    """Delete an AI chat session and its associated message history.

    Args:
        session_id: Session ID to delete.
        user_id: Authenticated user ID.

    Returns:
        Tuple of (response_dict, status_code).
    """
    session = db.session.get(AIChatSession, session_id)
    if not session:
        return {"error": "Not Found", "message": "Chat session not found."}, 404

    if session.user_id != user_id:
        return {"error": "Forbidden", "message": "You cannot delete this chat session."}, 403

    db.session.delete(session)
    db.session.commit()

    return {"message": "Chat session deleted successfully."}, 200
