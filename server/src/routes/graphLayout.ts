import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../database/index.js';

export const graphLayoutRouter = Router();

// Get graph layout for project
graphLayoutRouter.get('/:projectId/:viewType', (req, res) => {
  const { projectId, viewType } = req.params;
  const layout = db.prepare('SELECT * FROM graph_layouts WHERE project_id = ? AND view_type = ?').get(projectId, viewType) as any;

  if (!layout) return res.json(null);

  res.json({
    ...layout,
    node_positions: JSON.parse(layout.node_positions || '{}'),
    viewport: JSON.parse(layout.viewport || '{}'),
    custom_labels: JSON.parse(layout.custom_labels || '{}'),
    custom_groups: JSON.parse(layout.custom_groups || '[]'),
  });
});

// Save/update graph layout
graphLayoutRouter.put('/:projectId/:viewType', (req, res) => {
  const { projectId, viewType } = req.params;
  const { nodePositions, viewport, customLabels, customGroups } = req.body;

  const existing = db.prepare('SELECT id FROM graph_layouts WHERE project_id = ? AND view_type = ?').get(projectId, viewType) as any;

  if (existing) {
    db.prepare(`
      UPDATE graph_layouts SET node_positions = ?, viewport = ?, custom_labels = ?, custom_groups = ?, updated_at = datetime('now')
      WHERE project_id = ? AND view_type = ?
    `).run(
      JSON.stringify(nodePositions || {}),
      JSON.stringify(viewport || {}),
      JSON.stringify(customLabels || {}),
      JSON.stringify(customGroups || []),
      projectId, viewType
    );
  } else {
    db.prepare(`
      INSERT INTO graph_layouts (id, project_id, view_type, node_positions, viewport, custom_labels, custom_groups)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      uuid(), projectId, viewType,
      JSON.stringify(nodePositions || {}),
      JSON.stringify(viewport || {}),
      JSON.stringify(customLabels || {}),
      JSON.stringify(customGroups || [])
    );
  }

  res.json({ success: true });
});
