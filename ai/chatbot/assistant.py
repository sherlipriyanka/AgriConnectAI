"""
AgriConnect AI - Intelligent Conversational Agricultural Assistant.
Provides multi-turn dialogue, real-time market data grounding,
Google Gemini API integration with an offline domain knowledge fallback engine.
Includes voice synthesis attributes ready for multilingual speech UI.
"""

import os
import re
from datetime import datetime
import pandas as pd

from ai.chatbot.prompts import (
    SYSTEM_PROMPT,
    OFFLINE_KNOWLEDGE_BASE,
    DEFAULT_VOICE_CONFIG,
    SUPPORTED_LANGUAGES_22
)
from ai.utils.data_processor import load_market_data
from ai.recommendation.market_recommendation import get_market_recommender
from ai.prediction.price_prediction import get_price_predictor
from ai.prediction.demand_forecasting import get_demand_forecaster

KNOWN_CROPS = [
    "wheat", "basmati rice", "rice", "onion", "tomato", "potato",
    "mustard", "soybean", "cotton", "maize", "gram"
]

KNOWN_MANDIS = [
    "khanna", "lasalgaon", "kolar", "sehore", "karnal",
    "rajkot", "indore", "agra", "guntur", "hapur", "nashik", "ludhiana"
]

class AgriculturalAIAssistant:
    """
    Personal Digital Assistant for farmers on AgriConnect AI.
    """
    def __init__(self, data_path=None):
        self.data_path = data_path
        self._market_df = None
        self.conversation_history = []
        self.api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        self._gemini_client = None

        if self.api_key:
            try:
                from google import genai
                self._gemini_client = genai.Client(api_key=self.api_key)
            except Exception as e:
                print(f"[Assistant] Note: Google GenAI client init skipped: {e}")
                self._gemini_client = None

    def _ensure_market_data(self):
        if self._market_df is None:
            self._market_df = load_market_data(self.data_path)

    def _detect_entities(self, message, requested_language=None):
        """
        Extract relevant entities (crop, mandi, quantity, location) and detect
        any of the 22 Indian languages or scripts.
        """
        lower = message.lower()
        detected_crop = None
        
        # Check standard names
        for crop in KNOWN_CROPS:
            if crop in lower:
                detected_crop = "Basmati Rice" if "basmati" in crop or "rice" in crop else crop.title()
                break

        # Check common multilingual Indian crop aliases
        if not detected_crop:
            alias_map = {
                "Wheat": ["gehu", "gehun", "kanak", "kank", "gohum", "godhumai", "godhumalu", "gahu", "गेहूं", "कनक", "ਕਣਕ", "गहू", "গম", "கோதுமை", "గోధుమలు"],
                "Basmati Rice": ["chawal", "dhan", "tandul", "arisi", "bhat", "vari", "चावल", "धान", "ਚੌਲ", "ধান", "அரிசி", "వరి"],
                "Onion": ["pyaz", "pyaaz", "kanda", "dungri", "vengayam", "ullipaya", "erulli", "प्याज", "कांदा", "ਪਿਆਜ਼", "পেঁয়াজ", "வெங்காயம்", "ఉల్లిపాయ"],
                "Tomato": ["tamatar", "thakkali", "tameta", "टमाटर", "ਟਮਾਟਰ", "টমেটো", "தக்காளி", "టమోటా"],
                "Potato": ["aloo", "alu", "batata", "urulaikizhangu", "bangaladumpa", "आलू", "ਆਲੂ", "আলু", "உருளைக்கிழங்கு", "బంగాళాదుంప"],
                "Mustard": ["sarson", "rai", "kadugu", "avalu", "sarisha", "सरसों", "ਸਰ੍ਹੋਂ", "সরিষা", "கடுகு", "ఆవాలు"],
                "Cotton": ["kapas", "paruthi", "pathi", "karpas", "कपास", "ਕਪਾਹ", "তুলা", "பருத்தி", "పత్తి"],
                "Soybean": ["soya", "soyabean", "सोयाबीन", "ਸੋਇਆਬੀਨ", "সয়াবিন"],
                "Maize": ["makka", "makki", "chholia", "mokka", "मक्का", "ਮੱਕੀ", "ভুট্টা", "மக்காச்சோளம்", "మొక్కజొన్న"],
                "Gram": ["chana", "kadala", "sanagalu", "chhola", "चना", "ਛੋਲੇ", "ছোলা", "கொண்டைக்கடலை", "శనగలు"]
            }
            for crop_canonical, aliases in alias_map.items():
                if any(alias in lower or alias in message for alias in aliases):
                    detected_crop = crop_canonical
                    break

        detected_mandi = None
        for mandi in KNOWN_MANDIS:
            if mandi in lower:
                detected_mandi = mandi.title()
                break

        # Quantity detection (e.g., 50 quintals, 100 qtl, 20 bags)
        quantity = None
        qty_match = re.search(r"(\d+(\.\d+)?)\s*(quintal|quintals|qtl|bags|tons|ton|क्विंटल|ਕੁਇੰਟਲ)", lower)
        if qty_match:
            quantity = float(qty_match.group(1))

        # Language resolution across 22 official Indian languages + English
        resolved_lang = "en"
        if requested_language and requested_language.strip().lower() in SUPPORTED_LANGUAGES_22:
            resolved_lang = requested_language.strip().lower()
        else:
            # Script-based character Unicode range detection
            for char in message:
                cp = ord(char)
                if 0x0A00 <= cp <= 0x0A7F: # Gurmukhi / Punjabi
                    resolved_lang = "pa"; break
                elif 0x0980 <= cp <= 0x09FF: # Bengali / Assamese / Manipuri
                    resolved_lang = "bn"; break
                elif 0x0B80 <= cp <= 0x0BFF: # Tamil
                    resolved_lang = "ta"; break
                elif 0x0C00 <= cp <= 0x0C7F: # Telugu
                    resolved_lang = "te"; break
                elif 0x0C80 <= cp <= 0x0CFF: # Kannada
                    resolved_lang = "kn"; break
                elif 0x0A80 <= cp <= 0x0AFF: # Gujarati
                    resolved_lang = "gu"; break
                elif 0x0D00 <= cp <= 0x0D7F: # Malayalam
                    resolved_lang = "ml"; break
                elif 0x0B00 <= cp <= 0x0B7F: # Odia
                    resolved_lang = "or"; break
                elif 0x0600 <= cp <= 0x06FF: # Arabic / Urdu / Kashmiri / Sindhi
                    resolved_lang = "ur"; break
                elif 0x0900 <= cp <= 0x097F: # Devanagari (Hindi / Marathi / Nepali / etc.)
                    resolved_lang = "hi"; break

            if resolved_lang == "en":
                # Romanized phonetic keyword detection
                if any(w in lower for w in ["kisan", "bhav", "mandi", "fasal", "kheti", "daam", "namaste", "gehu", "pyaz", "tamatar"]):
                    resolved_lang = "hi"
                elif any(w in lower for w in ["sat sri akal", "kisaan", "bhaav", "vecho", "kanak"]):
                    resolved_lang = "pa"
                elif any(w in lower for w in ["she शेतकरी", "bhav", "kanda", "sheti", "namaskar"]):
                    resolved_lang = "mr"
                elif any(w in lower for w in ["vanakkam", "vilai", "arisi", "vivasaayi"]):
                    resolved_lang = "ta"
                elif any(w in lower for w in ["namaskaram", "dhara", "raithu"]):
                    resolved_lang = "te"

        return {
            "crop": detected_crop,
            "mandi": detected_mandi,
            "quantity": quantity,
            "language": resolved_lang
        }

    def _lookup_live_price(self, crop_name, mandi_name=None):
        """
        Query actual historical/current dataset for grounded facts.
        """
        self._ensure_market_data()
        df = self._market_df
        subset = df[df["crop_name"].str.lower() == crop_name.lower()]
        if subset.empty:
            return None

        if mandi_name:
            m_sub = subset[subset["market_name"].str.lower() == mandi_name.lower()]
            if not m_sub.empty:
                subset = m_sub

        latest = subset.iloc[-1]
        recent_7 = subset.tail(7)
        avg_7d = round(float(recent_7["modal_price"].mean()), 1)

        return {
            "crop_name": latest["crop_name"],
            "market_name": latest["market_name"],
            "state": latest["state"],
            "modal_price": float(latest["modal_price"]),
            "min_price": float(latest["min_price"]),
            "max_price": float(latest["max_price"]),
            "avg_7d": avg_7d,
            "arrivals": int(latest["arrivals_in_qtl"]),
            "demand": str(latest["demand_rating"]),
            "date": str(latest["date"])[:10]
        }

    def _get_offline_response(self, user_message, entities):
        """
        Intelligent offline agronomic engine matching user queries with domain knowledge & data lookups.
        """
        msg_lower = user_message.lower()
        crop = entities["crop"]
        mandi = entities["mandi"]
        quantity = entities["quantity"]

        # 1. Price queries with detected crop
        if any(w in msg_lower for w in ["price", "rate", "bhav", "cost", "how much"]) and crop:
            info = self._lookup_live_price(crop, mandi)
            if info:
                loc_str = f"in {info['market_name']} Mandi ({info['state']})" if mandi else f"benchmark across mandis (latest at {info['market_name']})"
                text = (
                    f"📊 **Current Market Price for {info['crop_name']} {loc_str}:**\n\n"
                    f"• **Modal Trading Price:** ₹{info['modal_price']:,.0f} per Quintal\n"
                    f"• **Price Spread:** ₹{info['min_price']:,.0f} (Min) — ₹{info['max_price']:,.0f} (Max)\n"
                    f"• **7-Day Rolling Average:** ₹{info['avg_7d']:,.0f}/qtl\n"
                    f"• **Daily Mandi Arrivals:** {info['arrivals']:,} Quintals\n"
                    f"• **Demand Pressure:** **{info['demand']}**\n\n"
                    f"💡 *AgriConnect AI allows you to set a reserve price around ₹{info['modal_price']:,.0f} to attract competitive bids from verified millers.*"
                )
                return {
                    "text": text,
                    "topic": "market_prices",
                    "suggested_actions": [f"Predict {crop} Price", f"Recommend {crop} Markets", "List Produce"]
                }

        # 2. Market recommendation query with crop
        if any(w in msg_lower for w in ["recommend", "where to sell", "which market", "which mandi", "best market"]) and crop:
            try:
                rec_engine = get_market_recommender()
                recs = rec_engine.recommend_markets(
                    crop_name=crop,
                    quantity_qtl=quantity or 50.0,
                    farmer_state=info["state"] if 'info' in locals() and info else "Punjab",
                    top_k=3
                )
                top = recs["recommendations"][0]
                text = (
                    f"📍 **Top Recommended Market for {recs['crop_name']} ({recs['quantity_qtl']} Quintals):**\n\n"
                    f"🏆 **#1 Best Choice: {top['market_name']} Mandi ({top['state']})**\n"
                    f"• **Modal Price:** ₹{top['modal_price']:,.0f}/qtl\n"
                    f"• **Estimated Distance:** {top['distance_km']} km (Road Transit)\n"
                    f"• **Freight Deduction:** ₹{top['transport_cost_per_qtl']}/qtl\n"
                    f"• **Estimated Net In-Hand:** **₹{top['net_price_per_qtl']:,.0f} per Quintal**\n"
                    f"• **Total Estimated Net Revenue:** **₹{top['total_net_realization']:,.0f}**\n"
                    f"• **Demand Rating:** {top['demand_rating']} ({top['arrivals_qtl']:,} qtl arrivals)\n\n"
                    f"💡 *Rationale: {top['recommendation_reason']}*"
                )
                return {
                    "text": text,
                    "topic": "market_recommendation",
                    "suggested_actions": ["Accept Bids", "Book Transport", "Price Forecast"]
                }
            except Exception as e:
                pass

        # 3. Price forecast / prediction query
        if any(w in msg_lower for w in ["predict", "forecast", "future", "trend", "will price rise"]) and crop:
            try:
                predictor = get_price_predictor()
                forecast = predictor.predict_future_prices(crop, mandi, days_ahead=7)
                text = (
                    f"📈 **7-Day Price Forecast for {forecast['crop_name']} ({forecast['market_name']}):**\n\n"
                    f"• **Current Spot Price:** ₹{forecast['current_price']:,.0f}/qtl\n"
                    f"• **7-Day Projected Price:** ₹{forecast['projected_price_at_end']:,.0f}/qtl\n"
                    f"• **Expected Trajectory:** **{forecast['trend_direction']}** ({forecast['expected_change_percent']:+.1f}%)\n"
                    f"• **ML Model Accuracy:** {forecast['metrics']['accuracy_percentage']}%\n\n"
                    f"📌 *{forecast['disclaimer']}*"
                )
                return {
                    "text": text,
                    "topic": "demand_trends",
                    "suggested_actions": ["View Full 30-Day Forecast", "List at Target Price", "Check Mandi Arrivals"]
                }
            except Exception as e:
                pass

        # 4. Keyword matching against comprehensive offline knowledge base
        best_match = None
        max_score = 0

        for item in OFFLINE_KNOWLEDGE_BASE:
            score = sum(1 for kw in item["keywords"] if kw in msg_lower)
            if score > max_score:
                max_score = score
                best_match = item

        if best_match and max_score > 0:
            return {
                "text": best_match["response"],
                "topic": best_match["topic"],
                "suggested_actions": best_match["suggested_actions"]
            }

        # 5. Default welcoming agricultural assistance
        return {
            "text": (
                "🌾 **AgriConnect AI Personal Assistant (Kisan Saathi)**\n\n"
                "I am here to help you get the best value for your crop harvest! Here is how I can assist you today:\n\n"
                "• **Check Market Prices:** Ask *'What is the price of Wheat in Khanna?'*\n"
                "• **Find Most Profitable Mandi:** Ask *'Recommend markets for 100 quintals of Mustard'*\n"
                "• **Future Price Trends:** Ask *'Predict Tomato prices for next week'*\n"
                "• **Bidding & Selling Guide:** Ask *'How does the bidding process work?'*\n"
                "• **Rewards & Equipment:** Ask *'How can I get tractor equipment discounts?'*"
            ),
            "topic": "general_help",
            "suggested_actions": ["Check Market Prices", "Recommend Markets", "How to Sell", "Escrow Protection"]
        }

    def chat(self, user_message, conversation_history=None, language=None):
        """
        Process user message and return structured response with 22-language voice synthesis metadata.
        """
        entities = self._detect_entities(user_message, requested_language=language)
        lang = entities["language"]
        lang_meta = SUPPORTED_LANGUAGES_22.get(lang, SUPPORTED_LANGUAGES_22["en"])
        voice_cfg = {
            "language_code": lang_meta["bcp47"],
            "voice_name": lang_meta["voice_attributes"]["voice_name"],
            "speaking_rate": lang_meta["voice_attributes"]["speaking_rate"],
            "pitch": lang_meta["voice_attributes"]["pitch"],
            "ssml_gender": lang_meta["voice_attributes"]["ssml_gender"],
            "language_name": lang_meta["name"],
            "native_name": lang_meta["native_name"]
        }

        # Update local history
        if conversation_history is not None:
            self.conversation_history = conversation_history

        # Try Gemini API if available
        if self._gemini_client:
            try:
                # Ground prompt with latest context
                grounded_context = ""
                if entities["crop"]:
                    price_info = self._lookup_live_price(entities["crop"], entities["mandi"])
                    if price_info:
                        grounded_context = (
                            f"\n[GROUNDED REAL-TIME DATA] Crop: {price_info['crop_name']}, "
                            f"Mandi: {price_info['market_name']} ({price_info['state']}), "
                            f"Modal Price: ₹{price_info['modal_price']}/qtl, Min: ₹{price_info['min_price']}, Max: ₹{price_info['max_price']}, "
                            f"7-day Avg: ₹{price_info['avg_7d']}, Demand: {price_info['demand']}."
                        )

                lang_instruction = ""
                if lang != "en":
                    lang_instruction = (
                        f"\n[LANGUAGE DIRECTIVE]: The farmer speaks {lang_meta['name']} ({lang_meta['native_name']}). "
                        f"You MUST formulate your response in {lang_meta['name']} ({lang_meta['native_name']}) in its native script "
                        f"using simple, reassuring agricultural phrasing formatted with clear bullet points suitable for voice synthesis read-aloud."
                    )

                gemini_prompt = (
                    f"{SYSTEM_PROMPT}\n\n"
                    f"{lang_instruction}\n\n"
                    f"{grounded_context}\n\n"
                    f"Farmer: {user_message}\n"
                    f"AgriConnect Mitra:"
                )

                response = self._gemini_client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=gemini_prompt
                )

                if response and response.text:
                    reply_text = response.text.strip()
                    self.conversation_history.append({"role": "user", "content": user_message})
                    self.conversation_history.append({"role": "assistant", "content": reply_text})

                    return {
                        "text": reply_text,
                        "topic": "ai_consultation",
                        "suggested_actions": ["Ask another question", "Check Mandi Bhav", "Sell Produce"],
                        "voice_attributes": voice_cfg,
                        "context": {
                            "engine": "gemini",
                            "model": "gemini-2.5-flash",
                            "crop_detected": entities["crop"],
                            "mandi_detected": entities["mandi"],
                            "language": lang,
                            "language_name": lang_meta["name"]
                        }
                    }
            except Exception as e:
                # Log graceful fallback without failing
                print(f"[Assistant] Gemini API unavailable ({e}), engaging offline agronomic knowledge engine.")

        # Fallback to domain knowledge engine
        offline_result = self._get_offline_response(user_message, entities)
        reply_text = offline_result["text"]

        # Prepend localized greeting in native script if non-English
        if lang != "en" and not any(w in reply_text for w in [lang_meta["native_name"], lang_meta["welcome_message"][:10]]):
            reply_text = f"{lang_meta['welcome_message']}\n\n" + reply_text

        self.conversation_history.append({"role": "user", "content": user_message})
        self.conversation_history.append({"role": "assistant", "content": reply_text})

        return {
            "text": reply_text,
            "topic": offline_result["topic"],
            "suggested_actions": offline_result["suggested_actions"],
            "voice_attributes": voice_cfg,
            "context": {
                "engine": "offline_agronomic_engine",
                "crop_detected": entities["crop"],
                "mandi_detected": entities["mandi"],
                "language": lang,
                "language_name": lang_meta["name"],
                "turns_count": len(self.conversation_history) // 2
            }
        }

_assistant_instance = None

def get_agricultural_assistant():
    global _assistant_instance
    if _assistant_instance is None:
        _assistant_instance = AgriculturalAIAssistant()
    return _assistant_instance
