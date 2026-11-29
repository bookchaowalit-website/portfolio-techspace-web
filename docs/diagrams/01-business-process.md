# 01 — Business process (As-Is / To-Be)

portfolio-techspace-web (TechSpace) คือแค็ตตาล็อกเครื่องมือและเฟรมเวิร์กที่เจ้าของใช้จริง บนเว็บ Next.js ผู้เยี่ยมชมค้นหา/กรองตามหมวดแล้วอ่านบันทึก MDX ของแต่ละ stack และ client อื่นเรียกข้อมูลผ่าน MCP server (`/api/mcp`) กับ REST companion ได้ โดยไม่มีบัญชีผู้ใช้และไม่มีฐานข้อมูล

Last reviewed: 2026-11-28 · commit `6512730`

## As-Is (จากโค้ดวันนี้)

```mermaid
flowchart LR
  V["Visitor opens / (?q, ?category)"] --> HOME["server page: getAllTechStacks"]
  HOME --> MDX["read content/stacks/**/*.mdx via gray-matter (6 files)"]
  MDX --> GRID["grid filtered by query and a category the content really has"]
  GRID --> DETAIL["/stack/slug: statically generated MDX write-up"]
  AGENT["MCP client"] --> RL{"/api/mcp only: rateLimitGuard, default 60 per 60 s (env-tunable) per bearer or IP, in memory"}
  RL -->|over limit| R429["429 Too Many Requests + Retry-After"]
  RL -->|ok| AUTH{"MCP_API_TOKEN set?"}
  AUTH -->|"no: bearer not required by the code"| TOOLS
  AUTH -->|"yes, token matches"| TOOLS["7 tools: roll_dice, list_stacks, get_stack, search_stacks, site_summary, page_summary, render_stack_markdown"]
  AUTH -->|"yes, missing or wrong"| R401["rejected by withMcpAuth"]
  TOOLS --> TS["src/data/tech-stacks.ts (12 entries)"]
  TOOLS --> PS["page_summary reads an MDX file by path"]
  REST["REST client"] --> AG["discovery, schema, data/stacks: authGuard + CORS, no rate limit"]
  AG --> TS
  REST --> HEALTH["/api/mcp/health: public, status and uptime only"]
  PUSH["push or PR"] --> CI["CI + security workflows"]
  PUSH -.->|"push to main"| VERCEL["Vercel Git link builds main, production updates when the build succeeds (verified 2026-11-28), not gated by CI"]
  VERCEL --> SMOKE["deploy-smoke.yml on a successful Production deployment: GET /, then /api/health commit marker, then /stack/nextjs"]
```

Sources: `src/app/page.tsx`, `src/lib/mdx.ts`, `src/app/stack/[slug]/page.tsx`, `src/app/api/mcp/route.ts`, `src/lib/mcp/tools.ts`, `src/lib/mcp/rateLimiter.ts`, `src/lib/mcp/controllers.ts`, `src/app/api/mcp/discovery/route.ts`, `src/app/api/mcp/data/stacks/route.ts`, `src/app/api/health/route.ts`, `.github/workflows/deploy-smoke.yml`, `scripts/deploy-smoke.sh`, `PRODUCT.md`

ข้อเท็จจริงจากโค้ด:

- หน้าเว็บอ่านบันทึกจากไฟล์ MDX (6 รายการ) แต่ MCP และ REST อ่านจาก `src/data/tech-stacks.ts` (12 รายการ) สองพื้นผิวจึงแสดงแค็ตตาล็อกไม่ตรงกัน (ตรงกับที่ `PRODUCT.md` ระบุ)
- production ตั้ง `MCP_API_TOKEN` หรือไม่ [ต้องยืนยัน]: `PRODUCT.md` ผลตรวจ 2026-10-22 ว่า endpoint เปิดสาธารณะ ส่วนโค้ดไม่บังคับ bearer เมื่อไม่ได้ตั้ง token
- rate limiter (เฉพาะ `/api/mcp`) เก็บใน memory ของ instance เดียว (Map); ผลบน Vercel หลาย instance [ต้องยืนยัน]
- Vercel Git link ของโปรเจกต์ `bookchaowalit-techspace-frontend` ชี้ repo นี้ branch production `main` (ตรวจผ่าน Vercel API 2026-11-28) push ไป main จึง deploy และ workflow `deploy-smoke.yml` รันเมื่อ deploy สำเร็จ; production = `6512730` ส่วน main HEAD `a19e013` ล้ำหน้าเฉพาะ commit ใน `docs/`
- ไม่มี product analytics; Sentry (errors only) เมื่อมี DSN (`beforeSend` ลบ request, user, breadcrumbs, extra, ตัด query/hash ใน URL และข้อความ error, ไม่ส่ง performance transaction) ตั้งบน Vercel จริงหรือไม่ [ต้องยืนยัน]

## To-Be (docs/measurement/KPI-PLAN.md และ PRODUCT.md)

```mermaid
flowchart LR
  V["Visitor opens /"] --> GRID["grid from MDX"]
  GRID --> DETAIL["/stack/slug write-up"]
  AGENT["MCP or REST client"] --> TOOLS["MCP tools"]
  TOOLS --> ONE["one catalog: same entries as the web page"]
  GRID --> ONE
  V --> PH["PostHog free tier: write-up reach, filter use (KPI-PLAN)"]
  AGENT -.->|"server handler of tools/call only, fields tool and ok (KPI-L-02)"| PH
  PUSH["push to main"] --> DEPLOY["Vercel Git deploy (owner action D9 done, verified 2026-11-28)"]
```

Sources: `docs/measurement/KPI-PLAN.md` (KPI-O-01, KPI-L-01, KPI-L-02; owner decision D4), `PRODUCT.md` §What it does not do, §Live and deploy state

## Gap

| ID | As-Is → To-Be | Status | Owner | Evidence |
|---|---|---|---|---|
| G1 | เว็บอ่าน MDX 6 รายการ แต่ MCP/REST อ่าน `tech-stacks.ts` 12 รายการ → แค็ตตาล็อกเดียวกันทั้งสองพื้นผิว (PRODUCT.md ระบุว่าเป็นความไม่ตรงกัน) | todo | claude | `PRODUCT.md` §What it does not do; `src/lib/mcp/tools.ts` |
| G2 | ไม่มี product analytics → PostHog ตามข้อกำหนด KPI (D4) ซึ่งยังไม่มี account หรือ key | blocked | owner | `docs/measurement/KPI-PLAN.md`; `PRODUCT.md` (ไม่มี PostHog account) |
| G3 | push ไป main ไม่ deploy (Vercel Git link ชี้ repo เก่า ตาม PRODUCT.md) → Vercel Git deploy (D9) | done | owner | `PRODUCT.md` §Live and deploy state; Vercel API 2026-11-28: project `bookchaowalit-techspace-frontend` Git link → `bookchaowalit-website/portfolio-techspace-web`, production branch `main` |
| G4 | deploy smoke ตรวจ `/` ก่อนรอ commit marker จึงอาจตรวจ deployment เก่าช่วง alias ย้าย → ตรวจ marker ก่อน | todo | claude | `PRODUCT.md` §Known limits; `scripts/deploy-smoke.sh` |

## Open questions

- `MCP_API_TOKEN` ตั้งบน production หรือไม่ (PRODUCT.md ว่า endpoint จริงเป็น public ณ 2026-10-22)
