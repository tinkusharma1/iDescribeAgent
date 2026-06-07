import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../database/index.js';

export const versionsRouter = Router();

// Get all versions for a project
versionsRouter.get('/:projectId', (req, res) => {
  const { projectId } = req.params;
  const versions = db.prepare(`
    SELECT v.*, 
      (SELECT COUNT(*) FROM project_files WHERE project_id = v.project_id AND version_added <= v.version_number) as total_files
    FROM project_versions v
    WHERE v.project_id = ?
    ORDER BY v.version_number DESC
  `).all(projectId);

  res.json(versions.map((v: any) => ({
    ...v,
    snapshot: JSON.parse(v.snapshot || '{}'),
  })));
});

// Get architecture at a specific version
versionsRouter.get('/:projectId/architecture/:versionNumber', (req, res) => {
  const { projectId, versionNumber } = req.params;
  const arch = db.prepare(
    'SELECT * FROM project_architecture WHERE project_id = ? AND version_number = ?'
  ).get(projectId, parseInt(versionNumber)) as any;

  if (!arch) return res.status(404).json({ error: 'Architecture not found for this version' });

  res.json({
    ...arch,
    components: JSON.parse(arch.components || '[]'),
    connections: JSON.parse(arch.connections || '[]'),
    health: JSON.parse(arch.health || '{}'),
    report: JSON.parse(arch.report || '{}'),
    inferred_relationships: JSON.parse(arch.inferred_relationships || '[]'),
  });
});

// Compare two versions (diff)
versionsRouter.get('/:projectId/diff/:v1/:v2', (req, res) => {
  const { projectId, v1, v2 } = req.params;
  const version1 = parseInt(v1);
  const version2 = parseInt(v2);

  const arch1 = db.prepare(
    'SELECT * FROM project_architecture WHERE project_id = ? AND version_number = ?'
  ).get(projectId, version1) as any;

  const arch2 = db.prepare(
    'SELECT * FROM project_architecture WHERE project_id = ? AND version_number = ?'
  ).get(projectId, version2) as any;

  if (!arch1 || !arch2) {
    return res.status(404).json({ error: 'One or both versions not found' });
  }

  const components1 = JSON.parse(arch1.components || '[]');
  const components2 = JSON.parse(arch2.components || '[]');
  const connections1 = JSON.parse(arch1.connections || '[]');
  const connections2 = JSON.parse(arch2.connections || '[]');

  const compIds1 = new Set(components1.map((c: any) => c.id));
  const compIds2 = new Set(components2.map((c: any) => c.id));

  const addedAgents = components2.filter((c: any) => !compIds1.has(c.id));
  const removedAgents = components1.filter((c: any) => !compIds2.has(c.id));

  // Detect modified agents (same id, different content)
  const modifiedAgents = components2.filter((c2: any) => {
    if (!compIds1.has(c2.id)) return false;
    const c1 = components1.find((c: any) => c.id === c2.id);
    return c1 && (c1.description !== c2.description || c1.type !== c2.type);
  });

  // Connection diff
  const connKey = (c: any) => `${c.from}->${c.to}:${c.type}`;
  const connSet1 = new Set(connections1.map(connKey));
  const connSet2 = new Set(connections2.map(connKey));

  const addedRelationships = connections2.filter((c: any) => !connSet1.has(connKey(c)));
  const removedRelationships = connections1.filter((c: any) => !connSet2.has(connKey(c)));

  res.json({
    version1,
    version2,
    addedAgents,
    removedAgents,
    modifiedAgents,
    addedRelationships,
    removedRelationships,
    summary: {
      added: addedAgents.length,
      removed: removedAgents.length,
      modified: modifiedAgents.length,
      newRelationships: addedRelationships.length,
      lostRelationships: removedRelationships.length,
    },
  });
});

// Generate AI change summary between versions
versionsRouter.post('/:projectId/ai-summary/:v1/:v2', async (req, res) => {
  const { projectId, v1, v2 } = req.params;
  const version1 = parseInt(v1);
  const version2 = parseInt(v2);

  // Check cache first
  const cacheKey = `diff_summary_${projectId}_${v1}_${v2}`;
  const cached = db.prepare('SELECT response FROM ai_cache WHERE cache_key = ?').get(cacheKey) as any;
  if (cached) {
    return res.json(JSON.parse(cached.response));
  }

  const arch1 = db.prepare(
    'SELECT * FROM project_architecture WHERE project_id = ? AND version_number = ?'
  ).get(projectId, version1) as any;
  const arch2 = db.prepare(
    'SELECT * FROM project_architecture WHERE project_id = ? AND version_number = ?'
  ).get(projectId, version2) as any;

  if (!arch1 || !arch2) {
    return res.status(404).json({ error: 'Versions not found' });
  }

  try {
    const { generateVersionDiffSummary } = await import('../services/openaiService.js');
    const summary = await generateVersionDiffSummary(
      JSON.parse(arch1.components), JSON.parse(arch1.connections),
      JSON.parse(arch2.components), JSON.parse(arch2.connections)
    );

    // Cache the result
    db.prepare('INSERT OR REPLACE INTO ai_cache (id, cache_key, response, model) VALUES (?, ?, ?, ?)').run(
      uuid(), cacheKey, JSON.stringify(summary), process.env.OPENAI_MODEL || 'gpt-4o'
    );

    res.json(summary);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
