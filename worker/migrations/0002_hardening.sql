-- 0002: indexes for per-user counts and expiry cleanup, plus a hashed client IP on
-- magic_links so POST /api/auth/request can be capped per IP and globally.
-- 0001 already has idx_magic_links_email, idx_sessions_user, idx_alert_rules_user and
-- idx_alert_events_user, so none of those are recreated here.

ALTER TABLE magic_links ADD COLUMN ip_hash TEXT;

CREATE INDEX IF NOT EXISTS idx_magic_links_ip ON magic_links(ip_hash, created_at);
-- Serves both the global hourly cap and the daily purge of old links.
CREATE INDEX IF NOT EXISTS idx_magic_links_created ON magic_links(created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_scenarios_user ON scenarios(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);
