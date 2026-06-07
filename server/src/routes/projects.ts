import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../database/index.js';

export const projectsRouter = Router();

// List all projects
projectsRouter.get('/', (_req, res) => {
  const projects = db.prepare(`
    SELECT p.*, 
      (SELECT COUNT(*) FROM project_agents WHERE project_id = p.id) as agent_count,
      (SELECT COUNT(*) FROM project_agents WHERE project_id = p.id AND type = 'subagent') as subagent_count,
      (SELECT COUNT(*) FROM project_files WHERE project_id = p.id) as file_count,
      (SELECT MAX(version_number) FROM project_versions WHERE project_id = p.id) as latest_version
    FROM projects p
    ORDER BY p.updated_at DESC
  `).all();

  res.json(projects.map((p: any) => ({
    ...p,
    tags: JSON.parse(p.tags || '[]'),
    metadata: JSON.parse(p.metadata || '{}'),
  })));
});

// Get single project with full data
projectsRouter.get('/:id', (req, res) => {
  const { id } = req.params;
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as any;
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const agents = db.prepare('SELECT * FROM project_agents WHERE project_id = ?').all(id);
  const files = db.prepare('SELECT id, path, name, type, added_at, version_added FROM project_files WHERE project_id = ?').all(id);
  const statistics = db.prepare('SELECT * FROM project_statistics WHERE project_id = ?').get(id) as any;
  const latestArch = db.prepare('SELECT * FROM project_architecture WHERE project_id = ? ORDER BY version_number DESC LIMIT 1').get(id) as any;
  const workflow = db.prepare('SELECT * FROM project_workflows WHERE project_id = ? LIMIT 1').get(id) as any;
  const versions = db.prepare('SELECT id, version_number, label, created_at, change_summary FROM project_versions WHERE project_id = ? ORDER BY version_number DESC').all(id);

  res.json({
    ...project,
    tags: JSON.parse(project.tags || '[]'),
    metadata: JSON.parse(project.metadata || '{}'),
    agents: agents.map((a: any) => ({
      ...a,
      responsibilities: JSON.parse(a.responsibilities || '[]'),
      inputs: JSON.parse(a.inputs || '[]'),
      outputs: JSON.parse(a.outputs || '[]'),
      tools: JSON.parse(a.tools || '[]'),
      dependencies: JSON.parse(a.dependencies || '[]'),
      workflow_summary: JSON.parse(a.workflow_summary || '[]'),
      confidenceScore: a.confidence_score,
      workflowSummary: JSON.parse(a.workflow_summary || '[]'),
      filePath: a.file_path,
    })),
    files,
    statistics: statistics ? {
      totalAgents: statistics.total_agents,
      totalSubagents: statistics.total_subagents,
      totalTools: statistics.total_tools,
      totalWorkflows: statistics.total_workflows,
      mostConnected: statistics.most_connected,
      largestWorkflow: statistics.largest_workflow,
      orphanAgents: JSON.parse(statistics.orphan_agents || '[]'),
    } : null,
    architecture: latestArch ? {
      components: JSON.parse(latestArch.components || '[]'),
      connections: JSON.parse(latestArch.connections || '[]'),
      description: latestArch.description,
      health: JSON.parse(latestArch.health || '{}'),
      report: JSON.parse(latestArch.report || '{}'),
      inferredRelationships: JSON.parse(latestArch.inferred_relationships || '[]'),
    } : null,
    workflow: workflow ? {
      nodes: JSON.parse(workflow.nodes || '[]'),
      edges: JSON.parse(workflow.edges || '[]'),
    } : null,
    versions,
  });
});

// Create project
projectsRouter.post('/', (req, res) => {
  const { name, description, tags } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name is required' });

  const id = uuid();
  db.prepare(`
    INSERT INTO projects (id, name, description, tags) VALUES (?, ?, ?, ?)
  `).run(id, name, description || '', JSON.stringify(tags || []));

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as any;
  res.status(201).json({
    ...project,
    tags: JSON.parse(project.tags || '[]'),
    metadata: JSON.parse(project.metadata || '{}'),
  });
});

// Update project
projectsRouter.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, description, tags } = req.body;

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  db.prepare(`
    UPDATE projects SET name = ?, description = ?, tags = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(name, description || '', JSON.stringify(tags || []), id);

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as any;
  res.json({
    ...project,
    tags: JSON.parse(project.tags || '[]'),
    metadata: JSON.parse(project.metadata || '{}'),
  });
});

// Delete project
projectsRouter.delete('/:id', (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  res.json({ success: true });
});

// Save analysis results to project
projectsRouter.post('/:id/save-analysis', (req, res) => {
  const { id } = req.params;
  const { agents, workflow, architecture, statistics, files, architectureHealth, architectureReport, inferredRelationships } = req.body;

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as any;
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  const saveTransaction = db.transaction(() => {
    // Determine next version number
    const lastVersion = db.prepare('SELECT MAX(version_number) as max_v FROM project_versions WHERE project_id = ?').get(id) as any;
    const nextVersion = (lastVersion?.max_v || 0) + 1;

    // Save files
    if (files && files.length > 0) {
      const insertFile = db.prepare(`
        INSERT OR REPLACE INTO project_files (id, project_id, path, name, content, type, frontmatter, version_added)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const file of files) {
        insertFile.run(uuid(), id, file.path, file.name, file.content, file.type, JSON.stringify(file.frontmatter || {}), nextVersion);
      }
    }

    // Save agents
    db.prepare('DELETE FROM project_agents WHERE project_id = ?').run(id);
    if (agents && agents.length > 0) {
      const insertAgent = db.prepare(`
        INSERT INTO project_agents (id, project_id, name, description, purpose, responsibilities, inputs, outputs, tools, dependencies, workflow_summary, example_usage, confidence_score, type, file_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const agent of agents) {
        insertAgent.run(
          uuid(), id, agent.name, agent.description, agent.purpose,
          JSON.stringify(agent.responsibilities || []),
          JSON.stringify(agent.inputs || []),
          JSON.stringify(agent.outputs || []),
          JSON.stringify(agent.tools || []),
          JSON.stringify(agent.dependencies || []),
          JSON.stringify(agent.workflowSummary || []),
          agent.exampleUsage || '', agent.confidenceScore || 0,
          agent.type, agent.filePath || ''
        );
      }
    }

    // Save workflow
    db.prepare('DELETE FROM project_workflows WHERE project_id = ?').run(id);
    if (workflow) {
      db.prepare('INSERT INTO project_workflows (id, project_id, nodes, edges) VALUES (?, ?, ?, ?)').run(
        uuid(), id, JSON.stringify(workflow.nodes || []), JSON.stringify(workflow.edges || [])
      );
    }

    // Save architecture
    if (architecture) {
      db.prepare(`
        INSERT INTO project_architecture (id, project_id, version_number, components, connections, description, health, report, inferred_relationships)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        uuid(), id, nextVersion,
        JSON.stringify(architecture.components || []),
        JSON.stringify(architecture.connections || []),
        architecture.description || '',
        JSON.stringify(architectureHealth || {}),
        JSON.stringify(architectureReport || {}),
        JSON.stringify(inferredRelationships || [])
      );
    }

    // Save statistics
    if (statistics) {
      db.prepare(`
        INSERT OR REPLACE INTO project_statistics (project_id, total_agents, total_subagents, total_tools, total_workflows, most_connected, largest_workflow, orphan_agents)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, statistics.totalAgents || 0, statistics.totalSubagents || 0,
        statistics.totalTools || 0, statistics.totalWorkflows || 0,
        statistics.mostConnected || '', statistics.largestWorkflow || '',
        JSON.stringify(statistics.orphanAgents || [])
      );
    }

    // Create version snapshot
    const snapshot = JSON.stringify({
      agents: agents?.length || 0,
      components: architecture?.components?.length || 0,
      connections: architecture?.connections?.length || 0,
    });
    db.prepare(`
      INSERT INTO project_versions (id, project_id, version_number, label, snapshot, change_summary)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(uuid(), id, nextVersion, `Version ${nextVersion}`, snapshot, `Analysis with ${agents?.length || 0} agents`);

    // Update project timestamp and health
    const healthScore = architectureHealth?.connectivityScore || 0;
    db.prepare("UPDATE projects SET updated_at = datetime('now'), health_score = ? WHERE id = ?").run(healthScore, id);
  });

  saveTransaction();
  res.json({ success: true, message: 'Analysis saved to project' });
});

// Add agents incrementally to project
projectsRouter.post('/:id/add-agents', (req, res) => {
  const { id } = req.params;
  const { files } = req.body;

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as any;
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  // Get existing file paths to detect truly new files
  const existingFiles = db.prepare('SELECT path FROM project_files WHERE project_id = ?').all(id) as any[];
  const existingPaths = new Set(existingFiles.map((f: any) => f.path));

  const newFiles = files.filter((f: any) => !existingPaths.has(f.path));

  if (newFiles.length === 0) {
    return res.json({ newFiles: [], message: 'No new files to add' });
  }

  const lastVersion = db.prepare('SELECT MAX(version_number) as max_v FROM project_versions WHERE project_id = ?').get(id) as any;
  const nextVersion = (lastVersion?.max_v || 0) + 1;

  const insertFile = db.prepare(`
    INSERT INTO project_files (id, project_id, path, name, content, type, frontmatter, version_added)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const file of newFiles) {
    insertFile.run(uuid(), id, file.path, file.name, file.content, file.type, JSON.stringify(file.frontmatter || {}), nextVersion);
  }

  db.prepare("UPDATE projects SET updated_at = datetime('now') WHERE id = ?").run(id);

  res.json({ newFiles, nextVersion, message: `Added ${newFiles.length} new files` });
});

// Get project file content
projectsRouter.get('/:id/files/:fileId', (req, res) => {
  const { id, fileId } = req.params;
  const file = db.prepare('SELECT * FROM project_files WHERE id = ? AND project_id = ?').get(fileId, id) as any;
  if (!file) return res.status(404).json({ error: 'File not found' });
  res.json({ ...file, frontmatter: JSON.parse(file.frontmatter || '{}') });
});
