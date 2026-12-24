-- Additive private storage only. No change to existing business or library tables.
CREATE TABLE IF NOT EXISTS rr_kitchen_tools (
 workspace_id TEXT PRIMARY KEY REFERENCES workspaces(id),
 version INTEGER NOT NULL DEFAULT 1,
 data_json TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rr_recipe_photos (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id),
 id TEXT NOT NULL,
 mime TEXT NOT NULL,
 bytes BLOB NOT NULL,
 created_at TEXT NOT NULL,
 PRIMARY KEY (workspace_id,id)
);
