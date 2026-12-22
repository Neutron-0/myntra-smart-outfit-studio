# API Contracts

All API endpoints return a standardized JSON envelope and include an `x-request-id` correlation header.

## Success Envelope

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "uuid",
    "source": "supabase | demo",
    "pagination": {
      "total": 24,
      "limit": 24,
      "offset": 0,
      "hasMore": false
    }
  }
}
```

## Error Envelope

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | BAD_REQUEST | SERVICE_UNAVAILABLE | INTERNAL_ERROR",
    "message": "Human-readable safe error message",
    "details": []
  },
  "meta": {
    "requestId": "uuid"
  }
}
```

## Endpoint Summary

| Endpoint | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/health` | GET | Public | Mode, data-source readiness, and configuration issues (`200 ok` / `503 degraded`) |
| `/api/auth/session` | GET | Public | Current session user, profile, and fit profile |
| `/api/auth/login` | POST | Public | Sign in via Supabase Auth (`LoginSchema`) |
| `/api/auth/signup` | POST | Public | Register via Supabase Auth (`SignupSchema`) |
| `/api/auth/logout` | POST | Public | Sign out current session |
| `/api/products` | GET | Public | Filtered, sorted, paginated catalogue (`ProductQuerySchema`) |
| `/api/outfits` | GET / POST | Public / Auth | List public/own outfits; create outfit atomically via `create_outfit_tx` |
| `/api/outfits/[shareCode]` | GET | Public | Fetch outfit by share code |
| `/api/size-advisor` | POST | Public (Auth if `saveProfile: true`) | Size advice with variant measurement matching + feedback skew |
| `/api/stylist` | POST | Public | Deterministic catalogue-grounded outfit recommendations |
| `/api/orders` | GET / POST | Auth | List user orders; place order atomically via `place_order_tx` |
| `/api/feedback` | POST | Auth | Submit fit feedback (verified against purchased `order_item`) |
| `/api/insights` | GET | Public | Aggregated non-PII store insights |
