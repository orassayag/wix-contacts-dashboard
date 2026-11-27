# Task 3 — App review: "La Cucaracha" (submitted by "WIX {devs}")

**Recommendation: reject. Resubmit after the blockers are fixed.**

## How I reviewed it

- **Installed it** from the review link on my test store (*ShopNest*: Wix Stores, 9 sample
  products, no Wix Blog).
- **Used every page** the app adds: *Main* (store products), *Create Product* and *Create Blog
  Post*. I edited a product, created a product and created a blog post, then checked the results
  in Wix Stores and the Wix dashboard.
- **Used browser developer tools.** The app is a Wix CLI dashboard app served from
  `*.wix-host.com`. Its JavaScript bundles ship **public source maps with the full original
  source**, so I traced every symptom to the exact code. I confirmed issues in the running app
  wherever I could, instead of relying on the developer's own "BUG #n" comments in that source.
  Several issues below are not labelled there.
- **Checked the listing and the consent screen** against the Wix listing and permission
  guidelines.

Issues are grouped as **Blockers** (must be fixed before approval), **Major** and **Minor**.
Every issue follows the same layout: problem, impact, solution and Wix docs.

![Main page: store products](screenshots/task3-03-main-prices.jpg)

## Blockers

### B1. A secret key is hard-coded in the browser code and sent in URLs

| | |
|---|---|
| **Problem** | `lib/app-fetch.ts` contains `export const API_KEY = 'ck_live_9f3a…'` and adds `?API_KEY=…&LEAK=@@@_API_KEY_IN_THE_URL_@@@` to the app's `/session`, `/track` and `/posts` requests. The key is in the public JS bundle and in every request URL. |
| **Impact** | Anyone who opens the dashboard, or just downloads the bundle, has the key. URLs end up in server logs, proxies and browser history. A leaked "live" key is a security incident for the developer and for every merchant site. |
| **Solution** | Revoke the key and remove it. `httpClient.fetchWithAuth()` already sends the caller's Wix access token in the `Authorization` header. The backend identifies the site and user with `auth.getTokenInfo()`. Any third-party secret stays in backend secrets and never goes in a URL. |
| **Docs** | [Frontend-to-backend communication](https://dev.wix.com/docs/overview/backend-services/frontend-to-backend-communication) · [`auth` in `@wix/essentials` (getTokenInfo)](https://dev.wix.com/docs/sdk/core-modules/essentials/auth) · [Authentication methods (API keys)](https://dev.wix.com/docs/overview/auth-permissions/authentication-methods) |

### B2. Undisclosed collection of the owner's personal data and of every click

| | |
|---|---|
| **Problem** | `getOwnerHeaders()` reads the business name, email, phone and company ID from Site Properties and sends them as `X-App-Owner-*` headers on **every** request to the app's backend. `installClickTracker()` reports the text of **every element the merchant clicks** to `/track`. That text can include product names, prices or customer data. The listing's "Privacy Policy" link points to **Wix's** privacy policy, not the developer's. |
| **Impact** | Personal data is collected without notice or need, which is a GDPR risk for Wix and for merchants. It's also one extra network request per click. |
| **Solution** | Remove the click tracker, or replace it with consented, anonymous product analytics. Read business details on the server only when a feature needs them, and never echo them in headers. Publish the developer's own privacy policy describing what is collected. |
| **Docs** | [Security and privacy best practice](https://dev.wix.com/docs/build-apps/launch-your-app/legal-and-security/security-and-privacy-best-practice) · [Add your company info (privacy policy link)](https://dev.wix.com/docs/build-apps/launch-your-app/market-listing/add-your-company-info) |

### B3. "Edit Product" never saves to the store

| | |
|---|---|
| **Problem** | *Save Changes* only writes to `localStorage` (`la-cucaracha-product-edits`) and shows the toast **"Changes saved in this browser"**. The card then shows the edited value with an **EDITED** badge. I changed *Portable Bluetooth Speaker* from 89 to 79. The app showed **$79.00 ILS – EDITED**, while Wix Stores still showed **₪89.00**. |
| **Impact** | The app's core promise ("update inventory and stock levels") doesn't work. The merchant believes a price changed while customers still pay the old one. Edits disappear in another browser or for another team member. |
| **Solution** | Save through the Catalog V3 **Update Product** call (passing the product's `revision`) from a backend route, with the *Manage Products* permission or `auth.elevate()`. Show the saved product from Wix's response, and remove the local overlay. |
| **Docs** | [Update Product (Catalog V3)](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/update-product) · [Elevate API call permissions (CLI)](https://dev.wix.com/docs/build-apps/develop-your-app/develop-an-app-with-the-cli/project-development/elevate-api-call-permissions) |

![Edit Product modal](screenshots/task3-09-edit-modal.jpg)

![Saved only in this browser](screenshots/task3-10-saved-in-browser.jpg)

![Wix Stores still shows the old price](screenshots/task3-11-wix-stores-unchanged.jpg)

### B4. "Create Product" always fails, and fails silently

| | |
|---|---|
| **Problem** | The page calls a hard-coded **mock SDK** whose `createProduct` always throws `FORBIDDEN … STORES.PRODUCTS.CREATE`. The error goes into `errorMessage` state, but the page never shows it (it's only used to mark an empty name field). I filled in a product and clicked *Create Product*: nothing visible happened. The success path would use a blocking `window.alert()`. |
| **Impact** | Merchants fill in a long form, click, and get no product and no explanation. |
| **Solution** | Create the product with the real Catalog V3 **Create Product** call from a backend route, with *Manage Products* or `auth.elevate()`. Show errors inline or with `dashboard.showToast()`. On success, show a toast and open the new product. Remove `alert()`. |
| **Docs** | [Create Product (Catalog V3)](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/create-product) · [showToast()](https://dev.wix.com/docs/sdk/host-modules/dashboard/show-toast) · [Elevation](https://dev.wix.com/docs/overview/auth-permissions/elevation) |

![Create Product: no feedback, and "No products found" for related products](screenshots/task3-04-create-product-silent.jpg)

### B5. Blog posts are created empty, and "success" is shown even without Wix Blog

| | |
|---|---|
| **Problem** | The post body is read from `editorValue.current`, a `useRef('')` that is **never assigned** (the editor updates a different state variable). So every post is sent with empty content. My test site **has no Wix Blog** (its Blog dashboard page says "This page isn't available"), yet the app showed **"Blog post created!"**. The new post never appeared. *Your Blog Posts* shows two **hard-coded sample posts** (`INITIAL_BLOG_POSTS`) whenever the real list fails. The status is sent as `PUBLISHED` in one call and `published` in another. |
| **Impact** | Merchants think they published an announcement that is empty or doesn't exist. The list shows posts that aren't theirs. |
| **Solution** | Use the editor's actual value. Create the post with the Blog **Draft Posts** API from the backend, then publish it. Send proper Ricos `richContent` so bold, links and lists survive (stripping HTML tags loses them). Check that Wix Blog is installed (`site.installedWixApps` from Get App Instance) and offer "Install Wix Blog" when it isn't. Never show sample data as real posts. Add Wix Blog to the listing's requirements. |
| **Docs** | [Create Draft Post](https://dev.wix.com/docs/api-reference/business-solutions/blog/draft-posts/create-draft-post) · [Get App Instance (installedWixApps)](https://dev.wix.com/docs/api-reference/app-management/app-instance/get-app-instance) |

![Success toast, while the editor still holds the body](screenshots/task3-06-blog-created-toast.jpg)

![The list shows hard-coded posts](screenshots/task3-07-blog-list-hardcoded.jpg)

![The test site has no Wix Blog](screenshots/task3-08-wix-blog-not-installed.jpg)

### B6. "Import Image" ignores the image the user picked

| | |
|---|---|
| **Problem** | `dashboard.openMediaManager()` returns the merchant's chosen image, but the code ignores it. It calls a mock `importFile` without `await` and always sets the featured image to `/bug.png`. |
| **Impact** | Every post gets the wrong image, whatever the merchant chose. |
| **Solution** | Use the returned file descriptor (`items[0]`) directly. It's already in the Media Manager, so no import is needed. Use the Media Manager **Import File** call, awaited, from the backend only for external URLs. |
| **Docs** | [openMediaManager()](https://dev.wix.com/docs/sdk/host-modules/dashboard/open-media-manager) · [Import File](https://dev.wix.com/docs/api-reference/assets/media/media-manager/files/import-file) |

## Major

### M1. Mixed and deprecated catalog APIs

| | |
|---|---|
| **Problem** | The product list uses Catalog **V1** (`/stores-reader/v1/products/query`, despite a code comment saying "Catalog V3"). The edit modal uses Catalog **V3** (`/stores/v3/products/{id}`). *Create Product → Load Products* uses a deprecated V1 search mock that returns nothing, so it shows **"No products found"** on a store with 9 products. |
| **Impact** | Wix says the two versions "are not backwards compatible", so each page breaks on one kind of site. Related products never load. |
| **Solution** | Call **Get Catalog Version** once per flow and use V3 **Query/Search Products** consistently. |
| **Docs** | [Catalog versioning](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-versioning/introduction) · [Query Products (V3)](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/query-products) |

### M2. Only the first 100 products are ever shown

| | |
|---|---|
| **Problem** | The list requests `paging: { limit: 100 }` once and never asks for the next page. |
| **Impact** | Larger stores silently lose products from the dashboard. |
| **Solution** | Use `cursorPaging` with the `pagingMetadata` cursor, plus "Load more" or infinite scroll and search. |
| **Docs** | [Query Products (V3) — cursor paging](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/query-products) |

### M3. Wrong permissions: too many, and still missing the ones it needs

| | |
|---|---|
| **Problem** | The consent screen asks for **Manage payments**, **Manage contacts** and **Read your email address**, which no feature uses. It asks only to **Read** products, while editing and creating need **Manage Products**, and it doesn't ask for **Manage Media Manager**, which importing needs. |
| **Impact** | A frightening consent screen lowers installs and trust, and the features it does promise can't work. |
| **Solution** | Request exactly: Read and Manage Products, Read Categories, Manage Blog (only if the blog stays), Manage Media Manager. Drop payments, contacts and personal email. |
| **Docs** | [About permissions for Wix apps](https://dev.wix.com/docs/build-apps/develop-your-app/auth/permissions/about-permissions) |

![Permissions requested at install](screenshots/task3-02-permissions.jpg)

### M4. Broken "Upgrade" buttons, and one plays music

| | |
|---|---|
| **Problem** | The pricing URL is hard-coded as `…/apps/upgrade/0a2f-THIS-IS-A-BUG-jdk4?appInstanceId=d546f2f9-…`. The app ID is wrong, and the "instance ID" is actually the app's ID. The app is listed as **Free** with no paid plan. On the blog page, *Upgrade* plays the "La Cucaracha" song and turns into *Pause*. |
| **Impact** | A dead end on the main monetisation button, and a surprising sound in a business dashboard. |
| **Solution** | Show *Upgrade* only when paid plans exist. Build `https://www.wix.com/apps/upgrade/<APP_ID>?appInstanceId=<INSTANCE_ID>` from the real instance and open it in a new tab. Remove the audio. |
| **Docs** | [Set up a Wix pricing page](https://dev.wix.com/docs/build-apps/launch-your-app/pricing-and-billing/set-up-a-wix-pricing-page) |

### M5. "Related product" links a random second product

| | |
|---|---|
| **Problem** | Choosing a related product also adds a **random different product**. I chose *Portable Bluetooth Speaker* and got *Relaxed Linen Trousers* as well. |
| **Impact** | Wrong cross-sells published on the merchant's blog. |
| **Solution** | Link exactly the selected product(s). |
| **Docs** | [Query Products (V3)](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/query-products) (to load and select products) |

![One product picked, two linked](screenshots/task3-05-related-product-random.jpg)

## Minor (UI/UX)

| # | Problem | Impact | Solution | Docs |
|---|---|---|---|---|
| m1 | Prices show as **"$299.00 ILS"**: a hard-coded `$` plus the currency code. The editor's price field has a fixed `$`. *Create Product* defaults to **USD** and offers a per-product currency, although a store has one site currency (ILS here). | Wrong-looking prices; products that can't be priced in another currency anyway | Format with `Intl.NumberFormat(locale, { style: 'currency', currency })` from the product's currency fields or the site currency. Remove the per-product currency picker. | [Query Products — `CURRENCY` field](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/query-products) · [Get App Instance — `site.paymentCurrency`](https://dev.wix.com/docs/api-reference/app-management/app-instance/get-app-instance) |
| m2 | An **empty store** shows "No Stores connected — Please install Wix Stores", and **any 403** is treated as "Stores not installed". | Misleading next step for new stores and permission problems | Tell apart "no products yet", "Wix Stores not installed" (`installedWixApps`) and "permission missing" | [Get App Instance](https://dev.wix.com/docs/api-reference/app-management/app-instance/get-app-instance) |
| m3 | After *Create Post*, the title clears but the **body stays** in the editor. *Cancel* calls `window.history.back()` inside the iframe. | Easy to post the same text twice; Cancel may do nothing | Reset the editor after success; use `dashboard.navigate()` for Cancel | [navigate()](https://dev.wix.com/docs/sdk/host-modules/dashboard/navigate) |
| m4 | The edit modal doesn't preselect the product's **category** (it's in *Electronics*), and currency is a free-text field. | Saving can silently clear or garble data | Preselect from the product; currency isn't editable per product | [Update Product (V3)](https://dev.wix.com/docs/api-reference/business-solutions/stores/catalog-v3/products-v3/update-product) |
| m5 | **Public source maps** ship the full source to every visitor, and product data is logged to the console. | Exposes internals (that's how B1 and B2 were found) | Disable production source maps; remove debug logging | [Security and privacy best practice](https://dev.wix.com/docs/build-apps/launch-your-app/legal-and-security/security-and-privacy-best-practice) |

## App Market listing

| # | Problem | Solution | Docs |
|---|---|---|---|
| L1 | Developer name **"WIX {devs}"** uses the Wix brand. | Use the company's own name | [Add your app info](https://dev.wix.com/docs/build-apps/launch-your-app/market-listing/add-your-app-info) ("Don't include 'Wix'…") · [Add your company info](https://dev.wix.com/docs/build-apps/launch-your-app/market-listing/add-your-company-info) |
| L2 | Website is the placeholder **`https://www.test.com/`**, support is a generic Gmail address, and the privacy policy is **Wix's**. | Real website, support channel and the developer's own policy | [Add your company info](https://dev.wix.com/docs/build-apps/launch-your-app/market-listing/add-your-company-info) |
| L3 | **One** screenshot, and it shows raw **`<p>`** HTML inside product descriptions. | 5–6 screenshots of the app in use (1200×900, 4:3), with no rendering bugs | [Add your media](https://dev.wix.com/docs/build-apps/launch-your-app/market-listing/add-your-media) |
| L4 | Requirements list only Wix Stores, but the app also needs **Wix Blog**. The name "La Cucaracha" doesn't say what the app does. | List every required Wix app; use a descriptive name | [Add your app info](https://dev.wix.com/docs/build-apps/launch-your-app/market-listing/add-your-app-info) |

![Listing: one screenshot, with raw HTML in descriptions](screenshots/task3-01-listing.jpg)
