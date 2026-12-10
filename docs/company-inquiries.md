# Company inquiry rollout

Apply the new Supabase migration to a staging database first. The public table has RLS enabled, no anon/authenticated grants, and service-role-only access. The server actions independently require the existing platform administrator profile check.

Set SERAPHCORE_CONTACT_EMAIL, RESEND_API_KEY, RESEND_FROM_EMAIL (or RESEND_FROM), and the existing server-only Supabase credentials. Storage is authoritative; the form reports success only after capture. Notifications run after the response and can be retried by a platform owner at /admin/company-inquiries. Provider acceptance is not inbox delivery. Resend idempotency keys expire after 24 hours: before retrying an old ambiguous delivery, check provider records. No scheduled retry worker or delivery webhook is included yet.

Staging checks: successful capture, repeated request ID, three submissions per email per hour, global rate cap, missing email configuration, database outage, owner and customer notification statuses, concurrent retry, anonymous and tenant access denial, owner status updates, pagination. Do not use production customer addresses for tests. Define lead retention and deletion policy before production rollout.

Preview safety: capture and owner inquiry access are disabled when VERCEL_ENV=preview unless COMPANY_INQUIRY_STAGING_ENABLED=true. Only set that flag in a preview with an isolated staging database and safe email configuration. The global rate cap is a basic abuse ceiling, not comprehensive bot protection; use an edge/WAF rate limit or CAPTCHA if abuse occurs. The migration is not applied by this pull request. Do not point preview tests at production.
