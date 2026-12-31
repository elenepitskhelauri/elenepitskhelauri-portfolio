# Portfolio analytics

This directory contains the standalone Neon Functions backend and dashboard source for Elene's personal portfolio. It is separate from AMBAVI and UniBridge/EmporBridge. The website uses `analytics.js` and `analytics.css`.

- Dedicated Neon project: Portfolio Analytics (Frankfurt, Free plan).
- Deployed endpoint: https://br-wispy-feather-bho4pncj-portfolioanalytics.compute.c-10.eu-central-1.aws.neon.tech/
- Owner-only dashboard: append `/admin`. Sign-in uses a one-time code delivered via Neon Auth. New signups are disabled.
- Build: `npm ci && npx esbuild backend.mjs --bundle --platform=node --format=esm --target=node24 --loader:.html=text --outfile=index.mjs`. Zip only index.mjs for Neon Functions.
- Runtime secrets: ANALYTICS_DATABASE_URL (limited portfolio_runtime role), ADMIN_SESSION_SECRET, ADMIN_USER_ID, ADMIN_EMAIL. NEON_AUTH_BASE_URL is provided by Neon. Never commit credentials.
- Migration SQL in schema.sql describes the initial empty database; do not reapply on the existing initialized project.
- Tracking requires opt-in and respects Global Privacy Control and Do Not Track; visitor IDs are random browser-local UUIDs, session IDs expire after 30 minutes of inactivity. No identity, full URLs/referrers, IP addresses, or contact form data are saved in analytics tables. Device and referral source are broad categories; these counts are estimates and can undercount or be affected by cleared storage/ad blockers.
- Daily counts are in Asia/Tbilisi; visit timestamps are stored server-side. Event counts are unique per session and target, not repeat clicks. Active time is approximate.
- Reports are protected by an HttpOnly, Secure, SameSite=Strict signed cookie; unrecognized public request origins and invalid events are rejected. Email OTP delivery relies on Neon's shared email service until a dedicated sender is configured.
- The existing Vercel project and production deployment are unchanged. Do not redeploy, link, delete, or purge Vercel projects/deployments until the owner approves after reviewing the usage/storage limit.
- Validation: syntax-checked frontend and backend, deployed Neon Function health 200; unauthenticated report 401; malformed collector payload 400; unapproved origin 403; authenticated report query 200 with empty database. Live email delivery and genuine consenting browser visits are pending owner testing.
