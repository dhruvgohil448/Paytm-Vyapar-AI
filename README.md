# Paytm Vyapar AI

Merchant co-pilot for Indian kirana stores (**Gohil Kirana Store** demo), combining daily khata & cash management, inventory forecasting with category-level vendor comparison, working-capital restock credit, Paytm-gated WhatsApp offers, shop insurance, and **Sahayak** — a Hindi/Hinglish voice and chat assistant.

The backend is FastAPI backed by PostgreSQL (merchants, inventory, loans, campaigns, and settlement ledger) and Redis (Paytm Soundbox state on `soundbox/{device_id}/state` and deep-link nonces). Paytm, WhatsApp, and the NBFC use sandbox adapters speaking the same JSON contracts, with optional Gemini-powered Hindi/Hinglish voice transcription for Sahayak.

The Expo/React Native app in `mobile/` runs on iOS and Android, and `dashboard/` contains a standalone Vite + React web prototype.

## Features

### Mobile App (`mobile/`)

- **Home — Shop Khata & Cash Till (`HomeScreen`)**
  - **Account balance in bank**: Live Paytm merchant bank balance with show/hide eye toggle; updated automatically by test QR receipts and restock credit disbursements.
  - **Cash in Shop (Galla)**: Modal to set exact drawer cash, add cash, or record expenses (`Set Exact`, `+ Add`, `− Expense`) with quick-amount chips and steppers.
  - **Paytm Today (`PaytmTodaySheet`)**: Bottom sheet listing today's Paytm UPI / Soundbox QR payments (`+ Receive Payment` simulation plus `Test QR +₹` in the header).
  - **Due to Vendors (`VendorDuesSheet`)**: Bottom sheet tracking Pay-on-Delivery orders with one-tap `Mark Paid` settlement.
  - **Pending payment to Paytm**: Quick repayment modal using demo PIN `1234` when restock credit is active.
  - **Restock today, Pending Udhar Reminders, Vendors & Soundbox**: Quick access to low-runway (`RED`) items, bilingual udhar reminders, the 10 Mumbai wholesale vendors (with shop photos and pricing tiers), and live Soundbox counter announcements.

- **Stock & Vendor Comparison (`StockScreen`, `ProductCategoriesScreen`, `ProductScreen`, `AddStockScreen`)**
  - **Fixed search & capsule filters**: Filter inventory by **All**, **Ordered** (merchant vendor orders), **Stock available** (`GREEN` healthy stock), and **Low stock** (`RED` and `YELLOW` items needing restock).
  - **Per-item product categories**: Tapping a stock item opens its varieties/categories (pre-seeded across all 15 SKUs such as Tea, Sugar, Mustard oil, Sunflower oil, Rice, Toor dal, etc.) with a top-right **Add** button to add custom categories and unit restock costs.
  - **Best vendor & delivery timeline**: Selecting a category highlights the lowest-priced wholesaler across 10 Mumbai vendors, unit savings, expected arrival date (`Arriving tomorrow` / delivery days), physical shelf-count correction (`POST /v1/inventory/count`), and checkout (`Pay on delivery` or `Pay with Paytm`).
  - **Add / Restock Stock**: Modal on the Stock tab (item name, quantity & total cost steppers, vendor name, and `Pay on Delivery` vs `Already Paid` status that updates inventory and vendor dues automatically), plus a photo-enabled `AddStockScreen` (`expo-image-picker`) from Home.

- **Restock Credit & Customer Udhar (`CreditScreen`, `UdharScreen`, `RemindLanguageSheet`)**
  - **Restock Credit**: ₹25,000 limit calculated from 30-day Paytm QR sales, per-product credit calculator (15-day tenure at 1.5% interest), instant credit disbursement to the bank account, and active loan repayment progress bars.
  - **Customer Udhar**: Add credit bills, track overdue days, mark udhar as paid, and send English or हिंदी WhatsApp reminders with the shop's Paytm UPI QR code (`Linking` WhatsApp deep links).

- **Paytm Offer Broadcast (`OfferScreen`)**
  - Search shop items and product categories, choose a discount (`10%`–`40% OFF`), customize the voucher code and broadcast message, preview the shop's Paytm offer QR modal, import contacts from the device address book (`expo-contacts`) or add/remove recipients manually, and open pre-filled WhatsApp chats one customer at a time.

- **Shop Profile & Paytm Insurance (`ProfileScreen`, `InsurancePlansScreen`, `InsurancePlanScreen`)**
  - Merchant summary (products, short/close counts, neighbours, Soundbox status, bank balance) and detailed **Paytm Insurance** plans (**Health Saathi** starting at ₹35/month, plus **Shop cover · Counter / Shelf / Store** up to ₹25,00,000 coverage with payouts, exclusions, claim steps, and required documents).

- **Sahayak — Voice & Chat Assistant (`mobile/src/assistant/`)**
  - Draggable floating **Sahayak** button across merchant screens supporting typed and recorded Hindi/Hinglish requests (`expo-audio` + `POST /v1/assistant/transcribe`, with spoken replies via `expo-speech`).
  - Checks bank balance and low stock, walks through vendor & payment selection for restocks, lists/adds udhar customers and triggers WhatsApp reminders, displays the Paytm offer QR, records test QR payments, accepts loans, and navigates screens — always asking confirmation before executing.

## Run the API (`backend/`)

PostgreSQL 16 and Redis 7 must be listening on localhost. With Docker:

```bash
cd backend
docker compose up -d
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Copy `backend/.env.example` to `backend/.env` to configure `DATABASE_URL`, `REDIS_URL`, `PAYTM_LINK_SECRET`, or `GEMINI_API_KEY` (required for Sahayak voice transcription on `POST /v1/assistant/transcribe`). Seeded merchant id: `11111111-1111-4111-8111-111111111111`. OpenAPI specs live in `backend/openapi/` and are served at `/specs/inventory.yaml`, `/specs/whatsapp.yaml`, `/specs/nbfc.yaml`, and `/specs/payments.yaml`.

## Tests and load

PyTest resets the database and Redis, then re-seeds. Run it before a demo, and seed again afterwards.

```bash
cd backend
source .venv/bin/activate
pytest
python -m app.seed
locust -f locustfile.py --headless -u 200 -r 40 -t 30s --host http://127.0.0.1:8000
```

Locust mixes a light morning forecast user with an evening peak of inventory reads, ₹160 repayments, and signed Paytm checkouts against the load-test merchant.

## Mobile demo (`mobile/`)

```bash
cd mobile
npm install
npx expo start
```

iOS Simulator uses `http://localhost:8000`. The Android emulator uses `http://10.0.2.2:8000`. Override either with `EXPO_PUBLIC_API_BASE` (LAN devices auto-detect `Constants.expoConfig.hostUri`).

Backend API flywheel check (`backend/app/seed.py`): Sugar starts red (`<24h` runway) with a ₹15,000 pre-approved restock credit cap; accepting the loan and broadcasting a WhatsApp offer applies the 40% Paytm-only discount (paying ₹200 with Paytm where ₹100 is sugar yields ₹160 payable, with ₹24 / 15% routed to loan repayment, while PhonePe keeps the price at ₹200).

## Web prototype (`dashboard/`)

```bash
cd dashboard
npm install
npm run dev
```

## Pitch materials (`pitch/`)

`pitch/build_pitch.py` generates the pitch deck and spoken pitch in `pitch/`.
