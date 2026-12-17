# Cloudflare R2 + Workers Static Assets + DNS Setup Status

**Company:** TRIVENI DSC & eTENDER SERVICE PRIVATE LIMITED  
**Cloudflare Account ID:** `41a0ad2fc40acf6d7f746e2fce5abf42`

---

## 1. Provisioned Cloudflare Resources (Live)

1. **Cloudflare R2 Document Bucket:**
   - **Bucket Name:** `triveni-dsc-documents`
   - **Location:** `APAC` (Standard storage class)
   - **S3 Endpoint:** `https://41a0ad2fc40acf6d7f746e2fce5abf42.r2.cloudflarestorage.com`
2. **Cloudflare Frontend Deployment (Workers Static Assets):**
   - **Worker Name:** `triveni-dsc-portal` ([cloudflare.config.ts](file:///e:/TDSC%20DSC%20MANAGEMENT%20SYSTEM/client/cloudflare.config.ts))
   - **Live URL:** `https://triveni-dsc-portal.kumar-ravishankar3.workers.dev`
   - **SPA Routing:** `notFoundHandling: "single-page-application"` (serves `/admin`, `/customer`, `/employee`, `/products`, etc. cleanly)

---

## 2. Final Steps Required in Dashboard / `.env`

### A. R2 API Keys + MongoDB Atlas (`server/.env`)
OAuth CLI tokens do not permit generating permanent R2 S3 API tokens, so create one in the Cloudflare Dashboard:
1. Cloudflare Dashboard -> **R2 Object Storage** -> **Manage R2 API Tokens** -> **Create API Token** (Object Read & Write scoped to `triveni-dsc-documents`).
2. Update `server/.env`:
   ```env
   NODE_ENV=production
   USE_IN_MEMORY_DB=false
   MONGODB_URI=<YOUR_MONGODB_ATLAS_URI>

   STORAGE_PROVIDER=r2
   R2_ACCOUNT_ID=41a0ad2fc40acf6d7f746e2fce5abf42
   R2_BUCKET=triveni-dsc-documents
   R2_ACCESS_KEY_ID=<YOUR_R2_ACCESS_KEY_ID>
   R2_SECRET_ACCESS_KEY=<YOUR_R2_SECRET_ACCESS_KEY>
   R2_ENDPOINT=https://41a0ad2fc40acf6d7f746e2fce5abf42.r2.cloudflarestorage.com
   ```

### B. Custom Domain DNS (`apply.trivenidsc.com`)
Currently `cf zones list` is empty and `trivenidsc.com` does not resolve in public DNS (`Non-existent domain`). Once your domain is registered and ready for Cloudflare DNS:
1. Add the domain zone in Cloudflare (`cf.cmd zones create --name trivenidsc.com`) and update the domain's nameservers at your registrar to the two Cloudflare nameservers provided.
2. Add `"apply.trivenidsc.com"` under `worker.domains` in `client/cloudflare.config.ts`:
   ```ts
   domains: ['apply.trivenidsc.com'],
   ```
   and run `cf.cmd deploy` from `client/`.
3. Point `api.trivenidsc.com` (CNAME/A record in Cloudflare DNS) to your Node.js/Express backend host and set `VITE_API_URL=https://api.trivenidsc.com/api` before rebuilding/redeploying `client/`.
