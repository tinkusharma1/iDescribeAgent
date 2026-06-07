import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../database/index.js';

export const repositoryRouter = Router();

// List all agents in repository
repositoryRouter.get('/', (req, res) => {
  const { search, framework, type } = req.query;
  let query = 'SELECT * FROM agent_repository WHERE 1=1';
  const params: any[] = [];

  if (search) {
    query += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (framework) {
    query += ' AND framework = ?';
    params.push(framework);
  }
  if (type) {
    query += ' AND type = ?';
    params.push(type);
  }

  query += ' ORDER BY updated_at DESC';

  const agents = db.prepare(query).all(...params);
  res.json(agents.map((a: any) => ({
    ...a,
    tags: JSON.parse(a.tags || '[]'),
    definition: JSON.parse(a.definition || '{}'),
    metadata: JSON.parse(a.metadata || '{}'),
  })));
});

// Get single repository agent
repositoryRouter.get('/:id', (req, res) => {
  const agent = db.prepare('SELECT * FROM agent_repository WHERE id = ?').get(req.params.id) as any;
  if (!agent) return res.status(404).json({ error: 'Agent not found in repository' });

  res.json({
    ...agent,
    tags: JSON.parse(agent.tags || '[]'),
    definition: JSON.parse(agent.definition || '{}'),
    metadata: JSON.parse(agent.metadata || '{}'),
  });
});

// Add agent to repository
repositoryRouter.post('/', (req, res) => {
  const { name, description, purpose, type, framework, tags, definition, metadata } = req.body;
  if (!name || !definition) return res.status(400).json({ error: 'Name and definition are required' });

  const id = uuid();
  db.prepare(`
    INSERT INTO agent_repository (id, name, description, purpose, type, framework, tags, definition, metadata)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, name, description || '', purpose || '',
    type || 'agent', framework || 'generic',
    JSON.stringify(tags || []), JSON.stringify(definition),
    JSON.stringify(metadata || {})
  );

  const agent = db.prepare('SELECT * FROM agent_repository WHERE id = ?').get(id) as any;
  res.status(201).json({
    ...agent,
    tags: JSON.parse(agent.tags || '[]'),
    definition: JSON.parse(agent.definition || '{}'),
    metadata: JSON.parse(agent.metadata || '{}'),
  });
});

// Update repository agent
repositoryRouter.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, description, purpose, type, framework, tags, definition, metadata } = req.body;

  const existing = db.prepare('SELECT * FROM agent_repository WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Agent not found' });

  db.prepare(`
    UPDATE agent_repository SET name = ?, description = ?, purpose = ?, type = ?, framework = ?, tags = ?, definition = ?, metadata = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    name, description || '', purpose || '',
    type || 'agent', framework || 'generic',
    JSON.stringify(tags || []), JSON.stringify(definition),
    JSON.stringify(metadata || {}), id
  );

  const agent = db.prepare('SELECT * FROM agent_repository WHERE id = ?').get(id) as any;
  res.json({
    ...agent,
    tags: JSON.parse(agent.tags || '[]'),
    definition: JSON.parse(agent.definition || '{}'),
    metadata: JSON.parse(agent.metadata || '{}'),
  });
});

// Delete from repository
repositoryRouter.delete('/:id', (req, res) => {
  const existing = db.prepare('SELECT * FROM agent_repository WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Agent not found' });

  db.prepare('DELETE FROM agent_repository WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Import agent from project to repository
repositoryRouter.post('/import-from-project', (req, res) => {
  const { projectId, agentName, framework } = req.body;

  const agent = db.prepare('SELECT * FROM project_agents WHERE project_id = ? AND name = ?').get(projectId, agentName) as any;
  if (!agent) return res.status(404).json({ error: 'Agent not found in project' });

  const file = db.prepare('SELECT * FROM project_files WHERE project_id = ? AND path = ?').get(projectId, agent.file_path) as any;

  const id = uuid();
  const definition = {
    name: agent.name,
    description: agent.description,
    purpose: agent.purpose,
    responsibilities: JSON.parse(agent.responsibilities || '[]'),
    inputs: JSON.parse(agent.inputs || '[]'),
    outputs: JSON.parse(agent.outputs || '[]'),
    tools: JSON.parse(agent.tools || '[]'),
    dependencies: JSON.parse(agent.dependencies || '[]'),
    fileContent: file?.content || '',
  };

  db.prepare(`
    INSERT INTO agent_repository (id, name, description, purpose, type, framework, tags, definition, metadata)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, agent.name, agent.description, agent.purpose,
    agent.type, framework || 'generic',
    JSON.stringify([]), JSON.stringify(definition),
    JSON.stringify({ sourceProject: projectId })
  );

  res.status(201).json({ id, name: agent.name, message: 'Agent added to repository' });
});

// Import repository agent into a project
repositoryRouter.post('/import-to-project', (req, res) => {
  const { agentId, projectId } = req.body;

  const repoAgent = db.prepare('SELECT * FROM agent_repository WHERE id = ?').get(agentId) as any;
  if (!repoAgent) return res.status(404).json({ error: 'Agent not found in repository' });

  const definition = JSON.parse(repoAgent.definition || '{}');

  // Add as a file to the project
  if (definition.fileContent) {
    const fileId = uuid();
    db.prepare(`
      INSERT INTO project_files (id, project_id, path, name, content, type, frontmatter)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      fileId, projectId, `repository/${repoAgent.name}.md`,
      repoAgent.name, definition.fileContent, 'markdown', '{}'
    );
  }

  // Add as agent
  db.prepare(`
    INSERT INTO project_agents (id, project_id, name, description, purpose, responsibilities, inputs, outputs, tools, dependencies, workflow_summary, example_usage, confidence_score, type, file_path)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uuid(), projectId, repoAgent.name, repoAgent.description, repoAgent.purpose,
    JSON.stringify(definition.responsibilities || []),
    JSON.stringify(definition.inputs || []),
    JSON.stringify(definition.outputs || []),
    JSON.stringify(definition.tools || []),
    JSON.stringify(definition.dependencies || []),
    '[]', '', 0.8, repoAgent.type, `repository/${repoAgent.name}.md`
  );

  db.prepare("UPDATE projects SET updated_at = datetime('now') WHERE id = ?").run(projectId);
  res.json({ success: true, message: `${repoAgent.name} imported to project` });
});
