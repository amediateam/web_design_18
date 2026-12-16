# Recovery V1 — initial evidence register

Status: HOLD for original source, visual parity, API, framework, routes implementation, lazy loading and module mapping. Direct environment curl failed DNS resolution; rendered web pages were available. robots.txt and sitemap.xml were unavailable to the web reader (HTTP status unknown). Original JS/CSS bytes and source maps were not available in that environment.

## Observed routes (24)
- Home: https://promer.ai/
- Pricing: https://promer.ai/pricing
- About: https://promer.ai/about
- Blog: https://promer.ai/blog
- Ad Clone: https://promer.ai/ad-clone
- Ad Concept: https://promer.ai/ad-concept
- Ad Prompt: https://promer.ai/ad-prompt
- Ad Animation: https://promer.ai/ad-animation
- Product Photoshoot: https://promer.ai/photoshoot
- Ad Library: https://promer.ai/winning-ad-library
- UGC Video: https://promer.ai/tools/ai-ugc-video-generator
- Product Video: https://promer.ai/tools/ai-product-video-generator
- Prompt to Video: https://promer.ai/tools/prompt-to-video-ai-generator
- Facebook Ads: https://promer.ai/tools/ai-facebook-ad-generator
- Instagram Ads: https://promer.ai/tools/instagram-ad-generator
- TikTok Ads: https://promer.ai/tools/tiktok-ad-ai-generator
- TikTok UGC: https://promer.ai/tools/ai-ugc-tiktok-generator
- Shopify Ads: https://promer.ai/tools/ai-ad-generator-for-shopify
- Social Media Ads: https://promer.ai/tools/ai-social-media-ad-generator
- YouTube Shorts: https://promer.ai/tools/ai-youtube-shorts-generator
- Product Image: https://promer.ai/tools/ai-product-image-generator
- Image to Video: https://promer.ai/tools/product-image-to-video-ai
- Product Ads: https://promer.ai/tools/ai-product-ad-generator
- Link to Video: https://promer.ai/tools/product-link-to-video-ai

The landing links to https://apps.promer.ai/sign-up. Some cached pages link to app.promer.ai; do not assume these are the same backend. No authentication or private endpoints probed.

## Proposed mapping — not bundle-derived
- Navigation and footer -> src/components/Layout.tsx
- Public route inventory -> src/config/routes.json
- Landing and product URL fields -> src/pages/Home.tsx, src/components/ProductForm.tsx
- Tool route templates -> src/pages/Tool.tsx
- Resource pages -> src/pages/Resource.tsx
- Local draft state -> src/hooks/useProductDraft.ts
- URL validation -> src/utils/productUrl.ts
- Stub only -> src/services/drafts.ts
- Router/lazy loading -> src/app/App.tsx (chosen for new scaffold; original unverified)
- Styles -> src/styles/global.css (neutral preview, not production CSS)

The scaffold intentionally does not call production APIs, transmit product URLs, impersonate an authentication flow, or assert recovered business logic. No actual bundle modules have been mapped yet. React/Vite and TypeScript versions are scaffold choices, not original dependency evidence. No Next.js migration or deployment.

## Source map search
Audit checks HTML script/style/modulepreload references, SourceMap/X-SourceMap headers, sourceMappingURL directives (including inline maps), conventional .map sibling for public JS/CSS, and a bounded static import graph. Only same-origin ordinary GET; halt on 403/429; no bypass. External references excluded, recorded only as counts. Reports omit raw source, query strings, source contents, secrets and cookies. A map must parse as version 3 with mappings or sections; a 200 HTML fallback does not count. Raw source extraction should be done locally in an authorized private workspace.

## Acceptance
Run npm install, npm test, npm run build. GitHub Actions also invokes the public metadata audit. A successful scaffold build does not establish production parity. Inspect evidence report for HTTP errors and incomplete discovery. Never close HOLD solely on successful CI.
