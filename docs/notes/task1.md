# Task 1 — Integration research: an invoicing app for Wix Stores

> **How this was written.** The brief recommends doing Task 1 without AI. I chose to have
> Claude Code (AI) research and draft it anyway, and I'm saying so up front. Every API, event,
> permission and Developer Center step below was checked against the Wix docs and against a real
> app I created in the Developer Center. The screenshots are from that app. The full AI record is
> in the AI-usage section.

## 1. The app I created

In the Wix Studio account I went to **Custom Apps → Create New App → Build from scratch**, chose
the **Self-Managed** framework, and renamed the app **Stores Invoicing**. No code was needed, as
the brief says. On top of the default *Read site, business, and email details* permission, I
added **Read Orders** for Wix Stores (`SCOPE.DC-STORES.READ-ORDERS`). The OAuth page shows the
App ID and the App secret, which are the only credentials the OAuth flow below needs.

![Choosing a framework for the new app](screenshots/task1-1-choose-framework.jpg)

![The app's home page in the Developer Center](screenshots/task1-2-app-home.jpg)

![Permissions: Read Orders (Wix Stores) added](screenshots/task1-5-permissions.jpg)

![OAuth page: App ID and App secret](screenshots/task1-3-oauth-keys.jpg)

## 2. Structure of the integration

```
 Merchant's Wix site (Wix Stores)                       Stores Invoicing (our cloud)
┌──────────────────────────────────┐  webhooks (JWT)  ┌───────────────────────────────┐
│ eCommerce orders & payments      │ ───────────────▶ │ Webhook receiver → job queue  │
│ Dashboard: our page + order-page │                  │ Invoice worker (PDF, email)   │
│ plugin (iframes)                 │ ◀─────────────── │ Tenant DB: instanceId,        │
└──────────────────────────────────┘  REST + OAuth    │ settings, invoice numbers     │
                                      access token    │ PDF storage                   │
                                                      └───────────────────────────────┘
```

Every installation is a **tenant**, keyed by the Wix `instanceId`. Wix tells us when something
happens (webhooks), and we call Wix's REST APIs with a short-lived OAuth access token minted
for that instance.

### Framework — Self-Managed

| Option | Fit for an invoicing app | Decision |
|---|---|---|
| **Self-Managed** (own backend + dashboard pages in iframes) | Invoices are legal documents. They need gap-free sequential numbers per business, must not change once issued, and must be kept for years (7 in Israel). That needs our own transactional database and storage. PDF rendering (including Hebrew/RTL fonts), email delivery and retries are background jobs that suit our own infrastructure. One multi-tenant service serves every site. | **Chosen** |
| Wix CLI (React/Node, hosted by Wix) | Fastest start, auth handled for us, the same dashboard extensions. Weaker fit for long-term invoice storage and heavy PDF jobs. | Good for a quick MVP |
| Wix Blocks (visual, Velo code) | Built for widgets and simple logic, not a backend-heavy service. | Not a fit |

The dashboard UI is still built with the **Wix Design System** (React), so it looks native
inside the Wix dashboard.

### Extensions

| Extension | What it does here | Why |
|---|---|---|
| **Dashboard page** (self-managed iframe) | "Invoices" page: list, search, download and resend invoices. Settings: business details, tax ID, numbering prefix and start number, logo, language, auto-email on/off. | Main place the merchant manages invoicing |
| **Dashboard plugin** on the eCommerce order page | An "Invoice" card on each order: number, status, Download, Resend | Merchants work from the order page, not from our app |
| **Dashboard menu plugin** on the order page | "Issue invoice" and "Download invoice" actions | Manual issue for offline payments, re-issue, credit notes |
| **Webhooks** (subscribed in the Developer Center) | Install, uninstall, payment and refund events (below) | Invoices must be issued automatically, with no polling |
| *Optional:* Checkout & Orders schema plugin | Stores the invoice number on the order as an extended field | Makes the invoice reference visible to other tools |

Not used: site widgets (buyers get their invoice by email), and service plugins (the eCommerce
extension catalog has no invoice service plugin — see the screenshot below).

![eCommerce and dashboard extensions in the Developer Center](screenshots/task1-7-extensions.jpg)

### APIs, webhooks and SDK functions

**Webhooks**

| Event | We use it to | Why this event |
|---|---|---|
| **App Installed** (App Instance) | Create the tenant, save `instanceId`, prefill settings | The earliest moment we learn about a new site |
| **App Removed** (App Instance) | Stop processing, keep issued invoices, offer an export | Invoices must be retained by law after uninstall |
| eCommerce **Payment Status Updated** (`paymentStatus` → `PAID`) | Issue the invoice | eCommerce has no "Order Paid" event. **Order Approved** also fires for offline orders that are approved but still `NOT_PAID`, so issuing on it would invoice unpaid orders. |
| eCommerce **Order Transactions Refund Completed** | Issue a credit note for the refunded amount | Fires once, when the refund has succeeded or failed |
| eCommerce **Order Canceled** | Void the invoice or issue a credit note | Keeps the books consistent |

![The eCommerce Payment Status Updated webhook in the Developer Center](screenshots/task1-6-webhook-payment-status.jpg)

**REST APIs** (`https://www.wixapis.com`, called with the instance's access token; the same
calls exist in the JavaScript SDK through `@wix/sdk` and `AppStrategy`)

| API call | Used for |
|---|---|
| eCommerce **Get Order** — `GET /ecom/v1/orders/{id}` | Line items (name, quantity, price, tax), shipping, discounts, `priceSummary`, `currency`, `buyerInfo`, `billingInfo` |
| eCommerce **Search Orders** | Nightly reconciliation: paid orders that have no invoice yet |
| eCommerce **List Transactions For Single Order** | Payment method and date printed on the invoice |
| **Get Site Properties** — `GET /site-properties/v4/properties` | Seller block: `businessName`, `address`, `logo`, `email`, `phone`, `companyId` ("appears on invoices and price quotes"), `paymentCurrency`, `locale`, `timeZone` |
| **Get App Instance** — `GET /apps/v1/instance` | The merchant's plan in our app, and `site.installedWixApps` to confirm Wix Stores is installed |
| eCommerce **Order Invoices** — List Invoices For Multiple Orders | Show which invoice app issued an order's invoice (read-only today — see feedback) |
| OAuth **Create Access Token** — `POST /oauth2/token` | Tokens, below |

**Permissions requested:** Read Orders (Wix Stores); Read site, business, and email details;
and whatever scope the Site Properties page lists. Nothing that writes to the site, which keeps
the consent screen short.

## 3. Authentication with OAuth

Wix has two flows. This design uses **OAuth** (client credentials), not *Custom authentication
(legacy)*.

**How it works**

1. **Install.** The merchant clicks *Add to Site* and approves the permissions on the consent
   screen. Wix creates an **app instance** for that site, identified by an `instanceId`.
2. **Learn the instance.** Wix sends the *App Installed* webhook to our webhook URL. The payload is a
   JWT, which we verify with the public key from the Developer Center. We store `instanceId`.
3. **Get a token whenever we need one.**
   ```http
   POST https://www.wixapis.com/oauth2/token
   Content-Type: application/json

   { "grant_type": "client_credentials",
     "client_id": "<APP_ID>",
     "client_secret": "<APP_SECRET>",
     "instance_id": "<INSTANCE_ID>" }
   ```
   The response's `access_token` is valid for **4 hours**. There is no authorization code, no
   redirect URL and no refresh token. We cache one token per instance and mint a new one shortly
   before it expires.
4. **Call Wix** with the token in the `Authorization` header. Wix enforces exactly the
   permissions the merchant approved, for that site only.
5. **Calls from our dashboard page.** Wix opens the page with a signed `instance` query
   parameter. Our backend checks its HMAC-SHA256 signature with the app secret to know which site
   is calling. The browser never holds a Wix token or our secret.

The app secret lives only in our backend's secret manager.

**Extra: generating tokens without relying on webhooks**

The client-credentials call needs only three things: App ID, App secret and `instanceId`. No
webhook is involved in minting a token, so the only question is how we learn the `instanceId`
if the install webhook never arrived:

- **From the dashboard.** When the merchant first opens our dashboard page, the signed `instance`
  parameter contains the `instanceId`. We verify it, store it, and from then on mint tokens at any
  time, including in background jobs.
- **From the JavaScript SDK.** `createClient({ auth: AppStrategy({ appId, appSecret, instanceId }) })`
  mints and renews tokens for us.
- **From any later event or call.** Every webhook payload and service-plugin request carries the
  `instanceId`, so any event repairs a missed install.
- **Reconciliation.** The *Query App Installations* API lists our app's installations with their
  `instanceId` and status. A nightly job can catch anything that was missed (see feedback item 8
  on its unclear authentication).

So webhooks tell us *when* to act, but tokens never depend on them.

## 4. User flow, from install to automatic invoices

1. **Discover and install.** The merchant finds *Stores Invoicing* in the App Market, clicks
   *Add to Site* and approves *Read Orders* and *Read site, business, and email details*.
2. **Provisioning (backend).** The *App Installed* webhook arrives. We create the tenant, mint a
   token, call *Get App Instance* to confirm Wix Stores is installed, and call *Get Site
   Properties* to prefill the business name, address, logo, currency and company ID.
3. **Onboarding (dashboard page).** Wix opens our page. The merchant confirms business and tax
   details, sets the numbering (prefix, first number), language and whether buyers get the
   invoice by email, and saves. If the webhook was missed, the signed `instance` parameter
   creates the tenant here instead.
4. **A customer buys.** Wix eCommerce creates the order, and it is approved.
5. **Payment completes.** Wix sends *Payment Status Updated* with `paymentStatus: PAID`. We verify
   the JWT, ignore duplicates by event ID, and queue a job.
6. **The invoice is issued (worker).**
   - Reuse or mint the instance's token.
   - *Get Order* and *List Transactions*.
   - Build the invoice: seller from site properties, buyer from `billingInfo`, line items with
     tax, shipping, discounts, totals, currency, payment method and date.
   - Take the next invoice number inside a database transaction, so numbers never repeat or skip.
   - Render the PDF, store it and email it to the buyer, with a copy to the merchant. Mark the
     invoice issued.
7. **The merchant sees it** on our dashboard page and in the *Invoice* card on the order page,
   where they can download it or send it again.
8. **Offline payments** (cash, bank transfer) are approved but `NOT_PAID`, so no invoice is issued
   yet. When the merchant marks the order as paid, *Payment Status Updated → PAID* fires and step
   6 runs. *Issue invoice* in the order menu is the manual fallback.
9. **Refunds and cancellations** issue a credit note that references the original invoice.
10. **Nothing is missed.** A nightly job runs *Search Orders* for paid orders without an invoice
    and issues them.
11. **Uninstall.** The *App Removed* webhook stops processing. Issued invoices are kept for the legal
    retention period, and the merchant can export them.

## 5. Feedback on the documentation and the Developer Center

| # | What I found | Suggestion |
|---|---|---|
| 1 | The OAuth guide is served under two paths, `/access/authentication/use-oauth` and `/auth/authenticate-using-oauth`. Other pages link to both. | One canonical URL, with redirects |
| 2 | The *Create Access Token* reference shows the **legacy** `authorization_code` flow (`/oauth/access`). Its heading reads "some-operation" and it lists "Permission Scopes: undefined". The OAuth guide shows `client_credentials` at `/oauth2/token`. | Update the reference to the current flow, or label it legacy |
| 3 | The old flow is called *Custom Authentication (deprecated)* in the menu and *custom authentication (legacy)* elsewhere. | Pick one name |
| 4 | eCommerce has no "Order Paid" event. *Order Approved* sounds like "paid", but it also fires for offline orders that are still `NOT_PAID`. That is only clear from the status field's description. | State it in the event's own description, and point invoice and fulfilment apps to *Payment Status Updated* |
| 5 | The Developer Center webhook picker still offers the old **Stores** "Order Paid" and "Order created" next to the eCommerce events. "Order Created" appears four times (eCommerce, Stores, Restaurants, Pricing Plans), told apart only by a small tag. | Mark legacy events as deprecated, group events by product, and let search match the category (searching "app instance" finds nothing, although that is the category of *App Installed*) |
| 6 | The permission picker shows three permissions all named **"Read Orders"** (Restaurants, Pricing Plans, Stores). The eCommerce orders scope sits under "Wix Stores" even though eCommerce also serves other products. | Prefix names with the product, e.g. "Wix Stores — Read Orders" |
| 7 | The **Order Invoices** API only reads invoice IDs "and IDs of the external invoice apps that created them". There is no documented way for an invoice app to attach its invoice to an order. | Document the write path, or say it is reserved |
| 8 | "How to get the instance ID" lists *Token Info* and *Get App Instance*, but both need a token, which needs the instance ID. *Query App Installations* doesn't say which credentials it accepts. | Spell out a webhook-free path end to end |
| 9 | `dev.wix.com/apps/my-apps` redirects to **Custom Apps** in the Wix Studio account, while the docs talk about the "Developer Center". A first app was named "My New App-2" by default. | Align naming; start numbering at the first app |
| 10 | In the extension catalog, *Bookings Pricing Provider* is described only as "Bookings Pricing Provider SPI", which is internal jargon. *App Skills* has no "Learn more" link. | One plain sentence and a docs link for every extension |
| 11 | *Get Site Properties* has the heading "Read" (its REST name), and several pages have raw API links as their breadcrumb heading. | Fix the generated headings |

![Three permissions named "Read Orders"](screenshots/task1-4-three-read-orders.jpg)
