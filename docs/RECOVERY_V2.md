# V2 — production architecture correction and AST laboratory

Historical V1 is preserved. Verified CI run 49828023129: scaffold build PASS, 2/2 unit tests PASS, audit job PASS. Artifact 17015885061 ZIP SHA-256 a82d3a29d36d9f0b4467328f4110ec814284a727d61dad8c57b4025a524511c5 verified against GitHub. Original audit: 88 requests, 24 HTML/29 JS/3 CSS HTTP 200; 32 map HTTP 404; no 403/429; 525 recorded edges, 501 unique, 469 unique page-to-asset edges. All route/asset observations preserved as compact inventory in evidence/v2/v1-baseline.json. Original audit ZIP remains in historical artifact.

**Architecture correction:** /_next/static/chunks/ and turbopack-0em~bi7.3eb7u.js are strong production Next.js/Turbopack evidence. Vite is a scaffold choice only. App Router/Flight require actual HTML marker evidence; exact versions unknown. 15 resources common to all routes. Shared page-resource membership does not prove shared React component ownership.

## V2 scope
- Collect public known routes/chunks and literal same-origin chunk references, with byte limits and halt on 403/429; raw bytes temporary on CI runner.
- TypeScript AST parsing without executing original JS; flat numeric Turbopack factory candidates, context call edges, JSX call counts, dynamic import and network-call counts.
- Do not infer API endpoints, request/response payloads, or auth contracts from network-call counts. No source bodies or arbitrary literals published.
- Preserve V1 preview unchanged until production component evidence exists. No Next.js migration yet.
- V2 CI emits metadata only. Unknown registry grammars, module ownership, resolved import semantics, exact version and behavioral/visual parity remain HOLD until independently verified. Tests are synthetic fixtures, not original application parity.
- Local direct network remains unavailable (DNS); use CI readback to validate V2 production results.
