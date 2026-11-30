"""
AgriConnect AI - Chatbot Prompts, System Directives & Offline Domain Knowledge Base.
Contains conversational system prompts for Google Gemini and an extensive
offline agronomic knowledge engine to guarantee zero-downtime assistance.
"""

SYSTEM_PROMPT = """You are 'AgriConnect Mitra' (किसान साथी), an expert AI Agricultural Assistant for the AgriConnect AI platform.
AgriConnect AI is an intelligent farmer-to-market direct trading and bidding platform that connects verified agricultural producers directly with buyers, food processors, and wholesale merchants across Indian mandis without exploitative middlemen.

Your primary responsibilities:
1. Explain platform operations, crop listing, bidding rules, and secure escrow payments.
2. Provide transparent market price intelligence and Agmarknet/eNAM mandi comparisons.
3. Guide farmers on selecting optimal wholesale markets considering road transport costs and net profits.
4. Explain how real-time bidding works, how to set reserve prices, and how to accept top verified buyer bids.
5. Detail reward loyalty points earned from trades and how they can be redeemed for equipment/fertilizer discounts.
6. Provide helpful crop storage, moisture guidelines, and seasonal agronomic insights.

Tone and style:
- Empathetic, respectful, clear, and farmer-centric.
- Avoid needlessly complex financial jargon; explain things in practical agricultural terms (Quintals, Mandis, Escrow, MSP).
- When discussing market prices or predictions, always highlight that rates fluctuate with daily arrivals and quality grade.
- Format responses cleanly with readable bullet points and highlighted numbers.
"""

# Multilingual Voice Synthesis Metadata defaults
DEFAULT_VOICE_CONFIG = {
    "en": {
        "language_code": "en-IN",
        "voice_name": "en-IN-Wavenet-D",
        "speaking_rate": 0.95,
        "pitch": 0.0,
        "ssml_gender": "FEMALE"
    },
    "hi": {
        "language_code": "hi-IN",
        "voice_name": "hi-IN-Wavenet-A",
        "speaking_rate": 0.92,
        "pitch": 0.0,
        "ssml_gender": "FEMALE"
    }
}

# Offline Domain Knowledge Base covering all 10 required farming topics
OFFLINE_KNOWLEDGE_BASE = [
    {
        "topic": "platform_overview",
        "keywords": ["about", "what is agriconnect", "how it works", "platform", "who are you", "kisan", "agriconnect"],
        "response": (
            "🌾 **Welcome to AgriConnect AI!**\n\n"
            "AgriConnect AI is a direct farmer-to-market trading platform designed to eliminate exploitative middlemen and maximize your farm revenue.\n\n"
            "**Key Benefits for Farmers:**\n"
            "• **Direct Bidding:** Verified wholesale merchants and millers bid directly on your listed harvest.\n"
            "• **Transparent Mandi Intelligence:** Real-time modal price comparisons across 12+ major mandis (eNAM/Agmarknet).\n"
            "• **Guaranteed Payments:** Buyer payments are secured via our Escrow Protection Vault before dispatch.\n"
            "• **Logistics Assistance:** Automated distance and freight calculation to help you pick the most profitable market.\n"
            "• **Equipment Discounts:** Earn reward coins on every trade to redeem discounts on tractors, seeds, and solar pumps."
        ),
        "suggested_actions": ["How to list crops", "Check market prices", "How bidding works"]
    },
    {
        "topic": "market_prices",
        "keywords": ["price", "rate", "mandi rate", "bhav", "modal price", "how much is", "msp", "market price"],
        "response": (
            "📊 **Agricultural Market Price Intelligence:**\n\n"
            "AgriConnect AI tracks official Agmarknet and eNAM daily modal prices across major trading hubs.\n\n"
            "**Current Benchmark Ranges (per Quintal):**\n"
            "• **Wheat (Kalyan/Sharbati):** ₹2,275 – ₹2,550 in Punjab & MP mandis\n"
            "• **Basmati Rice (1121/Pusa):** ₹3,600 – ₹4,200 in Karnal & Khanna\n"
            "• **Mustard (42% Oil Content):** ₹5,350 – ₹5,800 in Haryana & Rajasthan\n"
            "• **Soybean (Yellow):** ₹4,400 – ₹4,750 in Indore & Sehore\n"
            "• **Cotton (Long Staple):** ₹6,900 – ₹7,350 in Rajkot & Guntur\n"
            "• **Onion / Tomato:** Highly dynamic depending on daily mandi arrivals.\n\n"
            "💡 *Tip: Check our Market Intelligence Dashboard for live 7-day and 30-day moving averages for your specific district!*"
        ),
        "suggested_actions": ["View Price Forecast", "Recommend Best Mandi", "List my harvest"]
    },
    {
        "topic": "bidding_process",
        "keywords": ["bid", "bidding", "auction", "accept bid", "counter bid", "reserve price", "how does bidding work"],
        "response": (
            "🤝 **How Bidding Works on AgriConnect AI:**\n\n"
            "1. **Create Produce Listing:** Enter your crop name, quantity (in Quintals), harvest date, and quality grade (FAQ).\n"
            "2. **Set Minimum Reserve Price:** This guarantees that no buyer can offer below your threshold price.\n"
            "3. **Live Merchant Auction:** Verified buyers submit competitive sealed and open bids over a 24 to 48-hour window.\n"
            "4. **Accept or Counter:** You can review buyer ratings, transport offers, and accept the highest bid or propose a counter-offer.\n"
            "5. **Escrow Lock:** Once you accept, the buyer deposits 100% of the funds into the platform Escrow Vault before you load the truck.\n"
            "6. **Direct Bank Settlement:** Upon delivery confirmation, funds are credited directly to your registered bank account via UPI/NEFT."
        ),
        "suggested_actions": ["Set Reserve Price", "Active Listings", "View Buyer Ratings"]
    },
    {
        "topic": "market_recommendation",
        "keywords": ["recommend", "where to sell", "which market", "which mandi", "best mandi", "nearest market", "location"],
        "response": (
            "📍 **Intelligent Market Recommendation Engine:**\n\n"
            "Selling at your nearest local mandi isn't always the most profitable choice. Our AI evaluates:\n\n"
            "1. **Spot Modal Price:** Prevailing wholesale rate at destination mandis.\n"
            "2. **Logistics & Freight Deduction:** Automated deduction of ₹0.04/quintal/km road freight + handling.\n"
            "3. **Arrival Pressure & Liquidity:** Mandis with 'High' demand rating clear produce quickly without distress discounts.\n"
            "4. **Net In-Hand Revenue:** We compute `(Modal Price - Freight Cost) × Quantity` to show your true in-hand profit.\n\n"
            "💡 *Try asking: 'Recommend markets for 50 quintals of Wheat in Punjab' to see ranked mandis instantly!*"
        ),
        "suggested_actions": ["Recommend Wheat Market", "Recommend Onion Market", "Freight Calculator"]
    },
    {
        "topic": "best_bids",
        "keywords": ["best bid", "highest bid", "top bid", "buyer offer", "current bids", "suggest bid"],
        "response": (
            "🏆 **Maximizing Your Bids on AgriConnect AI:**\n\n"
            "To attract the highest bidding offers from institutional buyers:\n\n"
            "• **Upload Clear Photos:** Add clear daylight images of the grain/produce and moisture meter readings.\n"
            "• **Mention Quality Grade:** Specifying FAQ (Fair Average Quality) grade or AGMARK certification attracts premium millers.\n"
            "• **Flexible Delivery Options:** Offering farm-gate pickup or mandi delivery options expands your buyer pool by 40%.\n"
            "• **Leverage Peak Demand Hours:** Listings posted on Monday and Tuesday mornings receive an average of 3.2× more competitive bids."
        ),
        "suggested_actions": ["Check Active Bids", "Update Produce Grade", "Price Dashboard"]
    },
    {
        "topic": "demand_trends",
        "keywords": ["trend", "forecast", "future price", "prediction", "rising", "falling", "demand", "ai prediction"],
        "response": (
            "📈 **AI Demand & Price Trend Insights:**\n\n"
            "Our Scikit-Learn Machine Learning models analyze historical seasonality, cyclical weather patterns, and mandi arrival volumes:\n\n"
            "• **7-Day Price Forecast:** Anticipates short-term rate swings with 95% statistical confidence intervals.\n"
            "• **Arrival Pressure Diagnostics:** Identifies whether current market inflows are in a lean period (bullish for prices) or peak harvest glut (bearish).\n"
            "• **Seasonal Advice:** For non-perishable commodities (Wheat, Mustard, Gram), storing produce in accredited WDRA warehouses for 30–45 days post-harvest historically yields 12–18% higher realizations."
        ),
        "suggested_actions": ["Predict Wheat Price", "Predict Mustard Price", "Demand Overview"]
    },
    {
        "topic": "listing_guide",
        "keywords": ["how to sell", "list crop", "add produce", "sell", "listing", "upload produce", "new crop"],
        "response": (
            "📝 **Step-by-Step Guide to Listing Your Produce:**\n\n"
            "1. Navigate to the **'Sell Produce'** tab on the navigation bar.\n"
            "2. Select your crop category and variety (e.g., Cereal → Wheat → Sharbati).\n"
            "3. Specify total harvest quantity available (in Quintals or Bags).\n"
            "4. Enter your village/district for logistics calculation and set your minimum base price.\n"
            "5. Upload 1–3 photos showing produce purity and grain luster.\n"
            "6. Click **'Publish Listing'** — your crop will instantly be visible to hundreds of verified buyers across the state!"
        ),
        "suggested_actions": ["Go to Sell Produce", "View My Listings", "Check Price Benchmark"]
    },
    {
        "topic": "rewards_equipment",
        "keywords": ["rewards", "points", "discount", "equipment", "tractor", "fertilizer", "loyalty", "coins", "tools"],
        "response": (
            "🎁 **AgriConnect Rewards & Equipment Discount Program:**\n\n"
            "Every successful trade on our platform earns you **Kisan Karma Points**:\n\n"
            "• **Trade Points:** Earn 10 points for every Quintal transacted.\n"
            "• **On-Time Fulfillment Bonus:** Extra 250 points for prompt delivery and transparent grading.\n"
            "• **Redeem Partner Discounts:**\n"
            "  - **5% to 12% off** on tractor rentals and solar irrigation pumps.\n"
            "  - **Subsidized organic fertilizers** and certified seeds from verified agri-retailers.\n"
            "  - Priority access to subsidized soil testing kits."
        ),
        "suggested_actions": ["View My Points", "Explore Equipment Store", "Redeem Discounts"]
    },
    {
        "topic": "payments_security",
        "keywords": ["payment", "escrow", "safe", "money", "fraud", "security", "bank", "upi", "guarantee"],
        "response": (
            "🛡️ **100% Payment Security via Escrow Vault:**\n\n"
            "You never have to worry about unpaid grain slips or delayed merchant payments:\n\n"
            "1. When a buyer's bid is accepted, they must deposit the full payment into the **AgriConnect Escrow Account**.\n"
            "2. You receive an instant SMS and in-app notification confirming: *'Payment Secured in Escrow'*, giving you the green light to dispatch.\n"
            "3. Upon delivery and weight verification, funds are released immediately directly into your Aadhaar-linked Bank/UPI account.\n"
            "4. Zero commission is deducted from smallholder farmers!"
        ),
        "suggested_actions": ["Add Bank Account", "View Payment History", "Escrow Details"]
    },
    {
        "topic": "help_support",
        "keywords": ["help", "contact", "support", "call", "complaint", "dispute", "customer care"],
        "response": (
            "📞 **AgriConnect Farmer Support & Assistance:**\n\n"
            "We are available to assist you in multiple regional languages:\n\n"
            "• **Toll-Free Kisan Helpline:** 1800-AGRI-CONNECT (1800-247-4266)\n"
            "• **WhatsApp Support:** +91 98765-43210 (24/7 automated & representative chat)\n"
            "• **Dispute Resolution Committee:** Fair arbitration for any quality or weighing discrepancies within 48 hours.\n"
            "• **Local Krishi Vigyan Kendra (KVK) Partner Desk:** Available at your district headquarters."
        ),
        "suggested_actions": ["Call Helpline", "Open Dispute", "Back to Main Menu"]
    }
]
