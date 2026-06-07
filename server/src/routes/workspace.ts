import { Router } from 'express';
import db from '../database/index.js';

export const workspaceRouter = Router();

// Get workspace overview/dashboard stats
workspaceRouter.get('/stats', (_req, res) => {
  const totalProjects = (db.prepare('SELECT COUNT(*) as count FROM projects').get() as any).count;
  const totalAgents = (db.prepare('SELECT COUNT(*) as count FROM project_agents').get() as any).count;
  const totalSubagents = (db.prepare("SELECT COUNT(*) as count FROM project_agents WHERE type = 'subagent'").get() as any).count;
  const totalWorkflows = (db.prepare("SELECT COUNT(*) as count FROM project_agents WHERE type = 'workflow'").get() as any).count;
  const totalVersions = (db.prepare('SELECT COUNT(*) as count FROM project_versions').get() as any).count;
  const totalCacheEntries = (db.prepare('SELECT COUNT(*) as count FROM ai_cache').get() as any).count;
  const totalRepoAgents = (db.prepare('SELECT COUNT(*) as count FROM agent_repository').get() as any).count;

  const recentProjects = db.prepare(`
    SELECT p.id, p.name, p.updated_at, p.health_score,
      (SELECT COUNT(*) FROM project_agents WHERE project_id = p.id) as agent_count
    FROM projects p ORDER BY p.updated_at DESC LIMIT 5
  `).all();

  res.json({
    totalProjects,
    totalAgents,
    totalSubagents,
    totalWorkflows,
    totalVersions,
    totalCacheEntries,
    totalRepoAgents,
    recentProjects: (recentProjects as any[]).map((p: any) => ({
      ...p,
    })),
  });
});

// Clear AI cache
workspaceRouter.delete('/cache', (_req, res) => {
  db.prepare('DELETE FROM ai_cache').run();
  res.json({ success: true, message: 'AI cache cleared' });
});

// Get AI cache stats
workspaceRouter.get('/cache/stats', (_req, res) => {
  const count = (db.prepare('SELECT COUNT(*) as count FROM ai_cache').get() as any).count;
  const totalTokens = (db.prepare('SELECT SUM(tokens_used) as total FROM ai_cache').get() as any).total || 0;
  res.json({ entries: count, totalTokens });
});
