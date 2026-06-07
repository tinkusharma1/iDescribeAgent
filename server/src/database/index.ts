import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.resolve(__dirname, '../../../data/idescribe.db');

// Ensure data directory exists
import fs from 'fs';
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  -- Projects table
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    tags TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    health_score REAL DEFAULT 0,
    metadata TEXT DEFAULT '{}'
  );

  -- Project versions
  CREATE TABLE IF NOT EXISTS project_versions (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    label TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    snapshot TEXT NOT NULL,
    change_summary TEXT DEFAULT '',
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  -- Agent files stored per project
  CREATE TABLE IF NOT EXISTS project_files (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    path TEXT NOT NULL,
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    type TEXT NOT NULL,
    frontmatter TEXT DEFAULT '{}',
    added_at TEXT DEFAULT (datetime('now')),
    version_added INTEGER DEFAULT 1,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  -- Analyzed agents per project
  CREATE TABLE IF NOT EXISTS project_agents (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    purpose TEXT DEFAULT '',
    responsibilities TEXT DEFAULT '[]',
    inputs TEXT DEFAULT '[]',
    outputs TEXT DEFAULT '[]',
    tools TEXT DEFAULT '[]',
    dependencies TEXT DEFAULT '[]',
    workflow_summary TEXT DEFAULT '[]',
    example_usage TEXT DEFAULT '',
    confidence_score REAL DEFAULT 0,
    type TEXT DEFAULT 'agent',
    file_path TEXT DEFAULT '',
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  -- Architecture data per project version
  CREATE TABLE IF NOT EXISTS project_architecture (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    version_number INTEGER NOT NULL,
    components TEXT NOT NULL DEFAULT '[]',
    connections TEXT NOT NULL DEFAULT '[]',
    description TEXT DEFAULT '',
    health TEXT DEFAULT '{}',
    report TEXT DEFAULT '{}',
    inferred_relationships TEXT DEFAULT '[]',
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  -- Workflow data per project
  CREATE TABLE IF NOT EXISTS project_workflows (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    nodes TEXT NOT NULL DEFAULT '[]',
    edges TEXT NOT NULL DEFAULT '[]',
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  -- Statistics per project
  CREATE TABLE IF NOT EXISTS project_statistics (
    project_id TEXT PRIMARY KEY,
    total_agents INTEGER DEFAULT 0,
    total_subagents INTEGER DEFAULT 0,
    total_tools INTEGER DEFAULT 0,
    total_workflows INTEGER DEFAULT 0,
    most_connected TEXT DEFAULT '',
    largest_workflow TEXT DEFAULT '',
    orphan_agents TEXT DEFAULT '[]',
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  -- Agent Repository (framework-agnostic, project-independent)
  CREATE TABLE IF NOT EXISTS agent_repository (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    purpose TEXT DEFAULT '',
    type TEXT DEFAULT 'agent',
    framework TEXT DEFAULT 'generic',
    tags TEXT DEFAULT '[]',
    definition TEXT NOT NULL,
    metadata TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  -- AI Analysis Cache
  CREATE TABLE IF NOT EXISTS ai_cache (
    id TEXT PRIMARY KEY,
    cache_key TEXT UNIQUE NOT NULL,
    response TEXT NOT NULL,
    model TEXT DEFAULT '',
    tokens_used INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    expires_at TEXT DEFAULT NULL
  );

  -- Graph layout persistence
  CREATE TABLE IF NOT EXISTS graph_layouts (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    view_type TEXT NOT NULL DEFAULT '2d',
    node_positions TEXT NOT NULL DEFAULT '{}',
    viewport TEXT DEFAULT '{}',
    custom_labels TEXT DEFAULT '{}',
    custom_groups TEXT DEFAULT '[]',
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  -- Create indexes
  CREATE INDEX IF NOT EXISTS idx_project_versions_project ON project_versions(project_id);
  CREATE INDEX IF NOT EXISTS idx_project_files_project ON project_files(project_id);
  CREATE INDEX IF NOT EXISTS idx_project_agents_project ON project_agents(project_id);
  CREATE INDEX IF NOT EXISTS idx_ai_cache_key ON ai_cache(cache_key);
  CREATE INDEX IF NOT EXISTS idx_agent_repository_name ON agent_repository(name);
  CREATE INDEX IF NOT EXISTS idx_graph_layouts_project ON graph_layouts(project_id);
`);

export default db;
export { DB_PATH };
