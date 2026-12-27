<!-- coderabbit-ai-generated:v1 -->

# Marketplace world and local preview

The Marketplace opens with a navigable Three.js world. Select a destination in the scene or use the destination buttons. Drag to orbit, scroll to zoom, and use the movement buttons or focus the world and use WASD or arrow keys. Select **Browse marketplace** to open the catalog, or **Explore 3D world** to return from any page. A static illustrated view and destination buttons are available when WebGL is unavailable.

## Local sample data

The local preview seed is synthetic and must not be applied to a remote database. From the repository root, apply local migrations and seed the local database:

```sh
npx wrangler d1 migrations apply DB --local --config wrangler.marketplace.toml
npm run seed:marketplace:local
npm run dev:marketplace-api -- --local --var MARKETPLACE_SELLER_UPLOADS_ENABLED:true
VITE_MARKETPLACE_PREVIEW=true npm run dev:marketplace
```

Open `http://localhost:5174/`. The final two commands run in separate terminals. The seed creates a fictional local customer, orders, library, reviews, downloads and seller submission, along with sample catalog and creator records. The sample session expires after one day; rerun the seed to renew it. To view the synthetic account in the local browser, set an HttpOnly cookie named `max_session` to 64 lowercase `a` characters for `http://localhost:5174/`. This is a public test value for this local fixture only.

Sports samples are served only by the Vite development preview when `VITE_MARKETPLACE_PREVIEW=true`; the production database schema does not support a sports release type. Sample records and account activity are fictional. The preview does not provide payment settlement or file delivery; it does not publish real products.

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:e43b6e6d848fd6d770994594ea35a53958e7adf2ce125366f96a598e6863631a -->

## Commercial catalogue preview

Use the [commercial catalogue](../catalogue/MAX-COMMERCIAL-CATALOGUE.md) with the existing local Marketplace D1 binding. If the local schema has not been installed, apply the Marketplace migrations first.

```sh
npx wrangler d1 migrations apply DB --local --config wrangler.marketplace.toml
npm run seed:commercial-catalogue:local
npm run build:marketplace
npm run dev:marketplace-api -- --local --var ENVIRONMENT:local
```

The last command serves the built Marketplace and its API at `http://localhost:8788/`. Open **Browse marketplace** for the six preview entries. The local seed accepts no arguments. Repeating it preserves existing rows, and conflicting catalogue keys stop the batch. It creates no approvals, published listings, orders, or downloads. The candidate and supporting portfolio entries are not available for purchase.

## Owner upload

<!-- /coderabbit-ai-generated:v1 -->

In Portal, sign in with Governor access, open **Marketplace**, and complete **Owner upload**. Enter the details, choose a file up to 128 KiB and confirm the rights statement. Submit it and open **Review submissions** to view the pending entry. A Governor can enter a review note and approve or reject it. Approval records a decision and does not publish a listing. Deploy the owner-upload migration and both Worker updates before using this flow outside the local sandbox; see [Marketplace seller intake](MARKETPLACE_SELLER_INTAKE.md).
