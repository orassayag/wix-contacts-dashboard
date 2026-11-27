# Task 2 — Review of "AI Product Images" (by MarketPushApps)

I installed the app on my Wix test store (*ShopNest*, Wix Stores with sample products), generated
images for a product, published one to the store, and went through every tab. I also reviewed
the App Market listing (text, images, pricing, reviews) and the consent screen.

![App Market listing](screenshots/task2-1-listing.jpg)

## Summary

| | |
|---|---|
| **Verdict** | A genuinely good core product, hurt by inconsistent credit messaging and pushy review and support tactics |
| **Best part** | Image quality and speed: two realistic, on-prompt images in about 20 seconds, with the product kept intact |
| **Biggest problems** | Free credits are described three different ways; a button sends a chat message in the user's name; a rating request comes straight after a free-credit gift; the support-chat greeting blocks the Generate button |
| **Top missing feature** | Images per product variant (each colour), saved straight to the variant's option images |

## Positive feedback

1. **The output is excellent.** The prompt *"bright modern kitchen counter, soft morning light"*
   returned two photoreal scenes in about 20 seconds. Shape, shading and proportions of the
   product were kept, and the lighting matched the new background. This is exactly what the
   listing promises.

   ![Two generated images, side by side](screenshots/task2-4-generated.jpg)

2. **It feels native to Wix.** It is built with the Wix Design System, opens straight into the
   editor on first launch, and has a short "30-second tour".
3. **It meets merchants where they work.** A **dashboard plugin** on the Wix Stores product page
   ("Add even more studio-quality images… Generate") lets merchants generate without opening the
   app. That's a smart use of Wix extensions.

   ![Dashboard plugin on the Wix Stores product page](screenshots/task2-8-product-page-plugin.jpg)

4. **Publishing works in one click.** *Publish* added the image to the product in Wix Stores
   right away.
5. **The listing sells well.** It has a clear value proposition, seven before/after slides that
   show real use cases (backgrounds, models, enhancement, text replacement), a free plan, a "Wix
   Choice" badge, Aria (dashboard AI assistant) support, and a developer who replies to
   reviews.

## Negative feedback and bugs

| # | Issue | Type | Impact | Suggestion |
|---|---|---|---|---|
| 1 | **Free credits are described three ways.** The listing says *"Start free with 10 credits"*. The app shows **5 credits** after install. The plan panel says **"8 / 20"** after unlocking more. | Marketing / bug | Merchants feel misled before they've paid anything; reviewers can flag it as inaccurate listing information | One number everywhere, e.g. "5 free credits + 5 more when you…" |
| 2 | **Credit cost is hidden.** Each prompt makes 2 images and costs **2 credits**, but nothing says so before generating. The counter stayed at 5 until I reloaded the page, then showed 3. | UX / bug | Users burn their free credits without knowing; the stale counter looks like a bug | Show "Uses 2 credits" on the Generate button, and refresh the counter after each generation |
| 3 | **"Unlock 5 free credits" sends a chat message in my name.** One click posted *"Hi! Can I get 5 more free credits?"* to the vendor's support chat without asking. | UX / trust | Acting in the user's name without consent; the conversation becomes a sales channel | Grant the credits directly, or ask before sending anything |
| 4 | **A rating request comes straight after the gift.** Right after the 5 credits arrived, the chat bot asked *"can I ask a small favour?… How would you rate AI Product Images so far?"*. A *"Rate it in one click"* banner also appears after the very first generation. | Policy risk | Asking for a rating right after giving credits looks like an incentivised review, which App Market guidelines don't allow. It also inflates the 5.0 rating (555 of 568 reviews are 5★), which hurts trust in the App Market. | Ask only after real success (e.g. after publishing a few images), and never next to a reward |
| 5 | **The support chat blocks the Generate button.** On first open, the vendor's chat greeting appears bottom-right, over the prompt's send arrow. Clicking the arrow does nothing; only pressing Enter worked. No console error. | Bug | The first-run experience looks broken | Don't auto-open the chat greeting in the editor, or offset it from the prompt bar |
| 6 | **A published image is added last.** It doesn't become the main image, and there's no option to make it so. | UX | The main purpose (a better main photo) needs an extra trip to Wix Stores | "Set as main image" option when publishing |
| 7 | **The permissions overlap.** It asks for both *Manage products* and *Manage catalog*, plus *Read … email details*. | Permissions | A longer consent screen lowers install rate and trust | Request the minimum, and explain each permission in the listing |
| 8 | **The listing image shows another brand.** The "Add or Replace Any Text" slide changes a T-shirt to read *"AI PACKSHOTS"* (apparently another product name). The "From Blurry to Brilliant" before and after are almost identical. | Marketing | Confusing branding; a weak example undersells the feature | Use the app's own name and a clearer before/after |
| 9 | **The dashboard cross-sells.** A "More Apps" tab lists 12 other apps by the same developer inside the paid tool. | UX | Distracting | Move it to a footer link |
| 10 | **English only.** The app and listing are English only. | Reach | Wix Stores is global | Localise the main flows |

![Install consent screen](screenshots/task2-2-permissions.jpg)

![First open: 5 credits, not 10](screenshots/task2-3-first-open-5-credits.jpg)

![After reload: 3 credits and a rating banner](screenshots/task2-5-credits-after-reload.jpg)

![The button posts a chat message for the user](screenshots/task2-6-unlock-sends-chat.jpg)

![Credits granted, then a rating request](screenshots/task2-7-rating-ask.jpg)

## Missing features

1. **Variant-aware images (top request).** The test product has **Color: Graphite / Mist Blue /
   Sunset**, but the app only works with product-level images. Generating each colour from one
   photo and saving it to that variant's option images in Wix Stores would remove a real photo
   shoot cost for most apparel and electronics stores.
2. **Bulk catalogue run.** Apply one style (e.g. "white studio background") to every product, or to
   a category, in one job, with a review queue before publishing.
3. **Alt text and SEO.** Write descriptive alt text for each published image. Wix Stores supports
   it, and it helps accessibility and image search.
4. **Brand presets.** Save a brand background, lighting and aspect ratio once, and reuse them.
5. **Credit estimate before running.** "This will use 2 credits; 3 left."
