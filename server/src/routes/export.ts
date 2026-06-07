import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../database/index.js';
import archiver from 'archiver';

export const exportRouter = Router();

// Export project as .agentpack (ZIP archive)
exportRouter.get('/:projectId/agentpack', (req, res) => {
  const { projectId } = req.params;
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as any;
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const files = db.prepare('SELECT * FROM project_files WHERE project_id = ?').all(projectId) as any[];
  const agents = db.prepare('SELECT * FROM project_agents WHERE project_id = ?').all(projectId) as any[];
  const versions = db.prepare('SELECT * FROM project_versions WHERE project_id = ? ORDER BY version_number').all(projectId) as any[];
  const architectures = db.prepare('SELECT * FROM project_architecture WHERE project_id = ? ORDER BY version_number').all(projectId) as any[];
  const workflow = db.prepare('SELECT * FROM project_workflows WHERE project_id = ? LIMIT 1').get(projectId) as any;
  const statistics = db.prepare('SELECT * FROM project_statistics WHERE project_id = ?').get(projectId) as any;
  const graphLayouts = db.prepare('SELECT * FROM graph_layouts WHERE project_id = ?').all(projectId) as any[];

  const archive = archiver('zip', { zlib: { level: 9 } });

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${project.name.replace(/[^a-z0-9]/gi, '_')}.agentpack"`);

  archive.pipe(res);

  // Project manifest
  const manifest = {
    version: '1.0',
    projectId: project.id,
    name: project.name,
    description: project.description,
    tags: JSON.parse(project.tags || '[]'),
    created_at: project.created_at,
    updated_at: project.updated_at,
    health_score: project.health_score,
    exportedAt: new Date().toISOString(),
  };
  archive.append(JSON.stringify(manifest, null, 2), { name: 'manifest.json' });

  // Agent files
  for (const file of files) {
    archive.append(file.content, { name: `files/${file.path}` });
  }

  // Analysis data
  archive.append(JSON.stringify(agents.map((a: any) => ({
    ...a,
    responsibilities: JSON.parse(a.responsibilities || '[]'),
    inputs: JSON.parse(a.inputs || '[]'),
    outputs: JSON.parse(a.outputs || '[]'),
    tools: JSON.parse(a.tools || '[]'),
    dependencies: JSON.parse(a.dependencies || '[]'),
    workflow_summary: JSON.parse(a.workflow_summary || '[]'),
  })), null, 2), { name: 'analysis/agents.json' });

  // Architecture versions
  for (const arch of architectures) {
    archive.append(JSON.stringify({
      ...arch,
      components: JSON.parse(arch.components || '[]'),
      connections: JSON.parse(arch.connections || '[]'),
      health: JSON.parse(arch.health || '{}'),
      report: JSON.parse(arch.report || '{}'),
      inferred_relationships: JSON.parse(arch.inferred_relationships || '[]'),
    }, null, 2), { name: `architecture/v${arch.version_number}.json` });
  }

  // Workflow
  if (workflow) {
    archive.append(JSON.stringify({
      nodes: JSON.parse(workflow.nodes || '[]'),
      edges: JSON.parse(workflow.edges || '[]'),
    }, null, 2), { name: 'workflow/workflow.json' });
  }

  // Statistics
  if (statistics) {
    archive.append(JSON.stringify(statistics, null, 2), { name: 'statistics.json' });
  }

  // Versions history
  archive.append(JSON.stringify(versions.map((v: any) => ({
    ...v,
    snapshot: JSON.parse(v.snapshot || '{}'),
  })), null, 2), { name: 'versions.json' });

  // Graph layouts
  if (graphLayouts.length > 0) {
    archive.append(JSON.stringify(graphLayouts.map((g: any) => ({
      ...g,
      node_positions: JSON.parse(g.node_positions || '{}'),
      viewport: JSON.parse(g.viewport || '{}'),
      custom_labels: JSON.parse(g.custom_labels || '{}'),
      custom_groups: JSON.parse(g.custom_groups || '[]'),
    })), null, 2), { name: 'graph_layouts.json' });
  }

  archive.finalize();
});

// Export project as JSON
exportRouter.get('/:projectId/json', (req, res) => {
  const { projectId } = req.params;
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as any;
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const agents = db.prepare('SELECT * FROM project_agents WHERE project_id = ?').all(projectId) as any[];
  const latestArch = db.prepare('SELECT * FROM project_architecture WHERE project_id = ? ORDER BY version_number DESC LIMIT 1').get(projectId) as any;
  const workflow = db.prepare('SELECT * FROM project_workflows WHERE project_id = ? LIMIT 1').get(projectId) as any;
  const statistics = db.prepare('SELECT * FROM project_statistics WHERE project_id = ?').get(projectId) as any;

  const exportData = {
    project: { ...project, tags: JSON.parse(project.tags || '[]') },
    agents: agents.map((a: any) => ({
      ...a,
      responsibilities: JSON.parse(a.responsibilities || '[]'),
      inputs: JSON.parse(a.inputs || '[]'),
      outputs: JSON.parse(a.outputs || '[]'),
      tools: JSON.parse(a.tools || '[]'),
      dependencies: JSON.parse(a.dependencies || '[]'),
      workflow_summary: JSON.parse(a.workflow_summary || '[]'),
    })),
    architecture: latestArch ? {
      components: JSON.parse(latestArch.components || '[]'),
      connections: JSON.parse(latestArch.connections || '[]'),
      description: latestArch.description,
      health: JSON.parse(latestArch.health || '{}'),
      report: JSON.parse(latestArch.report || '{}'),
    } : null,
    workflow: workflow ? { nodes: JSON.parse(workflow.nodes || '[]'), edges: JSON.parse(workflow.edges || '[]') } : null,
    statistics,
  };

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="${project.name.replace(/[^a-z0-9]/gi, '_')}.json"`);
  res.json(exportData);
});

// Import .agentpack or JSON
exportRouter.post('/import', (req, res) => {
  const { manifest, agents, architecture, workflow, statistics, versions, files, graphLayouts } = req.body;

  if (!manifest) return res.status(400).json({ error: 'Invalid import data: manifest required' });

  const projectId = uuid();
  const importTransaction = db.transaction(() => {
    // Create project
    db.prepare(`
      INSERT INTO projects (id, name, description, tags, created_at, updated_at, health_score)
      VALUES (?, ?, ?, ?, ?, datetime('now'), ?)
    `).run(
      projectId, manifest.name, manifest.description || '',
      JSON.stringify(manifest.tags || []),
      manifest.created_at || new Date().toISOString(),
      manifest.health_score || 0
    );

    // Import files
    if (files && files.length > 0) {
      const insertFile = db.prepare(`
        INSERT INTO project_files (id, project_id, path, name, content, type, frontmatter, version_added)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const file of files) {
        insertFile.run(uuid(), projectId, file.path, file.name, file.content, file.type || 'markdown', '{}', 1);
      }
    }

    // Import agents
    if (agents && agents.length > 0) {
      const insertAgent = db.prepare(`
        INSERT INTO project_agents (id, project_id, name, description, purpose, responsibilities, inputs, outputs, tools, dependencies, workflow_summary, example_usage, confidence_score, type, file_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const agent of agents) {
        insertAgent.run(
          uuid(), projectId, agent.name, agent.description || '', agent.purpose || '',
          JSON.stringify(agent.responsibilities || []),
          JSON.stringify(agent.inputs || []),
          JSON.stringify(agent.outputs || []),
          JSON.stringify(agent.tools || []),
          JSON.stringify(agent.dependencies || []),
          JSON.stringify(agent.workflow_summary || []),
          agent.example_usage || '', agent.confidence_score || 0,
          agent.type || 'agent', agent.file_path || ''
        );
      }
    }

    // Import architecture
    if (architecture) {
      const archList = Array.isArray(architecture) ? architecture : [architecture];
      for (const arch of archList) {
        db.prepare(`
          INSERT INTO project_architecture (id, project_id, version_number, components, connections, description, health, report, inferred_relationships)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          uuid(), projectId, arch.version_number || 1,
          JSON.stringify(arch.components || []),
          JSON.stringify(arch.connections || []),
          arch.description || '',
          JSON.stringify(arch.health || {}),
          JSON.stringify(arch.report || {}),
          JSON.stringify(arch.inferred_relationships || [])
        );
      }
    }

    // Import workflow
    if (workflow) {
      db.prepare('INSERT INTO project_workflows (id, project_id, nodes, edges) VALUES (?, ?, ?, ?)').run(
        uuid(), projectId, JSON.stringify(workflow.nodes || []), JSON.stringify(workflow.edges || [])
      );
    }

    // Import versions
    if (versions && versions.length > 0) {
      const insertVersion = db.prepare(`
        INSERT INTO project_versions (id, project_id, version_number, label, created_at, snapshot, change_summary)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const v of versions) {
        insertVersion.run(uuid(), projectId, v.version_number, v.label || '', v.created_at || new Date().toISOString(), JSON.stringify(v.snapshot || {}), v.change_summary || '');
      }
    }

    // Import graph layouts
    if (graphLayouts && graphLayouts.length > 0) {
      const insertLayout = db.prepare(`
        INSERT INTO graph_layouts (id, project_id, view_type, node_positions, viewport, custom_labels, custom_groups)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const g of graphLayouts) {
        insertLayout.run(uuid(), projectId, g.view_type || '2d', JSON.stringify(g.node_positions || {}), JSON.stringify(g.viewport || {}), JSON.stringify(g.custom_labels || {}), JSON.stringify(g.custom_groups || []));
      }
    }
  });

  importTransaction();
  res.status(201).json({ projectId, message: 'Project imported successfully' });
});
