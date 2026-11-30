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

# 22 Official Indian Scheduled Languages (Eighth Schedule of Indian Constitution) + English
SUPPORTED_LANGUAGES_22 = {
    "hi": {
        "code": "hi",
        "bcp47": "hi-IN",
        "name": "Hindi",
        "native_name": "हिन्दी",
        "welcome_message": "🌾 नमस्ते किसान साथी! मैं एग्रीकनेक्ट एआई का डिजिटल सहायक हूँ। मुझसे मंडी भाव, फसल बिक्री और बोली प्रक्रिया के बारे में पूछें।",
        "sample_question": "खन्ना मंडी में गेहूं का क्या भाव है?",
        "voice_attributes": {"language_code": "hi-IN", "voice_name": "hi-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "pa": {
        "code": "pa",
        "bcp47": "pa-IN",
        "name": "Punjabi",
        "native_name": "ਪੰਜਾਬੀ",
        "welcome_message": "🌾 ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਕਿਸਾਨ ਵੀਰੋ! ਮੈਂ ਐਗਰੀਕਨੈਕਟ ਏਆਈ ਦਾ ਡਿਜੀਟਲ ਸਹਾਇਕ ਹਾਂ। ਮੰਡੀ ਦੇ ਭਾਅ, ਫਸਲ ਵੇਚਣ ਅਤੇ ਬੋਲੀ ਪ੍ਰਕਿਰਿਆ ਬਾਰੇ ਜਾਣਕਾਰੀ ਲਵੋ।",
        "sample_question": "ਖੰਨਾ ਮੰਡੀ ਵਿੱਚ ਕਣਕ ਦਾ ਕੀ ਭਾਅ ਹੈ?",
        "voice_attributes": {"language_code": "pa-IN", "voice_name": "pa-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "mr": {
        "code": "mr",
        "bcp47": "mr-IN",
        "name": "Marathi",
        "native_name": "मराठी",
        "welcome_message": "🌾 नमस्कार शेतकरी मित्रा! मी ॲग्रीकनेक्ट एआय डिजिटल सहाय्यक आहे. बाजारभाव, बोली पद्धत आणि पीक विक्रीबद्दल विचारा.",
        "sample_question": "लासलगाव बाजारात कांद्याचा काय भाव आहे?",
        "voice_attributes": {"language_code": "mr-IN", "voice_name": "mr-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "bn": {
        "code": "bn",
        "bcp47": "bn-IN",
        "name": "Bengali",
        "native_name": "বাংলা",
        "welcome_message": "🌾 নমস্কার কৃষক বন্ধু! আমি এগ্রিকানেক্ট এআই ডিজিটাল সহকারী। বাজারদর, বিডিং ও ফসল বিক্রয় সম্পর্কে জিজ্ঞাসা করুন।",
        "sample_question": "আজকের ধানের এবং গমের বাজার দর কত?",
        "voice_attributes": {"language_code": "bn-IN", "voice_name": "bn-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "gu": {
        "code": "gu",
        "bcp47": "gu-IN",
        "name": "Gujarati",
        "native_name": "ગુજરાતી",
        "welcome_message": "🌾 નમસ્તે ખેડૂત મિત્ર! હું એગ્રીકનેક્ટ એઆઈ ડિજિટલ સહાયક છું. માર્કેટ યાર્ડના ભાવો અને હરાજી પ્રક્રિયા વિશે પૂછો.",
        "sample_question": "રાજકોટ માર્કેટ યાર્ડમાં કપાસનો ભાવ શું છે?",
        "voice_attributes": {"language_code": "gu-IN", "voice_name": "gu-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "ta": {
        "code": "ta",
        "bcp47": "ta-IN",
        "name": "Tamil",
        "native_name": "தமிழ்",
        "welcome_message": "🌾 வணக்கம் விவசாய தோழரே! அக்ரிகனெக்ட் ஏஐ உதவியாளர். சந்தை விலைகள் மற்றும் ஏல முறை பற்றி கேளுங்கள்.",
        "sample_question": "குண்டூர் சந்தையில் பருத்தி விலை என்ன?",
        "voice_attributes": {"language_code": "ta-IN", "voice_name": "ta-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "te": {
        "code": "te",
        "bcp47": "te-IN",
        "name": "Telugu",
        "native_name": "తెలుగు",
        "welcome_message": "🌾 నమస్కారం రైతు మిత్రమా! నేను అగ్రికనెక్ట్ ఏఐ సహాయకుడిని. మార్కెట్ ధరలు మరియు వేలం వివరాలు తెలుసుకోండి.",
        "sample_question": "గుంటూరు మార్కెట్లో పత్తి ధర ఎంత?",
        "voice_attributes": {"language_code": "te-IN", "voice_name": "te-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "kn": {
        "code": "kn",
        "bcp47": "kn-IN",
        "name": "Kannada",
        "native_name": "ಕನ್ನಡ",
        "welcome_message": "🌾 ನಮಸ್ಕಾರ ರೈತ ಮಿತ್ರರೇ! ನಾನು ಅಗ್ರಿಕನೆಕ್ಟ್ ಎಐ ಸಹಾಯಕ. ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು ಹರಾಜು ಪ್ರಕ್ರಿಯೆ ಕುರಿತು ವಿಚಾರಿಸಿ.",
        "sample_question": "ಕೋಲಾರ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಟೊಮೆಟೊ ಬೆಲೆ ಎಷ್ಟು?",
        "voice_attributes": {"language_code": "kn-IN", "voice_name": "kn-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "ml": {
        "code": "ml",
        "bcp47": "ml-IN",
        "name": "Malayalam",
        "native_name": "മലയാളം",
        "welcome_message": "🌾 നമസ്കാരം കർഷക സുഹൃത്തേ! അഗ്രികണക്ട് എഐ ഡിജിറ്റൽ അസിസ്റ്റന്റിലേക്ക് സ്വാഗതം. വിപണി നിരക്കുകളെക്കുറിച്ച് ചോദിക്കൂ.",
        "sample_question": "വിപണിയിലെ ഏറ്റവും പുതിയ നിരക്കുകൾ അറിയാമോ?",
        "voice_attributes": {"language_code": "ml-IN", "voice_name": "ml-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "or": {
        "code": "or",
        "bcp47": "or-IN",
        "name": "Odia",
        "native_name": "ଓଡ଼ିଆ",
        "welcome_message": "🌾 ନମସ୍କାର କୃଷକ ଭାଇ! ମୁଁ ଏଗ୍ରିକନେକ୍ଟ ଏଆଇ ସହାୟକ। ମଣ୍ଡି ଦର ଏବଂ ବିକ୍ରୟ ପ୍ରକ୍ରିୟା ବିଷୟରେ ପଚାରନ୍ତୁ।",
        "sample_question": "ବଜାରରେ ଆଜିର ମଣ୍ଡି ଦର କେତେ?",
        "voice_attributes": {"language_code": "or-IN", "voice_name": "or-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "as": {
        "code": "as",
        "bcp47": "as-IN",
        "name": "Assamese",
        "native_name": "অসমীয়া",
        "welcome_message": "🌾 নমস্কাৰ কৃষক ভাই! মই এগ্ৰিকানেক্ট এআই সহায়ক। বজাৰৰ মূল্য আৰু নিলাম প্ৰক্ৰিয়াৰ বিষয়ে সোধক।",
        "sample_question": "মণ্ডিত শস্যৰ আজিৰ মূল্য কিমান?",
        "voice_attributes": {"language_code": "as-IN", "voice_name": "as-IN-Standard-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "ur": {
        "code": "ur",
        "bcp47": "ur-IN",
        "name": "Urdu",
        "native_name": "اردو",
        "welcome_message": "🌾 آداب کسان بھائی! میں ایگری کنیکٹ اے آئی ڈیجیٹل اسسٹنٹ ہوں۔ منڈی بھاؤ اور بولی کے بارے میں پوچھیں۔",
        "sample_question": "منڈی میں گندم کی موجودہ قیمت کیا ہے؟",
        "voice_attributes": {"language_code": "ur-IN", "voice_name": "ur-IN-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "mai": {
        "code": "mai",
        "bcp47": "mai-IN",
        "name": "Maithili",
        "native_name": "मैथिली",
        "welcome_message": "🌾 प्रणाम किसान बंधु! हम एग्रीकनेक्ट एआई सहायक छी। मंडी केर भाव आ फसल बिक्री लेल पुछू।",
        "sample_question": "मंडी मे गेहूं आ धान के भाव कते छैक?",
        "voice_attributes": {"language_code": "hi-IN", "voice_name": "hi-IN-Wavenet-B", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "sat": {
        "code": "sat",
        "bcp47": "sat-IN",
        "name": "Santali",
        "native_name": "ᱥᱟᱱᱛᱟᱲᱤ",
        "welcome_message": "🌾 ᱡᱚᱦᱟᱨ ᱪᱟᱹᱥᱤ ᱵᱚᱭᱦᱟ! ᱤᱧ ᱮᱜᱽᱨᱤᱠᱚᱱᱮᱠᱴ ᱮᱟᱭᱤ ᱜᱚᱲᱚᱭᱤᱡ ᱠᱟᱱᱟᱹᱧ᱾ ᱵᱟᱡᱟᱨ ᱫᱚᱨ ᱵᱟᱵᱚᱛ ᱠᱩᱞᱤᱭᱤᱧ ᱢᱮ᱾",
        "sample_question": "ᱵᱟᱡᱟᱨ ᱨᱮ ᱜᱩᱦᱩᱢ ᱨᱮᱱᱟᱜ ᱫᱚᱨ ᱛᱤᱱᱟᱹᱜ?",
        "voice_attributes": {"language_code": "bn-IN", "voice_name": "bn-IN-Standard-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "ks": {
        "code": "ks",
        "bcp47": "ks-IN",
        "name": "Kashmiri",
        "native_name": "کٲشُر",
        "welcome_message": "🌾 سلام زمیندار صٲب! بہٕ چھُس ایگریکنیکٹ اے آئی مددگار۔ منڈی بھاو کٔریو معلوٗم۔",
        "sample_question": "منڈی منٛز کیا چھُ گنٛمُک بھاو؟",
        "voice_attributes": {"language_code": "ur-IN", "voice_name": "ur-IN-Standard-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "ne": {
        "code": "ne",
        "bcp47": "ne-NP",
        "name": "Nepali",
        "native_name": "नेपाली",
        "welcome_message": "🌾 नमस्ते किसान साथी! म एग्रीकनेक्ट एआई डिजिटल सहायक हुँ। मन्डी मूल्य र बाली बिक्री बारे सोध्नुहोस्।",
        "sample_question": "बजारमा गहुँको आजको मूल्य कति छ?",
        "voice_attributes": {"language_code": "ne-NP", "voice_name": "ne-NP-Wavenet-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "sd": {
        "code": "sd",
        "bcp47": "sd-IN",
        "name": "Sindhi",
        "native_name": "سنڌي",
        "welcome_message": "🌾 ست شري اڪال ھاري ڀاءُ! مان ايگريڪنيڪٽ اي آءِ مددگار آھيان۔ منڊي جا اگھ پڇو۔",
        "sample_question": "منڊي ۾ ڪڻڪ جو اڄوڪو اگهه ڇا آهي؟",
        "voice_attributes": {"language_code": "hi-IN", "voice_name": "hi-IN-Standard-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "kok": {
        "code": "kok",
        "bcp47": "kok-IN",
        "name": "Konkani",
        "native_name": "कोंकणी",
        "welcome_message": "🌾 नमस्कार शेतकार भावांनो! हांव ॲग्रीकनेक्ट एआय सहाय्यक। बाजारांतले दर आनी लिलावाविशीं विचारात।",
        "sample_question": "बाजारांत आयचो पीक दर कितलो आसा?",
        "voice_attributes": {"language_code": "mr-IN", "voice_name": "mr-IN-Standard-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "doi": {
        "code": "doi",
        "bcp47": "doi-IN",
        "name": "Dogri",
        "native_name": "डोगरी",
        "welcome_message": "🌾 नमस्ते किसान भराओ! मैं एग्रीकनेक्ट एआई सहायक आं। मंडी दे भाव ते फसल बिक्री बारे पुच्छो।",
        "sample_question": "मंडी च कनक दा केह् भाव ऐ?",
        "voice_attributes": {"language_code": "hi-IN", "voice_name": "hi-IN-Standard-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "mni": {
        "code": "mni",
        "bcp47": "mni-IN",
        "name": "Manipuri",
        "native_name": "মৈতৈলোন্",
        "welcome_message": "🌾 ꯈꯨꯔꯨꯝꯖꯔꯤ ꯂꯧꯃꯤ ꯃꯔꯨꯞ! ꯑꯩꯍꯥꯛ ꯑꯦꯒ꯭ꯔꯤꯀꯅꯦꯛꯇ ꯑꯦꯑꯥꯏ ꯃꯇꯦꯡ ꯄꯥꯡꯂꯤꯕꯅꯤ। ꯃꯃꯜ ꯍꯪꯕꯤꯌꯨ।",
        "sample_question": "ꯀꯩꯊꯦꯜꯗ ꯐꯧ ꯑꯃꯁꯨꯡ ꯒꯦꯍꯨꯒꯤ ꯃꯃꯜ ꯀꯌꯥꯅꯣ?",
        "voice_attributes": {"language_code": "bn-IN", "voice_name": "bn-IN-Standard-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "brx": {
        "code": "brx",
        "bcp47": "brx-IN",
        "name": "Bodo",
        "native_name": "बड़ो",
        "welcome_message": "🌾 खुलुमबाय आबादारी बिदा-फंबाय! आं एग्रिकनेक्ट एआई हेफाजाबगिरि। हाजारनि बेसेन सोंनो हागोन।",
        "sample_question": "हाथराव माइ आरो गहनि बेसेना बेसेबां?",
        "voice_attributes": {"language_code": "as-IN", "voice_name": "as-IN-Standard-A", "speaking_rate": 0.92, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "sa": {
        "code": "sa",
        "bcp47": "sa-IN",
        "name": "Sanskrit",
        "native_name": "संस्कृतम्",
        "welcome_message": "🌾 नमो नमः कृषक बन्धो! अहम् एग्रीकनेक्ट एआई डिजिटल सहायकः अस्मि। विपणि मूल्यानि पृच्छतु।",
        "sample_question": "विपणौ गोधूमस्य मूल्यं किम् अस्ति?",
        "voice_attributes": {"language_code": "hi-IN", "voice_name": "hi-IN-Wavenet-D", "speaking_rate": 0.90, "pitch": 0.0, "ssml_gender": "FEMALE"}
    },
    "en": {
        "code": "en",
        "bcp47": "en-IN",
        "name": "English",
        "native_name": "English (India)",
        "welcome_message": "🌾 Welcome Farmer! I am your AgriConnect AI digital assistant. Ask me about mandi prices, profitable markets, bidding, and equipment discounts.",
        "sample_question": "What is the price of Wheat in Khanna?",
        "voice_attributes": {"language_code": "en-IN", "voice_name": "en-IN-Wavenet-D", "speaking_rate": 0.95, "pitch": 0.0, "ssml_gender": "FEMALE"}
    }
}

DEFAULT_VOICE_CONFIG = {k: v["voice_attributes"] for k, v in SUPPORTED_LANGUAGES_22.items()}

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
