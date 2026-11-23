# KANNIMAR E-Commerce V2 — Backend API

Backend API for KANNIMAR E-Commerce V2 built with NestJS, Neon Serverless PostgreSQL, and direct `pg` driver (zero ORM).

---

## Stage 3: Authentication API

Production-ready Admin and Customer authentication with Argon2id password hashing, JWT access tokens, cryptographically secure rotating refresh tokens in PostgreSQL, role-based access control, rate limiting, and tamper-evident audit logging.

### Architecture & Security Highlights

- **Direct PostgreSQL (`pg`)**: Zero ORM overhead. All queries use parameterized SQL (`$1, $2, ...`) for absolute SQL injection protection.
- **Transactions**: Atomic operations for user registration, token rotation, login tracking, and audit logging using `databaseService.transaction(async (client) => { ... })`.
- **Argon2id Password Hashing**: Passwords hashed using Argon2id (`memoryCost: 65536, timeCost: 3, parallelism: 4`). Raw passwords and hashes are never returned in responses or audit logs.
- **Refresh Token Rotation & Reuse Detection**: Refresh tokens are 320-bit cryptographically secure strings stored solely as SHA-256 hashes in `auth_sessions`. On refresh, the existing session is revoked and a new session is issued in one atomic transaction. If an already revoked token is submitted, the system flags token reuse, records an audit warning, and rejects the request.
- **Dynamic User Status Enforcement**: `JwtAuthGuard` verifies the user's active status against the database on protected requests so deactivated users are blocked immediately even with valid unexpired access tokens.
- **Rate Limiting**: Configured via `@nestjs/throttler` to prevent brute force on `/api/auth/login`.
- **CORS Protection**: Explicit allowed origin matching with credentials support.
- **Swagger Documentation**: Interactive OpenAPI 3.0 UI available at `/api/docs`.

---

## Stage 4: Admin Dashboard & Product Management

Production-ready Admin Dashboard metrics, Product Management (Admin & Customer catalog), and Audit Logging.

### Highlights:
- **Admin Dashboard**: Live database KPI metrics (`totalOrders`, `totalAmountReceived`, `thisMonthOrderCount`, `thisMonthAmountReceived`, `totalCustomers`, `totalProducts`) and latest 10 orders.
- **Asia/Kolkata Reporting Boundaries**: Month-to-date order counts and payment receipts are computed against the `Asia/Kolkata` calendar month boundary, accurately converted to UTC for database queries.
- **Maximum 20 Active Products**: Enforced both at the application level (via PostgreSQL transaction-scoped advisory locks `pg_advisory_xact_lock(41824, 20)`) and at the database level (via the `products_active_limit` trigger).
- **Concurrent Status Modification Safety**: Row-level locking (`FOR UPDATE`) and advisory transaction locks ensure race-free activations and deactivations.
- **Inactive Remark Enforcement**: Deactivating a product requires an explanatory remark; inactive products created default to `'Draft product'`.
- **Historical Order Snapshots**: Editing product details never modifies historical snapshots in `order_items` (`product_code_snapshot`, `product_name_snapshot`, `unit_price`).
- **Audit Logging**: All product creations, edits, and status transitions participate in the same database transaction as the business operation and write detailed audit records.
- **Customer Catalog API**: `GET /api/products` returns up to 20 active products, strictly hiding inactive products and administrative metadata.

---

## Stage 5: Customer Management, Shopping Cart, Checkout & Order History

Production-ready Customer View, Shopping Cart, Checkout, and Order History using direct `pg` queries and database transactions.

### Architecture & Business Logic Highlights:
- **Admin Customer Management**: View-only paginated listing (`GET /api/admin/customers`), detailed profile view (`GET /api/admin/customers/:id`), and customer-scoped order history (`GET /api/admin/customers/:id/orders`). Filters strictly to users with role `CUSTOMER`.
- **Persistent Shopping Cart**: Each customer has exactly one active cart. Adding an existing product increments line quantity rather than creating duplicate rows. Quantity changes, line deletions, and additions validate product existence and active status.
- **Exact Decimal Arithmetic**: Monetary calculations (line totals, cart subtotal, grand total) are computed without floating-point distortion using integer cents arithmetic.
- **Transaction-Safe Checkout**:
  - Validates customer account status and non-empty cart.
  - Re-reads live prices from the database with row-level locks (`FOR SHARE OF p`).
  - Verifies delivery address existence and ownership.
  - Generates human-readable, unique order numbers: `ORD-YYYYMMDD-XXXX`.
  - Creates immutable product snapshots in `order_items` (`product_code_snapshot`, `product_name_snapshot`, `unit_price`, `line_total`).
  - Creates the order with status `INITIATED` and payment record with status `PENDING` (`manual_payment_status: UNPAID`).
  - Clears cart items within the same atomic transaction.
  - Records an audit log entry participating in the checkout transaction.
  - Queues transactional notifications in `notification_outbox` for both `EMAIL` and `WHATSAPP` channels.
- **Concurrency & Idempotency**:
  - Uses customer cart row locking (`SELECT id FROM carts WHERE user_id = $1 FOR UPDATE`) to prevent double-checkout race conditions.
  - Supports optional client `Idempotency-Key` header (`POST /api/orders`) to return existing order details on duplicate submissions without creating multiple orders or double-charging.
- **IDOR Protection & Customer Order History**: Customer endpoints (`GET /api/orders/my` and `GET /api/orders/my/:id`) enforce `user_id = $1` in the database query, making it impossible for customers to access orders belonging to other users.
- **Admin Order View**: `GET /api/admin/orders/:id` provides comprehensive order details including customer profile, immutable item snapshots, and status history.

---

## Stage 6: Admin Order Management, Workflow & Manual Payments

Production-ready Admin Order Management, Order Item Quantity Editing, Finite State Machine Status Workflow, and Manual Payment Verification Engine using direct `pg` queries.

### Architecture & Business Logic Highlights:
- **Admin Order Listing & Multi-field Filtering (`GET /api/admin/orders`)**:
  - Filter by order status (`INITIATED`, `CONFIRMED`, `READY_TRANSIT`, `SHIPPED`, `CLOSED`, `CANCELLED`).
  - Filter by payment status (`UNPAID`, `PARTIALLY_PAID`, `PAID`) dynamically derived from verified receipts.
  - Filter by creation date range (`startDate`, `endDate`).
  - Full-text substring search across order number, customer name, and customer mobile.
  - Paginated with default 10 and max 10 records per page, sorted newest-first (`created_at DESC, id DESC`).
- **Comprehensive Admin Order Details (`GET /api/admin/orders/:id`)**:
  - Returns complete customer profile, delivery address snapshot, immutable order item snapshots, status history, live amount received, outstanding balance, dynamic payment status, and delivery completion timestamp.
- **Order Item Quantity Editing (`PATCH /api/admin/orders/:id/items`)**:
  - Restricted to orders in `INITIATED` or `CONFIRMED` status. Rejected for `READY_TRANSIT`, `SHIPPED`, `CLOSED`, or `CANCELLED`.
  - Recalculates subtotal and total using exact integer-cents arithmetic while strictly preserving historical unit-price snapshots.
  - Row-level locking (`FOR UPDATE`) serializes concurrent modification attempts.
  - Rejects edits that would reduce the order total below already verified receipts.
  - Logs `ORDER_ITEMS_UPDATED` in `audit_logs` capturing old and new item quantities and totals.
- **Finite State Machine Order Status Workflow (`PATCH /api/admin/orders/:id/status`)**:
  - Enforces permitted transitions:
    - `INITIATED` -> `CONFIRMED` | `CANCELLED`
    - `CONFIRMED` -> `READY_TRANSIT` | `CANCELLED`
    - `READY_TRANSIT` -> `SHIPPED` | `CANCELLED`
    - `SHIPPED` -> `CLOSED`
    - `CLOSED` and `CANCELLED` are terminal states.
  - Requires a non-empty remark for cancellations.
  - Automatically records `delivered_at` timestamp when transitioning to `CLOSED`.
  - If an order with verified receipts is cancelled, payment history is preserved and flagged for refund/reconciliation.
  - Persists each transition in `order_status_history` and `audit_logs` (`ORDER_STATUS_CHANGED`).
- **Manual Payment Tracking & Verification Engine**:
  - `GET /api/admin/orders/:id/payments`: Lists all receipts with method, status, reference, recorded by, and verified by details.
  - `POST /api/admin/orders/:id/payments`: Records a manual payment receipt in status `PENDING` with positive amount and method (`UPI`, `BANK_TRANSFER`, `CASH`, `OTHER`).
  - `PATCH /api/admin/payments/:id/verify`: Atomically verifies pending receipts under order row locks (`FOR UPDATE`). Idempotent on already verified receipts. Rejects overpayments exceeding order balance. Enforces unique case-insensitive transaction references.
  - Updates order payment status dynamically (`UNPAID`, `PARTIALLY_PAID`, `PAID`).
  - Logs `PAYMENT_RECEIPT_CREATED` and `PAYMENT_VERIFIED` in `audit_logs`.

---

## Stage 7: Cloudinary Image Management & Notification Services

Production-ready product image management, SMTP email notifications, Meta WhatsApp Business Cloud API alerts, and durable notification outbox processing.

### Architecture & Service Highlights:
- **Cloudinary Product Image Management**:
  - Validates image MIME type (`image/jpeg`, `image/png`, `image/webp`) and actual file magic bytes (`ffd8ff`, `89504e47`, `RIFF...WEBP`).
  - Strict 5 MB file size limit and maximum 5 images per product.
  - Concurrency safety: product row-locking (`SELECT ... FOR UPDATE`) prevents concurrent uploads from exceeding the 5-image threshold.
  - Primary image designation: first uploaded image defaults to primary; explicit primary updates unset previous primary flags with partial unique index enforcement (`product_images_one_primary_idx`).
  - Durable cleanup queue (`cloudinary_deletion_queue`): if Cloudinary asset deletion fails during image removal, the public ID is persisted to a retry queue for reliable background reconciliation.
  - Public product catalog (`GET /api/products`) returns only safe image URLs ordered by primary first, strictly hiding internal Cloudinary public IDs.
- **Email Notifications (`EmailNotificationService`)**:
  - Configurable SMTP transport via Nodemailer with environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`).
  - Secure HTML templating with complete dynamic content escaping (`escapeHtml`) to prevent injection attacks.
  - Formats comprehensive order summary: order number, customer name, mobile, email, product list with quantities and unit prices, subtotal, delivery address, and manual payment instructions.
- **WhatsApp Notifications & Provider Architecture (`WhatsAppNotificationService`)**:
  - **Provider Interface (`IWhatsAppProvider`)**: Extensible architecture supporting pluggable providers:
    - `DisabledWhatsAppProvider` (`WHATSAPP_PROVIDER=none`, `WHATSAPP_ENABLED=false`): Fully disabled mode. Zero credentials required at application startup, zero external HTTP calls, and zero endless retries.
    - `MetaWhatsAppCloudProvider` (`WHATSAPP_PROVIDER=meta`): Pluggable Meta Cloud API provider activated when WhatsApp Business API credentials and approved message templates are available.
  - **Durable Outbox Behavior**: When disabled (`WHATSAPP_ENABLED=false`), checkout creates an outbox record with status `SKIPPED`, preserving an audit trail without triggering retries or error logs. Any pending jobs processed while disabled transition cleanly to `SKIPPED` (`PROVIDER_DISABLED`).
  - **Manual Admin Click-to-Chat (`GET /api/admin/orders/:id/whatsapp-link`)**: Generates a standard `https://wa.me/<phone>?text=<encoded_text>` URL for an administrator to manually initiate conversations. Explicitly flagged as `isAutomated: false` and accompanied by a manual-use notice. No unofficial browser bots, WhatsApp Web scrapers, or QR automation are used.
- **Durable Notification Outbox (`NotificationProcessorService`)**:
  - Atomically claims pending jobs using PostgreSQL `SELECT ... FOR UPDATE SKIP LOCKED` for zero-contention concurrent workers.
  - Worker lease crash recovery: leases expire after 5 minutes (`lease_expires_at < now()`), allowing surviving workers to seamlessly reclaim crashed jobs.
  - Exponential backoff retry: schedules `next_attempt_at = now() + (2^attempts * 10 seconds)` capped at 1 hour.
  - Permanent failure capping: permanently transitions to `FAILED` after 5 attempts (`max_attempts`), preventing infinite retry loops.
  - Records provider message IDs (`provider_message_id`), timestamps, and error categories (`RATE_LIMIT`, `NETWORK_TIMEOUT`, `INVALID_RECIPIENT`, `PROVIDER_ERROR`).
- **Notification Admin APIs**:
  - `GET /api/admin/notifications`: Paginated outbox job listing with channel, status, and order number filters.
  - `GET /api/admin/notifications/:id`: Detailed view of job payload, attempts, and error categories.
  - `POST /api/admin/notifications/:id/retry`: Manually re-queues failed jobs to `PENDING` with audit logging (`NOTIFICATION_RETRY_REQUESTED`).

---

## Stage 8: Production Readiness, GitHub Preparation & Render Deployment

Stage 8 prepares the backend for high-availability production deployment on Render with strict security hardening, zero-downtime configuration, and automated test verification.

### Production Readiness & Architecture:
- **Critical Notification Disabling**:
  - `EMAIL_ENABLED=false` and `WHATSAPP_ENABLED=false` are the default production settings.
  - **Zero Startup Credentials Required**: No SMTP user/password and no Meta WhatsApp tokens are required to start the API.
  - **Durable Outbox Tracking**: When orders are placed, outbox rows for disabled channels are immediately written with status `SKIPPED`. This preserves complete database audit trails while preventing workers from endlessly retrying.
  - **Order Safety**: Checkout succeeds reliably without external SMTP or WhatsApp network dependencies.
- **Health & Readiness Endpoints**:
  - `GET /api/health` & `GET /health`: Liveness probe returning application status, uptime, and timestamp.
  - `GET /api/health/ready` & `GET /health/ready`: Readiness probe actively querying Neon PostgreSQL (`SELECT 1`). Returns `200 OK` when connected or `503 Service Unavailable` if database is unreachable.
- **HTTP Security Headers**:
  - Integrated `SecurityHeadersMiddleware` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 0`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security` (under HTTPS), and strips `X-Powered-By`.
- **Centralized Exception Handling (`AllExceptionsFilter`)**:
  - Catches all uncaught exceptions across routes.
  - Formats uniform JSON error responses: `{ statusCode, error, message, timestamp, path }`.
  - In production (`NODE_ENV=production`), masks internal database errors, query strings, and stack traces to prevent reconnaissance attacks.
- **Network & Host Binding**:
  - Listens on `process.env.PORT || 3001` explicitly bound to `0.0.0.0` for Docker/Render compatibility.
  - CORS supports comma-separated allowed origins via `CORS_ALLOWED_ORIGINS` or `CORS_ORIGIN`.
- **Graceful Shutdown**:
  - `app.enableShutdownHooks()` safely flushes open database connections via `DatabaseService.onModuleDestroy()`.

---

## Gmail SMTP Postponement & Safe Reactivation Guide

### Current Status:
Gmail SMTP configuration is intentionally postponed.
- `EMAIL_ENABLED=false`
- Application starts cleanly with no SMTP host or credentials.
- Checkout succeeds normally.

### Step-by-Step Safe Reactivation:
When you are ready to enable automated email notifications:
1. **Generate Google App Password**:
   - Go to your Google Account > Security > 2-Step Verification.
   - At the bottom, select **App Passwords**.
   - Create a new password for "KANNIMAR Mail" and copy the 16-character code.
2. **Update Environment Variables in Render or `.env`**:
   ```env
   EMAIL_ENABLED=true
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your_email@gmail.com
   SMTP_PASSWORD=your_16_char_app_password
   MAIL_FROM="KANNIMAR" <orders@kannimar.com>
   ADMIN_NOTIFICATION_EMAIL=admin@kannimar.com
   ```
3. **Restart the Web Service**:
   - The `EmailNotificationService` will verify credentials during startup and initialize the transporter.
4. **Verify Outbox Flow**:
   - Place an order: the new outbox row will be inserted with status `PENDING`.
   - The background worker will claim the job, dispatch the email via Gmail SMTP, and transition status to `SENT` with `provider_message_id`.

---

## Render Deployment Guide

### Option 1: Blueprint Deployment (Recommended)
This repository includes a [`render.yaml`](file:///d:/Poo/Site%20A%20api/render.yaml) specification:
1. Push this repository to GitHub as `kannimar-api`.
2. In the Render Dashboard, click **New +** > **Blueprint**.
3. Connect your `kannimar-api` repository.
4. Render will parse `render.yaml` and configure the Web Service with build command `npm install && npm run build` and start command `npm run start:prod`.
5. Under Environment Variables in the Render dashboard, supply your production values:
   - `DATABASE_URL`: Your pooled Neon connection string (`...neon.tech/neondb?sslmode=require`)
   - `CORS_ALLOWED_ORIGINS`: Your production frontend URL (e.g. `https://kannimar.vercel.app`)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `ADMIN_BOOTSTRAP_KEY`

### Option 2: Manual Web Service Creation
1. Go to **Dashboard** > **New +** > **Web Service**.
2. Connect the `kannimar-api` GitHub repository.
3. Configure:
   - **Name**: `kannimar-api`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start:prod`
   - **Health Check Path**: `/api/health`
4. Add Environment Variables:
   - `NODE_ENV=production`
   - `PORT=3001`
   - `DATABASE_URL=postgresql://...`
   - `JWT_SECRET=(Click Generate)`
   - `JWT_REFRESH_SECRET=(Click Generate)`
   - `JWT_EXPIRES_IN=15m`
   - `REFRESH_TOKEN_EXPIRES_DAYS=7`
   - `CORS_ALLOWED_ORIGINS=https://your-frontend.com`
   - `EMAIL_ENABLED=false`
   - `WHATSAPP_ENABLED=false`
   - `WHATSAPP_PROVIDER=none`
5. Click **Deploy Web Service**.

### Render Hosting & Worker Architecture Considerations:
- **Render Web Service (Starter/Standard)**: Runs the NestJS API. In-memory timers or interval loops can process outbox jobs, but on the free tier, services spin down after 15 minutes of inactivity.
- **For Mission-Critical Outbox Processing**:
  - Deploy a **Render Cron Job** running `node scripts/process-outbox.cjs` every 2–5 minutes, or
  - Upgrade to a persistent Starter dyno ($7/mo) with a separate Background Worker service.

---

## GitHub Repository Setup (PowerShell)

To push the backend code to a dedicated GitHub repository named `kannimar-api`:

1. **Create the repository on GitHub**:
   - Go to [GitHub New Repository](https://github.com/new).
   - Set Repository Name: `kannimar-api`.
   - Set visibility to **Private** or **Public**.
   - Do **NOT** initialize with README, .gitignore, or license (they already exist locally).
2. **Execute in Windows PowerShell**:
   ```powershell
   # 1. Verify git status and ensure .env is ignored
   git status

   # 2. Add all tracked files
   git add .

   # 3. Create initial commit
   git commit -m "feat: KANNIMAR E-Commerce V2 production-ready backend API (Stages 1-8)"

   # 4. Set default branch to main
   git branch -M main

   # 5. Link your GitHub remote (replace with your actual repository URL)
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/kannimar-api.git

   # 6. Push code to GitHub
   git push -u origin main
   ```

---

## Render Background Worker & Deployment Notes

For production deployments on Render:
1. **Web Service**: Runs the NestJS API (`npm run start:prod`). It can process outbox jobs asynchronously during request lifecycles or via lightweight intervals.
2. **Dedicated Background Worker / Cron Job**:
   - Because Render Web Services can sleep on free tiers or restart during deploys, mission-critical background outbox processing is best deployed as a **Render Cron Job** or **Background Worker**.
   - **Render Cron Job** (Cost-effective): Trigger `node dist/main --process-outbox` or invoke an internal authenticated endpoint every 1–5 minutes.
   - **Render Background Worker**: Continuously runs the outbox processor loop. Recommended for high-volume order alerts. Note: Render charges a monthly compute fee for dedicated worker dynos (~$7/month on Starter tier).

---

## Environment Configuration

Create a `.env` file in the project root based on `.env.example`:

```env
PORT=3001
NODE_ENV=development

# Neon Serverless PostgreSQL
DATABASE_URL=postgresql://user:password@ep-sample-pooler.region.aws.neon.tech/neondb?sslmode=require

# Authentication & JWT
JWT_SECRET=replace_with_a_secure_random_key_of_at_least_32_characters
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_DAYS=7

# CORS & Security
CORS_ORIGIN=http://localhost:3000

# Admin Bootstrap
ADMIN_BOOTSTRAP_KEY=replace_with_a_secure_bootstrap_secret_key

# Cloudinary (Product Images)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# SMTP Email Notifications
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
MAIL_FROM="KANNIMAR" <orders@kannimar.com>
ADMIN_NOTIFICATION_EMAIL=admin@kannimar.com

# WhatsApp Notifications (Disabled by default - zero startup credentials required)
WHATSAPP_ENABLED=false
WHATSAPP_PROVIDER=none
# Future Meta WhatsApp Cloud API credentials (when activated):
# WHATSAPP_ACCESS_TOKEN=your_meta_system_user_token
# WHATSAPP_PHONE_NUMBER_ID=your_meta_phone_number_id
# WHATSAPP_TEMPLATE_NAME=kannimar_order_alert
# WHATSAPP_TEMPLATE_LANGUAGE=en_US
# WHATSAPP_ADMIN_TO=919876543210
```

---

## Database Migrations

Apply database schema and indexes to your Neon database:

```bash
node scripts/migrate.cjs
```

---

## One-Time Admin Bootstrap

To securely create the initial administrative account without exposing public registration endpoints:

### Interactive Mode (Prompts for password with hidden input):
```bash
node scripts/create-admin.cjs --name "Admin Name" --email "admin@kannimar.com" --mobile "9876543210"
```

### Script Flags:
- `--name`: Admin full name (min 2 chars)
- `--email`: Valid email address
- `--mobile`: 10-15 digit mobile number
- `--password`: Optional CLI password (if omitted, prompts interactively with masked input `*`)
- `--key`: Optional bootstrap authorization key matching `ADMIN_BOOTSTRAP_KEY`

---

## API Endpoints

### Public Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` / `/api/health` | Liveness health probe |
| `GET` | `/health/ready` / `/api/health/ready` | Readiness probe (verifies database connectivity) |
| `POST` | `/api/auth/register` | Register a new Customer account (always role `CUSTOMER`) |
| `POST` | `/api/auth/login` | Authenticate Admin or Customer (returns access & refresh tokens) |
| `POST` | `/api/auth/refresh` | Rotate refresh token and obtain new JWT access token |
| `GET` | `/api/products` | Customer catalog: returns active products (maximum 20) |

### Authenticated Endpoints (Bearer JWT Required)
| Method | Endpoint | Allowed Roles | Description |
|---|---|---|---|
| `POST` | `/api/auth/logout` | All | Revokes active session and logs audit event |
| `GET` | `/api/auth/me` | All | Returns safe profile of authenticated user |
| `GET` | `/api/admin/dashboard` | `ADMIN` | Dashboard KPI metrics (Asia/Kolkata month boundaries) |
| `GET` | `/api/admin/dashboard/latest-orders` | `ADMIN` | Latest 10 orders with customer details |
| `GET` | `/api/admin/products` | `ADMIN` | List products with pagination, search, and status filter |
| `POST` | `/api/admin/products` | `ADMIN` | Add new product (enforces 20 active limit) |
| `GET` | `/api/admin/products/:id` | `ADMIN` | View product details by ID |
| `PATCH` | `/api/admin/products/:id` | `ADMIN` | Update product details |
| `PATCH` | `/api/admin/products/:id/status` | `ADMIN` | Activate or deactivate product (remark required for deactivation) |
| `POST` | `/api/admin/products/:id/images` | `ADMIN` | Upload product image to Cloudinary (JPEG/PNG/WebP, max 5 MB, max 5 images) |
| `GET` | `/api/admin/products/:id/images` | `ADMIN` | List product images ordered by sort order |
| `PATCH` | `/api/admin/products/:id/images/:imageId` | `ADMIN` | Update product image (set primary, change sort order) |
| `DELETE` | `/api/admin/products/:id/images/:imageId` | `ADMIN` | Delete product image and purge from Cloudinary with durable queue cleanup |
| `GET` | `/api/admin/audit-logs` | `ADMIN` | View paginated audit logs with action and entity filters |
| `GET` | `/api/admin/customers` | `ADMIN` | List customers with pagination, search (name, mobile, email, code) |
| `GET` | `/api/admin/customers/:id` | `ADMIN` | View customer profile details |
| `GET` | `/api/admin/customers/:id/orders` | `ADMIN` | List orders for a specific customer with pagination |
| `GET` | `/api/admin/orders` | `ADMIN` | List orders with pagination, search, status/payment/date filters |
| `GET` | `/api/admin/orders/:id` | `ADMIN` | View complete order details, item snapshots, balances, and customer info |
| `GET` | `/api/admin/orders/:id/whatsapp-link` | `ADMIN` | Generate WhatsApp click-to-chat URL for manual admin messaging (`isAutomated: false`) |
| `PATCH` | `/api/admin/orders/:id/items` | `ADMIN` | Edit item quantities in INITIATED/CONFIRMED orders (recalculates totals) |
| `PATCH` | `/api/admin/orders/:id/status` | `ADMIN` | Update order status following state workflow (mandatory cancellation remark) |
| `GET` | `/api/admin/orders/:id/payments` | `ADMIN` | List all recorded payment receipts for an order |
| `POST` | `/api/admin/orders/:id/payments` | `ADMIN` | Record manual payment receipt (status PENDING until verified) |
| `PATCH` | `/api/admin/payments/:id/verify` | `ADMIN` | Atomically verify payment receipt, enforce balance limits, update payment status |
| `GET` | `/api/admin/notifications` | `ADMIN` | List notification outbox jobs with channel, status, and order filters |
| `GET` | `/api/admin/notifications/:id` | `ADMIN` | View notification job details, error categories, and timestamps |
| `POST` | `/api/admin/notifications/:id/retry` | `ADMIN` | Manually retry an eligible failed notification job |
| `GET` | `/api/cart` | `CUSTOMER` | Get current customer's cart, lines, quantities, and totals |
| `POST` | `/api/cart/items` | `CUSTOMER` | Add product to cart (or increment quantity if already in cart) |
| `PATCH` | `/api/cart/items/:id` | `CUSTOMER` | Update quantity of a cart line |
| `DELETE` | `/api/cart/items/:id` | `CUSTOMER` | Remove an item line from cart |
| `POST` | `/api/orders` | `CUSTOMER` | Checkout cart, create order, queue notifications (supports `Idempotency-Key`) |
| `GET` | `/api/orders/my` | `CUSTOMER` | Get authenticated customer's order history with pagination |
| `GET` | `/api/orders/my/:id` | `CUSTOMER` | Get detailed order snapshot for authenticated customer (IDOR protected) |

### Documentation
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/docs` | Swagger OpenAPI UI |

---

## Testing

Run unit tests:
```bash
npm test
```

Run comprehensive end-to-end integration tests (covering all 14 Stage 3, 18 Stage 4, 25 Stage 5, 25 Stage 6, and 22 Stage 7 acceptance criteria):
```bash
npm run test:e2e
```

Run linter:
```bash
npm run lint
```

Build production bundle:
```bash
npm run build
```
