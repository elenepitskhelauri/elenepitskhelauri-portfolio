CREATE TABLE portfolio_visits (
 session_id uuid PRIMARY KEY,
 visitor_id uuid NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(),
 last_seen_at timestamptz NOT NULL DEFAULT now(),
 engagement_seconds integer NOT NULL DEFAULT 0 CHECK (engagement_seconds BETWEEN 0 AND 21600),
 device text NOT NULL CHECK (device IN ('desktop','tablet','mobile','unknown')),
 source text NOT NULL CHECK (source IN ('direct','search','github','linkedin','social','other')),
 CHECK (last_seen_at >= started_at)
);

CREATE TABLE portfolio_events (
 event_id uuid PRIMARY KEY,
 session_id uuid NOT NULL REFERENCES portfolio_visits(session_id),
 event_type text NOT NULL CHECK (event_type IN ('section','project','certificate','cv','external')),
 target text NOT NULL CHECK (length(target) BETWEEN 1 AND 100),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(session_id,event_type,target)
);

CREATE INDEX portfolio_visits_visitor_idx ON portfolio_visits(visitor_id);

CREATE INDEX portfolio_visits_started_idx ON portfolio_visits(started_at DESC);

CREATE INDEX portfolio_events_created_idx ON portfolio_events(created_at DESC);

CREATE INDEX portfolio_events_type_target_idx ON portfolio_events(event_type,target);

CREATE TABLE portfolio_admin_attempts (attempt_key text NOT NULL PRIMARY KEY, window_start timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL CHECK (attempts>=0));

REVOKE ALL ON portfolio_visits, portfolio_events, portfolio_admin_attempts FROM PUBLIC;
