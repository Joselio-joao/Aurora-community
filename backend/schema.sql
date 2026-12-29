CREATE TABLE IF NOT EXISTS collections (
 id TEXT PRIMARY KEY,
 title VARCHAR(100) NOT NULL,
 category VARCHAR(60) NOT NULL,
 description VARCHAR(600) NOT NULL,
 external_url TEXT NOT NULL DEFAULT '',
 cover_url TEXT NOT NULL DEFAULT '',
 cover_data TEXT,
 status VARCHAR(12) NOT NULL DEFAULT 'published' CHECK (status IN ('published','archived')),
 display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS collections_public_order_idx ON collections(status, display_order, created_at DESC);
