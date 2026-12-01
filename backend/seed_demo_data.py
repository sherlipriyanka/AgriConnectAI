"""Demo Data Seeding Script for AgriConnect AI Platform.

Populates realistic Indian agricultural data:
- 3 Verified Farmers (Punjab, Maharashtra, Karnataka)
- 3 Verified Institutional Buyers (BigBasket, ITC Agri, Haldirams)
- 8 Diverse Crop Listings (Basmati Rice, Sharbati Wheat, Nashik Onions, Tomatoes, etc.)
- Active Competitive Bids (Order Book Depth)
- Pre-settled Transactions with Delivery Tracking
- Buyer Prepaid Wallets (Rs. 2,00,000 - 5,00,000 balance)
- Farmer Loyalty Rewards & Voucher History
- Daily APMC Mandi Price Benchmarks across 8 Indian States
"""

import sys
from datetime import date, datetime, timedelta, timezone
import uuid
from app import create_app
from app.extensions import db
from app.models.ai_chat import AIChatMessage, AIChatSession
from app.models.bidding import Bid, BidHistory
from app.models.crop import CropListing
from app.models.market import MandiPriceRecord
from app.models.profile import BuyerProfile, FarmerProfile
from app.models.reward import FarmerReward, RewardHistory
from app.models.transaction import Transaction
from app.models.user import User
from app.models.wallet import Wallet, WalletTransaction
from app.services.market_service import seed_mandi_benchmarks_if_needed


def seed_database(app=None, reset=True):
    """Seed comprehensive demo data for hackathon presentation."""
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    target_app = app or create_app("development")

    with target_app.app_context():
        if not reset and User.query.first() is not None:
            return
        print("Starting AgriConnect AI Demo Data Seeding...")

        if reset:
            # Ensure clean slate for demo data
            db.drop_all()
            db.create_all()

        # ---------------------------------------------------------
        # 1. System Admin
        # ---------------------------------------------------------
        admin = User(
            email="admin@agriconnect.in",
            role="admin",
            full_name="AgriConnect Platform Admin",
            phone="9800000000",
            state="Delhi",
            district="New Delhi",
            preferred_language="en",
            is_active=True,
        )
        admin.set_password("Admin@123")
        db.session.add(admin)

        # ---------------------------------------------------------
        # 2. Farmers
        # ---------------------------------------------------------
        farmers_data = [
            {
                "email": "balwinder.singh@agriconnect.in",
                "name": "Sardar Balwinder Singh",
                "phone": "9876543210",
                "state": "Punjab",
                "district": "Ludhiana",
                "farm_size": 25.0,
                "crops": "Wheat, Basmati Rice, Mustard",
                "experience": 20,
                "farming_type": "organic",
                "village": "Jagraon",
                "taluk": "Ludhiana West",
                "address": "Farm #14, GT Road, Jagraon, Ludhiana",
                "upi": "balwinder.kisan@oksbi",
                "total_points": 450,
                "current_points": 350,
                "redeemed_points": 100,
                "tier": "Silver",
            },
            {
                "email": "ramesh.patil@agriconnect.in",
                "name": "Ramesh Tukaram Patil",
                "phone": "9876543211",
                "state": "Maharashtra",
                "district": "Nashik",
                "farm_size": 15.0,
                "crops": "Nashik Onion, Grapes, Pomegranate",
                "experience": 14,
                "farming_type": "conventional",
                "village": "Lasalgaon",
                "taluk": "Niphad",
                "address": "Plot 8B, Mandi Road, Lasalgaon, Nashik",
                "upi": "ramesh.patil@icici",
                "total_points": 280,
                "current_points": 280,
                "redeemed_points": 0,
                "tier": "Silver",
            },
            {
                "email": "suresh.gowda@agriconnect.in",
                "name": "Suresh H. Gowda",
                "phone": "9876543212",
                "state": "Karnataka",
                "district": "Kolar",
                "farm_size": 12.0,
                "crops": "Tomatoes, Ragi, Capsicum",
                "experience": 10,
                "farming_type": "natural",
                "village": "Malur",
                "taluk": "Kolar",
                "address": "Gowda Farms, Bypass Road, Malur, Kolar",
                "upi": "suresh.gowda@paytm",
                "total_points": 170,
                "current_points": 170,
                "redeemed_points": 0,
                "tier": "Bronze",
            },
        ]

        farmer_users = []
        for f in farmers_data:
            user = User(
                email=f["email"],
                role="farmer",
                full_name=f["name"],
                phone=f["phone"],
                state=f["state"],
                district=f["district"],
                preferred_language="en",
                is_active=True,
            )
            user.set_password("Password@123")
            db.session.add(user)
            db.session.flush()

            # Profile
            profile = FarmerProfile(
                user_id=user.id,
                farm_size_acres=f["farm_size"],
                primary_crops=f["crops"],
                farming_experience_years=f["experience"],
                farming_type=f["farming_type"],
                village=f["village"],
                taluk=f["taluk"],
                address=f["address"],
                upi_id=f["upi"],
                is_verified=True,
            )
            db.session.add(profile)

            # Loyalty Rewards Account
            reward = FarmerReward(
                farmer_id=user.id,
                total_points=f["total_points"],
                current_points=f["current_points"],
                redeemed_points=f["redeemed_points"],
                tier=f["tier"],
            )
            db.session.add(reward)
            db.session.flush()

            # Reward History entries
            rh1 = RewardHistory(
                reward_id=reward.id,
                points=50,
                event_type="registration",
                description="Welcome to AgriConnect AI registration bonus",
                balance_after=50,
            )
            rh2 = RewardHistory(
                reward_id=reward.id,
                points=20,
                event_type="crop_listing",
                description="Published harvest listing on marketplace",
                balance_after=70,
            )
            rh3 = RewardHistory(
                reward_id=reward.id,
                points=100,
                event_type="trade_completed",
                description="Successfully completed trade with verified buyer",
                balance_after=170,
            )
            db.session.add_all([rh1, rh2, rh3])

            farmer_users.append(user)

        # ---------------------------------------------------------
        # 3. Institutional Buyers
        # ---------------------------------------------------------
        buyers_data = [
            {
                "email": "procurement@bigbasket.com",
                "name": "Vikram Mehta (BigBasket Sourcing)",
                "phone": "9876543220",
                "business_name": "Supermarket Grocery Supplies (BigBasket)",
                "gst_number": "29AABCS1429B1Z2",
                "type": "retailer",
                "delivery_address": "BigBasket Mega Fulfillment Center, Outer Ring Road, Bengaluru",
                "state": "Karnataka",
                "district": "Bengaluru Urban",
                "balance": 350000.0,
            },
            {
                "email": "agri.desk@itc.in",
                "name": "Ananya Sharma (ITC e-Choupal)",
                "phone": "9876543221",
                "business_name": "ITC Agri Business Division",
                "gst_number": "19AAACI1245G1ZM",
                "type": "processor",
                "delivery_address": "ITC Processing Hub, Industrial Area, Pithampur, MP",
                "state": "Madhya Pradesh",
                "district": "Indore",
                "balance": 500000.0,
            },
            {
                "email": "sourcing@haldirams.com",
                "name": "Rajesh Agrawal (Haldirams)",
                "phone": "9876543222",
                "business_name": "Haldiram Snacks Pvt Ltd",
                "gst_number": "27AAACH1984Q1Z8",
                "type": "processor",
                "delivery_address": "Haldiram Factory #4, MIDC Butibori, Nagpur, Maharashtra",
                "state": "Maharashtra",
                "district": "Nagpur",
                "balance": 200000.0,
            },
        ]

        buyer_users = []
        for b in buyers_data:
            user = User(
                email=b["email"],
                role="buyer",
                full_name=b["name"],
                phone=b["phone"],
                state=b["state"],
                district=b["district"],
                preferred_language="en",
                is_active=True,
            )
            user.set_password("Password@123")
            db.session.add(user)
            db.session.flush()

            # Profile
            profile = BuyerProfile(
                user_id=user.id,
                business_name=b["business_name"],
                business_type=b["type"],
                gst_number=b["gst_number"],
                delivery_address=b["delivery_address"],
                is_verified=True,
            )
            db.session.add(profile)

            # Wallet
            wallet = Wallet(
                user_id=user.id,
                balance=b["balance"],
                currency="INR",
                status="active",
            )
            db.session.add(wallet)
            db.session.flush()

            # Initial Wallet Deposit Statement
            ref_code = f"DEP-UPI-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:4].upper()}"
            w_txn = WalletTransaction(
                wallet_id=wallet.id,
                transaction_type="credit",
                amount=b["balance"],
                balance_after=b["balance"],
                reference=ref_code,
                description="Advance procurement deposit for direct crop purchases",
                payment_method="UPI",
            )
            db.session.add(w_txn)

            buyer_users.append(user)

        # ---------------------------------------------------------
        # 4. Crop Listings
        # ---------------------------------------------------------
        f_punjab = farmer_users[0]
        f_maharashtra = farmer_users[1]
        f_karnataka = farmer_users[2]

        today = date.today()

        crops_catalog = [
            {
                "farmer": f_punjab,
                "name": "Pusa 1121 Organic Basmati Rice",
                "category": "Cereals",
                "quantity": 100.0,
                "unit": "quintal",
                "quality_grade": "Organic",
                "price": 3650.0,
                "state": "Punjab",
                "district": "Ludhiana",
                "harvest": (today - timedelta(days=10)).isoformat(),
                "status": "available",
                "desc": "Premium export-quality aromatic Basmati rice, harvested at optimal moisture (<12%). Certified organic, pesticide-free.",
            },
            {
                "farmer": f_punjab,
                "name": "Sharbati Golden Wheat (MP-Punjab Cross)",
                "category": "Cereals",
                "quantity": 250.0,
                "unit": "quintal",
                "quality_grade": "Grade A",
                "price": 2850.0,
                "state": "Punjab",
                "district": "Ludhiana",
                "harvest": (today - timedelta(days=20)).isoformat(),
                "status": "available",
                "desc": "Heavy grain golden wheat with high gluten content, perfect for premium flour milling and baking.",
            },
            {
                "farmer": f_maharashtra,
                "name": "Nashik Red Onion (Export Quality)",
                "category": "Vegetables",
                "quantity": 100.0,
                "unit": "quintal",
                "quality_grade": "Grade A",
                "price": 2100.0,
                "state": "Maharashtra",
                "district": "Nashik",
                "harvest": (today - timedelta(days=5)).isoformat(),
                "status": "under_bidding",
                "desc": "Firm, pungent medium-large red onions dried under sun shade. High shelf life (>4 months in ventilated storage).",
            },
            {
                "farmer": f_maharashtra,
                "name": "Export Grade Thompson Seedless Grapes",
                "category": "Fruits",
                "quantity": 80.0,
                "unit": "quintal",
                "quality_grade": "Organic",
                "price": 5800.0,
                "state": "Maharashtra",
                "district": "Nashik",
                "harvest": (today - timedelta(days=3)).isoformat(),
                "status": "available",
                "desc": "Crisp sweet green grapes with TSS >18 Brix, packed in 5kg export crates with food-grade liners.",
            },
            {
                "farmer": f_karnataka,
                "name": "Kolar Polyhouse Cherry Tomatoes",
                "category": "Vegetables",
                "quantity": 60.0,
                "unit": "quintal",
                "quality_grade": "Grade A",
                "price": 2400.0,
                "state": "Karnataka",
                "district": "Kolar",
                "harvest": (today - timedelta(days=2)).isoformat(),
                "status": "available",
                "desc": "Vine-ripened deep red salad tomatoes grown under protected polyhouse conditions. Uniform shape and high firmness.",
            },
            {
                "farmer": f_karnataka,
                "name": "Organic Finger Millet (Ragi)",
                "category": "Millets",
                "quantity": 90.0,
                "unit": "quintal",
                "quality_grade": "Organic",
                "price": 3200.0,
                "state": "Karnataka",
                "district": "Kolar",
                "harvest": (today - timedelta(days=30)).isoformat(),
                "status": "available",
                "desc": "Nutrient-dense native superfood high in calcium and dietary fiber. Sun-dried and machine cleaned.",
            },
            {
                "farmer": f_punjab,
                "name": "Yellow Mustard Seeds (High Oil Content)",
                "category": "Oilseeds",
                "quantity": 75.0,
                "unit": "quintal",
                "quality_grade": "Grade A",
                "price": 5400.0,
                "state": "Punjab",
                "district": "Ludhiana",
                "harvest": (today - timedelta(days=15)).isoformat(),
                "status": "available",
                "desc": "Bold yellow mustard seeds yielding >42% cold-press oil with characteristic pungent aroma.",
            },
            {
                "farmer": f_maharashtra,
                "name": "Nagpur Mandarin Sweet Oranges",
                "category": "Fruits",
                "quantity": 110.0,
                "unit": "quintal",
                "quality_grade": "Grade A",
                "price": 3300.0,
                "state": "Maharashtra",
                "district": "Nagpur",
                "harvest": (today - timedelta(days=7)).isoformat(),
                "status": "available",
                "desc": "Juicy loose-jacket citrus oranges with balanced sweetness and acidity. Graded by size (65-75mm).",
            },
        ]

        crop_records = []
        for c in crops_catalog:
            crop = CropListing(
                farmer_id=c["farmer"].id,
                crop_name=c["name"],
                category=c["category"],
                quantity=c["quantity"],
                unit=c["unit"],
                quality_grade=c["quality_grade"],
                harvest_date=c["harvest"],
                expected_price_per_unit=c["price"],
                description=c["desc"],
                state=c["state"],
                district=c["district"],
                status=c["status"],
            )
            db.session.add(crop)
            crop_records.append(crop)

        db.session.flush()

        # ---------------------------------------------------------
        # 5. Competitive Bids (Order Book Depth)
        # ---------------------------------------------------------
        basmati = crop_records[0]
        wheat = crop_records[1]
        onion = crop_records[2]

        buyer_bb = buyer_users[0]
        buyer_itc = buyer_users[1]

        # Bids on Basmati (competing order book)
        bid1 = Bid(
            crop_id=basmati.id,
            buyer_id=buyer_bb.id,
            bid_price_per_unit=3550.0,
            quantity=40.0,
            total_bid_amount=142000.0,
            delivery_requirements="Door delivery to BigBasket Delhi Hub",
            delivery_date=(today + timedelta(days=5)).isoformat(),
            status="pending",
        )
        bid2 = Bid(
            crop_id=basmati.id,
            buyer_id=buyer_itc.id,
            bid_price_per_unit=3600.0,
            quantity=50.0,
            total_bid_amount=180000.0,
            delivery_requirements="Direct farm gate pickup by ITC logistics",
            delivery_date=(today + timedelta(days=3)).isoformat(),
            status="pending",
        )
        # Bid on Wheat
        bid3 = Bid(
            crop_id=wheat.id,
            buyer_id=buyer_itc.id,
            bid_price_per_unit=2800.0,
            quantity=100.0,
            total_bid_amount=280000.0,
            delivery_requirements="Delivery at ITC Milling Plant, Indore",
            delivery_date=(today + timedelta(days=7)).isoformat(),
            status="pending",
        )
        db.session.add_all([bid1, bid2, bid3])

        # ---------------------------------------------------------
        # 6. Completed Transaction & Delivery Milestone
        # ---------------------------------------------------------
        trade_bid = Bid(
            crop_id=onion.id,
            buyer_id=buyer_bb.id,
            bid_price_per_unit=2050.0,
            quantity=50.0,
            total_bid_amount=102500.0,
            delivery_requirements="Dispatched via temperature controlled truck",
            delivery_date=(today + timedelta(days=2)).isoformat(),
            status="accepted",
        )
        db.session.add(trade_bid)
        db.session.flush()

        txn_ref = f"TXN-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M')}-{uuid.uuid4().hex[:6].upper()}"
        txn = Transaction(
            transaction_reference=txn_ref,
            crop_id=onion.id,
            bid_id=trade_bid.id,
            farmer_id=f_maharashtra.id,
            buyer_id=buyer_bb.id,
            crop_name=onion.crop_name,
            quantity=50.0,
            unit=onion.unit,
            unit_price=2050.0,
            total_amount=102500.0,
            payment_status="completed",
            delivery_status="in_transit",
            status="active",
            notes="Order confirmed. In transit from Lasalgaon to Bengaluru.",
        )
        db.session.add(txn)

        # ---------------------------------------------------------
        # 7. AI Advisory Chat Sample
        # ---------------------------------------------------------
        ai_session = AIChatSession(
            user_id=f_punjab.id,
            title="Paddy Blast Treatment Advice",
        )
        db.session.add(ai_session)
        db.session.flush()

        m1 = AIChatMessage(
            session_id=ai_session.id,
            sender="user",
            message="My Basmati leaves show spindle-shaped lesions with gray centers. What should I spray?",
        )
        m2 = AIChatMessage(
            session_id=ai_session.id,
            sender="assistant",
            message="These symptoms indicate **Rice Blast (Magnaporthe oryzae)**.\n\n"
            "**Recommended Action:**\n"
            "1. **Chemical Spray**: Tricyclazole 75% WP @ 0.6 g/L water, or Azoxystrobin 18.2% + Difenoconazole 11.4% SC @ 1 ml/L.\n"
            "2. **Organic Control**: Spray *Pseudomonas fluorescens* @ 5 g/L early morning.\n"
            "3. **Agronomic Care**: Drain standing water temporarily and avoid excessive urea.",
        )
        db.session.add_all([m1, m2])

        # ---------------------------------------------------------
        # 8. Seed Mandi Price Records
        # ---------------------------------------------------------
        seed_mandi_benchmarks_if_needed()

        db.session.commit()

        print("=" * 65)
        print("SUCCESS: AgriConnect AI Demo Data Seeded Successfully!")
        print("=" * 65)
        print("DEMO USERS (Password for all: 'Password@123'):")
        print("  Farmers:")
        print("    1. balwinder.singh@agriconnect.in (Punjab - Basmati, Wheat)")
        print("    2. ramesh.patil@agriconnect.in    (Maharashtra - Onions, Grapes)")
        print("    3. suresh.gowda@agriconnect.in   (Karnataka - Tomatoes, Ragi)")
        print("  Buyers (Preloaded with Rs. 2.0L - 5.0L Wallets):")
        print("    1. procurement@bigbasket.com     (BigBasket Sourcing)")
        print("    2. agri.desk@itc.in              (ITC e-Choupal)")
        print("    3. sourcing@haldirams.com        (Haldirams)")
        print("  Admin:")
        print("    1. admin@agriconnect.in          (Platform Admin)")
        print("Active Crops Seeded: 8 listings")
        print("Active Bids: 3 competing bids in order book")
        print("Completed Trades: 1 in-transit order")
        print("Mandi Benchmarks: 8 states benchmarked")
        print("=" * 65)


if __name__ == "__main__":
    seed_database()
