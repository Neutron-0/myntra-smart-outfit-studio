# Security, Environment & Testing Summary

## Security Controls

- **Secrets:** `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only (`src/lib/configuration/env.ts`) and never exposed via `NEXT_PUBLIC_`.
- **Log Redaction:** `src/lib/observability/logger.ts` redacts passwords, tokens, cookies, API keys, emails, and addresses before emitting structured JSON logs.
- **Checkout Integrity:** Migration `0003` removes direct client INSERT policies on `orders` and `order_items`, forcing authoritative server-side price/stock/coupon calculation through `SECURITY DEFINER` RPC `place_order_tx`.
- **Feedback Integrity:** Both RLS (`0003`) and `/api/feedback` verify that `order_item_id`, `order_id`, `product_id`, and `variant_id` match the authenticated user's purchase.
- **Error Safety:** API routes return structured error codes and safe messages without leaking stack traces.

## Environment Modes

| Mode | Configuration | Behavior |
| --- | --- | --- |
| Guest Demo | `NEXT_PUBLIC_DATA_SOURCE_MODE=demo` (or `auto` with no Supabase vars) | Uses bundled 24-item seed catalogue + browser `localStorage` |
| Backend Dev | `NEXT_PUBLIC_DATA_SOURCE_MODE=supabase` + Supabase URL/Anon key | Connects to Supabase; surfaces explicit errors on failure |
| Production | `NODE_ENV=production` + Supabase env vars | Strict backend mode; never silently falls back to demo records |

## Testing Strategy

- **Unit & Domain Tests (`npm.cmd test`):** Vitest covering outfit compatibility, size advisor, stylist, catalogue quality, demo store, commerce pricing, env config, analytics aggregation, and `DemoProductRepository`.
- **API Route Tests (`src/lib/__tests__/api-routes.test.ts`):** Tests mocked Supabase integration, standardized envelopes, `x-request-id`, `400`/`401`/`403`/`409`/`503` paths.
- **Not Yet Automated Locally:** Playwright E2E suite and live PostgreSQL/RLS integration tests (require provisioned Supabase instance).
