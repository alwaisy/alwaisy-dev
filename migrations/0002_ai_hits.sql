-- Pages fetched by AI crawlers and agents, logged by the Worker.
CREATE TABLE IF NOT EXISTS ai_hits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bot TEXT NOT NULL,
    path TEXT NOT NULL,
    created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_hits_created_at ON ai_hits(created_at DESC);
