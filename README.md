# AgriConnect AI

**An Intelligent Farmer-to-Market Direct Trading and Live Bidding Platform**

- **Source Code Repository**: https://github.com/sherlipriyanka/AgriConnectAI
- **Pitch Presentation (6 Slides)**: [AgriConnect_AI_Pitch.pptx](./AgriConnect_AI_Pitch.pptx)

---

## 1. Problem Statement

Indian farmers frequently lose income due to fragmented agricultural supply chains:
- **Predatory Middlemen & Commissions**: Multiple commission agents reduce net farmgate realization.
- **Price Opacity & Lack of Competition**: Farmers often accept single-buyer offers without transparent live bidding or local APMC benchmark visibility.
- **Language & Usability Barriers**: English-only, cluttered interfaces exclude rural producers who operate in regional languages.
- **Payment Delays & Informal Records**: Lack of guaranteed escrow clearing, automated GST/APMC tax invoices, and affordable quality inputs.

---

## 2. Proposed Solution

**AgriConnect AI** connects verified Indian **Farmers** and institutional/commercial **Buyers** on one transparent digital exchange overseen by an **Admin Console**:

- **Direct Farmgate Marketplace & 1-Minute Listing**: Farmers register free and list harvests using quick-tap crop chips; buyers filter by commodity, state, quality grade, and price with zero brokerage deductions.
- **Live Commodity Bidding Floor**: Buyers compete with real-time counter-bids (auto-synced every 5 seconds via REST + Socket.IO); farmers compare offers and click **Accept Offer** for instant order confirmation.
- **Prepaid Escrow Wallet & Automated Billing**: Buyers fund prepaid escrow wallets; accepted bids generate printable/downloadable digital **Tax Invoices** and filterable **CSV Transaction Audit Reports**.
- **22-Language Multilingual UI & AI Voice Assistant**: Complete UI localization across all dashboards and portals (Home, Farmer, Buyer, Bidding, Marketplace, Store, Wallet, Insights, Admin) plus Web Speech API voice input and audio playback across **all 22 constitutionally scheduled Indian languages + English**.
- **Farmer Loyalty Rewards & Subsidized Input Store**: Farmers earn reward points on registration (+50), crop listing (+20), and completed sales (+100), redeemable on tractors, seeds, bio-fertilizers, and sprayers.
- **Admin Governance Console (`/admin`)**: Role-isolated portal for verifying KYC, activating/suspending farmer and buyer accounts, moderating listings, and updating delivery milestones.

---

## 3. Tech Stack

| Layer | Technologies Used |
| --- | --- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router v7 (RBAC routes), Lucide Icons, Chart.js + `react-chartjs-2`, `i18next` + `react-i18next`, Socket.IO Client, Web Speech API (STT + TTS) |
| **Backend API** | Python 3.12, Flask 3.1, 10 modular Flask Blueprints (`backend/app/`), SQLAlchemy ORM (15 normalized tables on SQLite), `Flask-JWT-Extended`, `Werkzeug`, `Flask-CORS` |
| **Real-Time Bidding Server** | Node.js, Express 5, `socket.io`, JWT (`jsonwebtoken`), `bcryptjs` (`server/index.js` on port `4000`) |
| **AI / ML Microservice** | Python Flask (`ai/app.py` on port `5001`), `scikit-learn` (`RandomForestRegressor`, `Ridge`), `pandas`, `numpy`, `google-genai` (Gemini API) + deterministic offline agronomy fallback |
| **Quality & Testing** | ESLint, Vite Production Build, Pytest (`backend/` and `ai/tests/`) |

---

## 4. Datasets

1. **Agmarknet / eNAM Historical Mandi Dataset (`ai/data/sample_market_prices.csv`)**:
   - **Size & Span**: **25,349 daily market records** spanning **365 days**, generated via `ai/data/generate_dataset.py` aligned with **DMI / Agmarknet / eNAM** reporting benchmarks.
   - **Coverage**: 10 major crops (`Wheat`, `Basmati Rice`, `Onion`, `Tomato`, `Potato`, `Mustard`, `Soybean`, `Cotton`, `Maize`, `Gram`) across 12 Indian APMC mandis (`Khanna`, `Lasalgaon`, `Kolar`, `Sehore`, `Karnal`, `Rajkot`, `Indore`, `Agra`, `Guntur`, `Hapur`, `Nashik`, `Ludhiana`).
   - **Fields**: `date`, `crop_name`, `category`, `market_name`, `state`, `district`, `min_price`, `max_price`, `modal_price`, `arrivals_in_qtl`, `demand_rating`.
2. **Application Transactional Seed Data (`backend/seed_demo_data.py`)**:
   - Seeds realistic multi-state farmers, corporate buyers, an isolated platform admin, sample crop consignments, bids, escrow wallets, loyalty tiers, and completed transactions.

---

## 5. AI Tools & Models Used

1. **Crop Price & Demand Forecasting (`ai/prediction/`)**:
   - Supervised `RandomForestRegressor` and `Ridge` regression pipelines predicting 7-, 14-, and 30-day prices with $\pm 1.96 \times \text{RMSE}$ confidence bounds, evaluated using MAE, RMSE, and $R^2$.
2. **Net-Profit Market Recommendation Engine (`ai/recommendation/`)**:
   - Scores candidate APMC mandis using spot prices, freight distance deductions (`₹0.04/quintal/km`), transit risk, and liquidity to rank best net realization.
3. **AgriBot Multilingual AI Assistant (`ai/chatbot/` & `src/pages/AIAssistant.jsx`)**:
   - Dual-mode assistant powered by the **Google Gemini API (`google-genai` SDK)** with an offline agricultural knowledge fallback engine (`ai/chatbot/prompts.py` and `src/utils/aiLanguages.js`).
   - Supports **22 scheduled Indian languages + English** (`hi`, `kn`, `te`, `ta`, `mr`, `gu`, `pa`, `bn`, `ml`, `or`, `as`, `ur`, `sa`, `mai`, `kok`, `ne`, `sd`, `ks`, `doi`, `mni`, `brx`, `sat`, `en`) alongside browser speech recognition (STT) and speech synthesis (TTS).

---

## 6. Setup & Run Instructions

### Prerequisites
- **Node.js** >= 18 and **npm**
- **Python** >= 3.10

### Option A: One-Command Startup (macOS / Linux)
```bash
# 1. Install Node dependencies
npm install

# 2. Set up Python virtual environment and seed SQLite database
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
(cd backend && .venv/bin/python seed_demo_data.py)

# 3. Start Flask API (5000), Socket Server (4000), and Vite Frontend (5173)
./start.sh
```

### Option B: Manual Startup (Individual Services)
```bash
# Terminal 1 — Flask REST API (Port 5000)
cd backend
.venv/bin/python seed_demo_data.py   # initializes/resets SQLite demo database
.venv/bin/python run.py

# Terminal 2 — Node Socket.IO Server (Port 4000)
node server/index.js

# Terminal 3 — AI/ML Microservice (Port 5001, optional if using standalone AI endpoints)
pip install -r ai/requirements.txt
python ai/app.py

# Terminal 4 — React + Vite Frontend (Port 5173)
npm run dev
```

Open **http://localhost:5173** in your browser.

### Environment Variables
Copy `.env.example` to `.env` (and configure `backend/.env` from `backend/.env.example`):
- `FLASK_ENV=development`
- `SECRET_KEY`, `JWT_SECRET_KEY`
- `DATABASE_URL=sqlite:///agriconnect.db`
- `GEMINI_API_KEY` *(optional — offline fallback works automatically without an API key)*

### Verification Checks
```bash
npm run lint          # ESLint check
npm run build         # Production Vite bundle
```

### Seeded Credentials
| Role | Email | Password |
| --- | --- | --- |
| **Farmer** | `balwinder.singh@agriconnect.in` | `Password@123` |
| **Buyer** | `procurement@bigbasket.com` | `Password@123` |
| **Admin (`/admin`)** | `admin@agriconnect.in` | `Admin@123` |
