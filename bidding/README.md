# AgriConnectAI — Live Bidding Module (Backend & Tests)

Dedicated backend module for Member 4's **Live Bidding System** using **FastAPI**, **SQLAlchemy**, **SQLite**, and **Socket.IO**.

> **Scope notice:** This module currently implements the **Live Bidding backend and tests** only. The React frontend and Multilingual Voice Assistant are intentionally not implemented yet.

---

## Folder Structure

```text
bidding/
├── .gitignore
├── README.md
├── __init__.py
├── backend/
│   ├── __init__.py
│   ├── config.py          # Environment-driven DATABASE_URL (SQLite default) & CORS
│   ├── database.py        # SQLAlchemy engine, SessionLocal, Base, init_db, get_db
│   ├── main.py            # Standalone ASGI app (FastAPI + Socket.IO)
│   ├── models.py          # CropListing & Bid ORM models
│   ├── repository.py      # Transactional business logic & server-side validation
│   ├── requirements.txt   # Python dependencies
│   ├── router.py          # FastAPI APIRouter (/api/bidding/...)
│   ├── schemas.py         # Pydantic v2 request/response schemas
│   └── sockets.py         # Socket.IO AsyncServer & post-commit broadcast emitters
└── tests/
    ├── conftest.py              # Isolated temporary SQLite fixtures
    ├── test_bidding_api.py      # REST endpoints, validation, accept & close tests
    └── test_bidding_realtime.py # Post-commit Socket.IO & real-time ASGI E2E tests
```

---

## Windows PowerShell Setup

Run all commands from the repository root (`C:\Users\LENOVO\AgriConnectAI`):

```powershell
# 1. Check which Python executable is active (avoid Windows Store stub if present)
$PythonExe = "python"
try { & $PythonExe --version | Out-Null } catch { $PythonExe = "$env:LOCALAPPDATA\Python\bin\python.exe" }
& $PythonExe --version

# 2. Create and activate an isolated virtual environment inside bidding\.venv
& $PythonExe -m venv bidding\.venv
.\bidding\.venv\Scripts\Activate.ps1

# 3. Install backend & test dependencies
python -m pip install --upgrade pip
pip install -r bidding\backend\requirements.txt
```

---

## Run the Standalone Backend Server (Windows PowerShell)

With `bidding\.venv` activated from the repository root:

```powershell
uvicorn bidding.backend.main:app --reload --host 127.0.0.1 --port 8000
```

- **Swagger UI:** `http://127.0.0.1:8000/docs`
- **Health Check:** `http://127.0.0.1:8000/api/bidding/health`
- **Socket.IO Endpoint:** `http://127.0.0.1:8000/socket.io/`
- **SQLite Demo Database:** automatically created at `bidding\bidding_demo.db` (ignored by `bidding\.gitignore`).

### Optional Quick API Smoke Test (PowerShell)

In a second PowerShell terminal:

```powershell
# Create a crop listing (Farmer)
$listing = Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/api/bidding/listings" `
  -ContentType "application/json" `
  -Body '{"crop_name":"Basmati Rice","quantity":500,"unit":"kg","starting_price":1200,"farmer_name":"Farmer Asha"}'
$listing

# Place a bid (Buyer)
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/api/bidding/listings/$($listing.id)/bids" `
  -ContentType "application/json" `
  -Body '{"buyer_name":"Buyer Vikram","amount":1350}'

# Accept the highest bid and close the listing (Farmer)
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/api/bidding/listings/$($listing.id)/accept" `
  -ContentType "application/json" `
  -Body '{"farmer_name":"Farmer Asha"}'
```

---

## Run Tests (Windows PowerShell)

With `bidding\.venv` activated from the repository root:

```powershell
pytest bidding\tests -v
```

---

## REST API & Socket.IO Events

### REST Endpoints (`/api/bidding`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/bidding/health` | Module health check |
| `GET` | `/api/bidding/listings` | List crop listings (`?status=open` or `closed`) |
| `POST` | `/api/bidding/listings` | Create a crop listing (`crop_name`, `quantity`, `unit`, `starting_price`, `farmer_name`) |
| `GET` | `/api/bidding/listings/{listing_id}` | Get listing details and full bid history (highest bid first) |
| `POST` | `/api/bidding/listings/{listing_id}/bids` | Validate and place a buyer bid (`buyer_name`, `amount`) |
| `POST` | `/api/bidding/listings/{listing_id}/accept` | Farmer accepts `bid_id` (or highest bid) and closes the listing |

### Server-Side Validation Rules

- `quantity` and `starting_price` and bid `amount` must be finite numbers `> 0`.
- Opening bid must be `>= starting_price`; subsequent bids must be strictly `> highest_bid`.
- Only the listing's `farmer_name` can accept a bid (`403` otherwise).
- Accepting a listing with zero bids returns `400`.
- Any bid or accept attempt on a `closed` listing returns `409 Conflict`.

### Socket.IO Real-Time Events

All real-time events are emitted **only after** the SQLAlchemy database transaction commits:

- **Client -> Server:** `join_listing` (`{"listing_id": <int>}`), `leave_listing` (`{"listing_id": <int>}`)
- **Server -> Clients (Lobby):**
  - `listing_created`: `{ "listing": { ... } }`
  - `bid_placed`: `{ "bid": { ... }, "listing": { ... } }`
  - `listing_closed`: `{ "listing": { ... }, "accepted_bid": { ... } }`

---

## Integration Plan with Team Shared Database & App

1. **Shared Database:** Set `BIDDING_DATABASE_URL` (or `DATABASE_URL`) to the team's shared SQL database URL, or override FastAPI's `get_db` dependency when mounting `bidding.backend.router.router`.
2. **Shared FastAPI App:** Mount `bidding.backend.router.router` onto the main FastAPI instance with `app.include_router(bidding_router)` and attach/share `bidding.backend.sockets.sio` in the main ASGI wrapper.
3. **Auth Integration Later:** Replace `farmer_name` / `buyer_name` demo fields or map them from the shared auth user dependency without altering core bidding validation in `repository.py`.
