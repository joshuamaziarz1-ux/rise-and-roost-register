CREATE TABLE IF NOT EXISTS rr_analytics_visitors(workspace_id TEXT NOT NULL, id TEXT NOT NULL, first_at INTEGER NOT NULL, PRIMARY KEY(workspace_id,id));
CREATE TABLE IF NOT EXISTS rr_analytics_sessions(workspace_id TEXT NOT NULL, id TEXT NOT NULL, visitor_id TEXT NOT NULL, first_at INTEGER NOT NULL, last_at INTEGER NOT NULL, source TEXT NOT NULL, campaign TEXT NOT NULL, medium TEXT NOT NULL, utm_source TEXT NOT NULL, country TEXT NOT NULL, PRIMARY KEY(workspace_id,id));
CREATE INDEX IF NOT EXISTS rr_analytics_sessions_time ON rr_analytics_sessions(workspace_id,first_at);
CREATE INDEX IF NOT EXISTS rr_analytics_sessions_active ON rr_analytics_sessions(workspace_id,last_at);
CREATE TABLE IF NOT EXISTS rr_analytics_events(workspace_id TEXT NOT NULL, id TEXT NOT NULL, session_id TEXT NOT NULL, visitor_id TEXT NOT NULL, at INTEGER NOT NULL, kind TEXT NOT NULL, page TEXT NOT NULL, product_id TEXT NOT NULL, quantity INTEGER NOT NULL DEFAULT 0, closed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(workspace_id,id));
CREATE INDEX IF NOT EXISTS rr_analytics_events_time ON rr_analytics_events(workspace_id,at);
CREATE TABLE IF NOT EXISTS rr_analytics_baskets(workspace_id TEXT NOT NULL, id TEXT NOT NULL, session_id TEXT NOT NULL, created_at INTEGER NOT NULL, last_at INTEGER NOT NULL, quantity INTEGER NOT NULL DEFAULT 0, ordered INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(workspace_id,id));
CREATE INDEX IF NOT EXISTS rr_analytics_baskets_time ON rr_analytics_baskets(workspace_id,created_at);
CREATE TABLE IF NOT EXISTS rr_analytics_meta(workspace_id TEXT PRIMARY KEY, started_at INTEGER NOT NULL, cleanup_at INTEGER NOT NULL DEFAULT 0);
