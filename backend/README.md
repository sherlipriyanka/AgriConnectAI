# AgriConnect AI - Backend API Documentation 🌾🚜

**An Intelligent Farmer-to-Market Direct Trading and Bidding Platform**  
*Phase 11 - Production Ready Backend | Hackathon Architecture*

---

## 📋 Overview

**AgriConnect AI** solves critical inefficiencies in the agricultural supply chain by directly connecting Indian farmers with commercial buyers, institutional procurers, and food processors. By removing predatory intermediaries, providing AI-powered price intelligence, offering transparent competitive bidding, and facilitating instant digital settlements, AgriConnect AI maximizes farmer profits while ensuring reliable procurement for buyers.

### Key Capabilities
- 🔐 **Dual-Role Auth & Profiles**: Secure JWT authentication, role-based access control (Farmer, Buyer, Admin), KYC verification status, and customizable farm/business profiles.
- 📦 **Crop Marketplace & Media Management**: Standardized crop cataloging (wheat, basmati rice, mustard, tomato, onion, cotton, etc.), harvest date tracking, bulk inventory management, multi-image upload with secure local storage.
- 📈 **Competitive Bidding & Order Book Depth**: Real-time bidding engine with counter-offers, instant bid status updates (`pending`, `accepted`, `rejected`, `countered`, `expired`, `cancelled`), and full audit history.
- 🤝 **Deal Closure & Delivery Tracking**: Atomic inventory deduction, automatic closure of sold-out crops, auto-rejection of competing bids, unique reference codes (`TXN-...`), and milestone delivery tracking (`pending` -> `in_transit` -> `delivered`).
- 🏆 **Farmer Rewards & Loyalty Gamification**: Activity-based reward points (+50 signup, +20 listing, +100 trade), automated tier progression (Bronze, Silver, Gold), and partner discount voucher redemption.
- 💳 **Buyer Prepaid Digital Wallet**: Advance wallet deposits (UPI, NetBanking, Card), direct trade checkout with escrow-style settlement, and detailed debit/credit transaction passbooks.
- 🤖 **AI Agricultural Advisory**: Multi-turn chat assistant, intelligent crop pricing guidance (min, target, peak price bands, hold-vs-sell recommendations), and crop pathology / pest diagnostics with organic and chemical controls. Dual-mode architecture supports Google Gemini 3.8 Flash with a built-in domain-rich agronomic knowledge fallback engine.
- 📊 **APMC Mandi Market Intelligence**: APMC market rate lookup mirroring Agmarknet/eNAM data structures, price arbitrage comparison against expected crop prices, 7-day and 30-day historical price trends, and 9-language multilingual translation + Google TTS voice guidance.

---

## 🛠 Tech Stack

- **Language & Runtime**: Python 3.11+
- **Web Framework**: Flask 3.0+
- **ORM / Database**: Flask-SQLAlchemy 3.1+ / SQLite 3 (Forward-compatible with PostgreSQL)
- **Authentication**: Flask-JWT-Extended 4.6+ (HMAC-SHA256 bearer tokens)
- **Security & Password Hashing**: Werkzeug 3.0+ (scrypt / pbkdf2)
- **CORS Handling**: Flask-CORS 4.0+
- **Image Processing**: Pillow (PIL)
- **Testing**: Pytest 8.0+ (83 automated unit, integration, and E2E tests)
- **AI Engine**: Google Gemini API (`google-genai` SDK) with heuristic domain fallback

---

## 📁 Directory Structure

```
backend/
├── app/
│   ├── __init__.py           # Application Factory (create_app), blueprints, error handlers
│   ├── database.py           # Database connection checking and CLI commands
│   ├── extensions.py         # SQLAlchemy, JWTManager, CORS instances
│   ├── models/               # SQLAlchemy ORM models
│   │   ├── base.py           # BaseModel with UUID primary key, timestamps, and to_dict()
│   │   ├── user.py           # User model with role validation and password hashing
│   │   ├── profile.py        # FarmerProfile and BuyerProfile models
│   │   ├── crop.py           # CropListing and CropImage models
│   │   ├── bid.py            # Bid and BidHistory models
│   │   ├── transaction.py    # Transaction model with delivery tracking
│   │   ├── reward.py         # FarmerReward and RewardHistory models
│   │   ├── wallet.py         # Wallet and WalletTransaction models
│   │   ├── ai_chat.py        # AIChatSession and AIChatMessage models
│   │   └── market_price.py   # MandiPriceRecord model for APMC intelligence
│   ├── routes/               # Modular Flask Blueprints (API endpoints)
│   │   ├── auth_routes.py    # /api/auth (Register, Login, Me)
│   │   ├── profile_routes.py # /api/profile (Farmer, Buyer, Public User)
│   │   ├── crop_routes.py    # /api/crops (CRUD, Filters, Images)
│   │   ├── bidding_routes.py # /api/bids (Place, Counter, Accept, Reject)
│   │   ├── transaction_routes.py # /api/transactions (History, Receipts, Delivery)
│   │   ├── reward_routes.py  # /api/rewards (Points, Tiers, Vouchers)
│   │   ├── wallet_routes.py  # /api/wallet (Balance, Deposit, Pay, Passbook)
│   │   ├── ai_routes.py      # /api/ai (Chat, Pricing Advice, Crop Health)
│   │   ├── market_routes.py  # /api/market (Mandi Prices, Trends, Multilingual)
│   │   └── health_routes.py  # /api/health and /api/version
│   ├── services/             # Core business logic services
│   │   ├── auth_service.py   # User registration, authentication, JWT issuing
│   │   ├── profile_service.py # Profile management & KYC verification
│   │   ├── crop_service.py   # Marketplace query engine & image handler
│   │   ├── bidding_service.py # Order book, counter-bidding, trade closing
│   │   ├── transaction_service.py # Settlement, inventory updates, tracking
│   │   ├── reward_service.py # Loyalty points engine, tiers, redemption
│   │   ├── wallet_service.py # Deposit ledger, order checkout, balance locking
│   │   ├── ai_service.py     # Gemini AI & Agronomic Knowledge fallback engine
│   │   └── market_service.py # APMC price tracking, arbitrage, translation, TTS
│   └── utils/                # Security decorators, image utilities, sanitizers
├── docs/
│   └── agriconnect_postman_collection.json # Complete Postman v2.1.0 collection
├── tests/                    # Automated Pytest Suite (83 tests)
│   ├── conftest.py           # Fixtures, test database, authenticated tokens
│   ├── test_health.py        # Health check and root route tests
│   ├── test_auth.py          # Authentication and token issuance tests
│   ├── test_profile.py       # Profile and KYC verification tests
│   ├── test_crop.py          # Marketplace listing, search, and image upload tests
│   ├── test_bidding.py       # Competitive bidding, counter-offer, order book tests
│   ├── test_transactions.py  # Transaction settlement, atomic stock deduction tests
│   ├── test_rewards.py       # Reward points, tier progression, vouchers tests
│   ├── test_wallet.py        # Wallet deposits, checkout, statement tests
│   ├── test_ai.py            # AI advisory, pricing advice, crop pathology tests
│   ├── test_market.py        # Mandi rates, arbitrage comparison, voice translation tests
│   └── test_e2e_integration.py # Master end-to-end user journey test
├── uploads/                  # Crop images and media attachments
├── config.py                 # Multi-environment configuration (Development, Testing, Production)
├── run.py                    # Local development server entrypoint
├── requirements.txt          # Python dependencies
├── .env.example              # Template environment variables
└── README.md                 # Complete documentation
```

---

## 🚀 Quickstart Setup Guide

### 1. Prerequisites
- Python 3.11 or higher installed on your system.

### 2. Create and Activate Virtual Environment
```bash
# In the repository root, navigate to the backend directory:
cd backend

# Windows (PowerShell):
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# macOS / Linux:
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install Required Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
# Windows (PowerShell):
Copy-Item .env.example .env

# macOS / Linux:
cp .env.example .env
```

Edit `.env` if desired:
```ini
FLASK_ENV=development
SECRET_KEY=agriconnect-secret-key-change-in-production
JWT_SECRET_KEY=agriconnect-jwt-super-secret-key
DATABASE_URL=sqlite:///agriconnect.db
CORS_ORIGINS=*
GEMINI_API_KEY=   # (Optional) Add your Google Gemini API key to enable cloud AI
```

### 5. Run the Backend Server
```bash
python run.py
```
The server will boot on `http://127.0.0.1:5000`.

---

## 🧪 Running Automated Tests

The backend includes a comprehensive automated test suite with **83 tests** covering every endpoint, model constraint, transaction state machine, and error condition.

```bash
# Run all tests with verbose output:
pytest tests/ -v

# Run a specific test suite:
pytest tests/test_e2e_integration.py -v
pytest tests/test_crop.py -v
pytest tests/test_bidding.py -v
pytest tests/test_transactions.py -v
pytest tests/test_wallet.py -v
pytest tests/test_ai.py -v
pytest tests/test_market.py -v
```

---

## 📬 Postman Collection

A complete, pre-configured **Postman Collection (v2.1.0)** is included in `backend/docs/agriconnect_postman_collection.json`.

### How to Import:
1. Open Postman.
2. Click **Import** in the top left.
3. Select `backend/docs/agriconnect_postman_collection.json`.
4. The collection will import with 10 categorized folders containing all endpoints and sample JSON payloads.
5. Set the collection variable `baseUrl` to `http://127.0.0.1:5000`.
6. Run the **Login as Farmer** or **Login as Buyer** request — the collection test scripts automatically store the JWT in `{{farmerToken}}` and `{{buyerToken}}` for subsequent authenticated calls!

---

## 📖 Complete API Endpoint Catalog

All protected endpoints require an HTTP `Authorization` header formatted as:  
`Authorization: Bearer <your_jwt_access_token>`

### 1. System & Discovery
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/` | Public | Service discovery, phase status, and documentation catalog |
| `GET` | `/api/health` | Public | Health check and database connectivity probe |
| `GET` | `/api/version` | Public | API version and platform title |

### 2. Authentication & Identity
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register new user (`farmer`, `buyer`, or `admin`) |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password and obtain JWT |
| `GET` | `/api/auth/me` | Bearer Token | Retrieve currently logged-in user profile |

### 3. Profiles & KYC
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/profile/farmer` | Farmer Token | Get authenticated farmer's farm details and KYC status |
| `PUT` | `/api/profile/farmer` | Farmer Token | Update farm size, soil type, irrigation, UPI ID, KYC documents |
| `GET` | `/api/profile/buyer` | Buyer Token | Get authenticated buyer's business/procurement profile |
| `PUT` | `/api/profile/buyer` | Buyer Token | Update company name, GSTIN, business type, procurement categories |
| `GET` | `/api/profile/user/<user_id>` | Bearer Token | Public profile view for trust and transparency |

### 4. Crop Marketplace
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/crops` | Public | Search marketplace with filters (`crop_name`, `category`, `variety`, `min_price`, `max_price`, `state`, `district`, `organic_certified`, `page`, `per_page`) |
| `POST` | `/api/crops` | Farmer Token | Create a new crop listing (awards +20 reward points) |
| `GET` | `/api/crops/my-listings` | Farmer Token | View all listings created by the logged-in farmer |
| `GET` | `/api/crops/<crop_id>` | Public | Get detailed crop view including images, farmer info, and bids |
| `PUT` | `/api/crops/<crop_id>` | Farmer Token | Update crop details, price, or available quantity |
| `DELETE` | `/api/crops/<crop_id>` | Farmer Token | Remove or mark crop listing as closed |
| `POST` | `/api/crops/<crop_id>/images` | Farmer Token | Upload photos (`multipart/form-data`) for a crop listing |

### 5. Competitive Bidding & Order Book
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/bids` | Buyer Token | Place a competitive bid on an active crop listing |
| `GET` | `/api/bids/my-bids` | Buyer Token | View all bids placed by the authenticated buyer |
| `GET` | `/api/bids/crop/<crop_id>` | Public / Auth | View order book depth and bid list for a specific crop |
| `GET` | `/api/bids/incoming` | Farmer Token | View all bids placed on the farmer's crops |
| `PUT` | `/api/bids/<bid_id>` | Buyer Token | Update bid price, quantity, or delivery notes |
| `DELETE` | `/api/bids/<bid_id>` | Buyer Token | Cancel an active bid |
| `POST` | `/api/bids/<bid_id>/accept` | Farmer Token | Accept bid, lock trade, deduce crop inventory, and auto-generate transaction |
| `POST` | `/api/bids/<bid_id>/reject` | Farmer Token | Reject an offer with optional feedback reason |

### 6. Transactions, Settlement & Delivery
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/transactions` | Bearer Token | View transaction history for farmer or buyer with status filtering |
| `GET` | `/api/transactions/<txn_id>` | Bearer Token | View full transaction receipt and invoice details |
| `PATCH` | `/api/transactions/<txn_id>/delivery` | Farmer / Buyer | Update delivery milestone (`pending` -> `in_transit` -> `delivered`) |

### 7. Farmer Loyalty & Rewards
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/rewards` | Farmer Token | View reward points balance, loyalty tier (Bronze/Silver/Gold), and history |
| `POST` | `/api/rewards/redeem` | Farmer Token | Redeem loyalty points for input subsidy vouchers (seeds, fertilizer, equipment) |

### 8. Buyer Digital Wallet
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/wallet` | Buyer Token | Get current wallet balance, currency, and verification status |
| `POST` | `/api/wallet/deposit` | Buyer Token | Top-up wallet balance via simulated UPI, NetBanking, or Card payment |
| `GET` | `/api/wallet/transactions` | Buyer Token | View credit/debit passbook statement and audit trail |
| `POST` | `/api/wallet/pay` | Buyer Token | Direct one-click trade checkout using preloaded wallet balance |

### 9. AI Agricultural Advisory
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/ai/chat` | Bearer Token | Multi-turn conversational farming advisory assistant |
| `POST` | `/api/ai/pricing-advice` | Bearer Token | Smart price guidance, fair market price bands, and hold-vs-sell recommendations |
| `POST` | `/api/ai/crop-health` | Bearer Token | Crop pathology and pest diagnostics with organic & chemical remedies |
| `GET` | `/api/ai/sessions` | Bearer Token | List all user AI conversation sessions |
| `GET` | `/api/ai/sessions/<session_id>` | Bearer Token | View full message history of an AI chat session |
| `DELETE` | `/api/ai/sessions/<session_id>` | Bearer Token | Delete an AI conversation session |

### 10. APMC Mandi Market Intelligence & Multilingual Voice
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/market/mandi-prices` | Public | Query Agmarknet/eNAM APMC mandi rates with commodity/state filters |
| `POST` | `/api/market/compare` | Public | Real-time arbitrage analysis comparing farmer price against mandi modal rates |
| `GET` | `/api/market/trends/<commodity>` | Public | 7-day and 30-day historical price movement curves and volatility analytics |
| `POST` | `/api/market/voice-translate` | Public | Multilingual translation and Google TTS voice synthesis across 9 Indian languages |

---

## 🌐 Supported Indian Agricultural Languages

The multilingual translation and voice engine natively supports:
- **Hindi** (`hi`)
- **Punjabi** (`pa`)
- **Kannada** (`kn`)
- **Telugu** (`te`)
- **Tamil** (`ta`)
- **Marathi** (`mr`)
- **Bengali** (`bn`)
- **Gujarati** (`gu`)
- **English** (`en`)

---

## 🤝 Instructions for Frontend Teammates

1. **Base URL**: Set your API client base URL to `http://127.0.0.1:5000`.
2. **CORS**: CORS is pre-configured to accept requests from all origins (`*`) and supports all standard methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`) with credentials and `Authorization` headers.
3. **Authentication**: After calling `POST /api/auth/login`, store the returned `access_token` in local storage or state. Include it in the `Authorization: Bearer <token>` header for all subsequent protected requests.
4. **Image Uploads**: For `POST /api/crops/<id>/images`, submit as `multipart/form-data` with one or more file fields named `images` (or `image`).
5. **JSON Responses**: All API endpoints return clean, standardized JSON objects with standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `500`).
