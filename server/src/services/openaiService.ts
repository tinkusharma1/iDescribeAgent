import OpenAI from 'openai';
import { ParsedFile } from './fileParser.js';
import { DetectedAgent } from './agentDetector.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o';

export interface AgentAnalysis {
  agents: AnalyzedAgent[];
  workflow: WorkflowData;
  architecture: ArchitectureData;
  statistics: Statistics;
}

export interface AnalyzedAgent {
  name: string;
  description: string;
  purpose: string;
  responsibilities: string[];
  inputs: string[];
  outputs: string[];
  tools: string[];
  dependencies: string[];
  workflowSummary: string[];
  exampleUsage: string;
  confidenceScore: number;
  type: 'agent' | 'subagent' | 'workflow' | 'tool' | 'prompt';
  filePath: string;
}

export interface WorkflowData {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface WorkflowNode {
  id: string;
  label: string;
  type: string;
}

export interface WorkflowEdge {
  source: string;
  target: string;
  label?: string;
}

export interface ArchitectureData {
  components: ArchitectureComponent[];
  connections: ArchitectureConnection[];
  description: string;
}

export interface ArchitectureComponent {
  id: string;
  name: string;
  type: 'agent' | 'subagent' | 'tool' | 'external' | 'workflow';
  description: string;
}

export interface ArchitectureConnection {
  from: string;
  to: string;
  type: string;
}

export interface Statistics {
  totalAgents: number;
  totalSubagents: number;
  totalTools: number;
  totalWorkflows: number;
  mostConnected: string;
  largestWorkflow: string;
  orphanAgents: string[];
}

// Cache for analysis results
const analysisCache = new Map<string, AgentAnalysis>();

export async function analyzeAgents(
  files: ParsedFile[],
  detectedAgents: DetectedAgent[],
  onProgress?: (progress: any) => void
): Promise<AgentAnalysis> {
  // Create cache key from file content hash
  const cacheKey = files.map(f => f.path + f.content.length).join('|');
  if (analysisCache.has(cacheKey)) {
    return analysisCache.get(cacheKey)!;
  }

  const analyzedAgents: AnalyzedAgent[] = [];

  // Analyze each detected agent
  for (let i = 0; i < detectedAgents.length; i++) {
    const agent = detectedAgents[i];
    onProgress?.({ 
      step: 'analyzing', 
      current: i + 1, 
      total: detectedAgents.length, 
      agent: agent.name 
    });

    const analyzed = await analyzeIndividualAgent(agent, files);
    analyzedAgents.push(analyzed);
  }

  // Generate workflow
  onProgress?.({ step: 'workflow', message: 'Generating workflow visualization...' });
  const workflow = await generateWorkflow(analyzedAgents, files);

  // Generate architecture
  onProgress?.({ step: 'architecture', message: 'Generating architecture diagram...' });
  const architecture = await generateArchitecture(analyzedAgents, files);

  // Calculate statistics
  const statistics = calculateStatistics(analyzedAgents, workflow);

  const result: AgentAnalysis = {
    agents: analyzedAgents,
    workflow,
    architecture,
    statistics
  };

  analysisCache.set(cacheKey, result);
  return result;
}

async function analyzeIndividualAgent(
  agent: DetectedAgent,
  allFiles: ParsedFile[]
): Promise<AnalyzedAgent> {
  const relatedContent = agent.relatedFiles
    .map(fp => allFiles.find(f => f.path === fp)?.content || '')
    .join('\n\n');

  const prompt = `Analyze this agent configuration file and provide a structured analysis.

Agent file: ${agent.filePath}
Content:
${agent.content}

${relatedContent ? `Related files content:\n${relatedContent.slice(0, 3000)}` : ''}

Respond in this exact JSON format:
{
  "name": "Human-readable agent name",
  "description": "A concise business-friendly explanation of what this agent does (2-3 sentences)",
  "purpose": "Why this agent exists (1-2 sentences)",
  "responsibilities": ["responsibility 1", "responsibility 2", "responsibility 3"],
  "inputs": ["expected input 1", "expected input 2"],
  "outputs": ["expected output 1", "expected output 2"],
  "tools": ["tool1", "tool2"],
  "dependencies": ["dependent agent or service 1"],
  "workflowSummary": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "exampleUsage": "Example: User says '...' and the agent responds with '...'",
  "confidenceScore": 4
}

Rules:
- confidenceScore is 1-5 (5 = very confident in analysis accuracy)
- Keep descriptions clear for non-technical stakeholders
- List all tools/functions mentioned in the file
- Identify any referenced agents as dependencies`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 2000,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');

    return {
      name: result.name || agent.name,
      description: result.description || '',
      purpose: result.purpose || '',
      responsibilities: result.responsibilities || [],
      inputs: result.inputs || [],
      outputs: result.outputs || [],
      tools: result.tools || [],
      dependencies: result.dependencies || [],
      workflowSummary: result.workflowSummary || [],
      exampleUsage: result.exampleUsage || '',
      confidenceScore: result.confidenceScore || 3,
      type: agent.type,
      filePath: agent.filePath,
    };
  } catch (error: any) {
    console.error(`Failed to analyze agent ${agent.name}:`, error.message);
    return {
      name: agent.name,
      description: 'Analysis failed - please check your OpenAI API key',
      purpose: '',
      responsibilities: [],
      inputs: [],
      outputs: [],
      tools: [],
      dependencies: [],
      workflowSummary: [],
      exampleUsage: '',
      confidenceScore: 1,
      type: agent.type,
      filePath: agent.filePath,
    };
  }
}

async function generateWorkflow(
  agents: AnalyzedAgent[],
  files: ParsedFile[]
): Promise<WorkflowData> {
  const agentSummary = agents.map(a => ({
    name: a.name,
    type: a.type,
    dependencies: a.dependencies,
    tools: a.tools,
  }));

  const prompt = `Given these agents, generate a workflow graph showing how they interact.

Agents:
${JSON.stringify(agentSummary, null, 2)}

Respond in this exact JSON format:
{
  "nodes": [
    {"id": "unique-id", "label": "Node Label", "type": "agent|subagent|tool|input|output"}
  ],
  "edges": [
    {"source": "node-id-1", "target": "node-id-2", "label": "optional relationship label"}
  ]
}

Rules:
- Include a "user" input node and "output" node
- Show the flow from user input through agents to final output
- Include tool nodes where relevant
- Use meaningful edge labels`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 2000,
    });

    return JSON.parse(response.choices[0].message.content || '{"nodes":[],"edges":[]}');
  } catch (error) {
    // Fallback: generate basic workflow from agent dependencies
    return generateFallbackWorkflow(agents);
  }
}

async function generateArchitecture(
  agents: AnalyzedAgent[],
  files: ParsedFile[]
): Promise<ArchitectureData> {
  const agentSummary = agents.map(a => ({
    name: a.name,
    type: a.type,
    tools: a.tools,
    dependencies: a.dependencies,
  }));

  const prompt = `Given these agents, generate an architecture description.

Agents:
${JSON.stringify(agentSummary, null, 2)}

Respond in this exact JSON format:
{
  "components": [
    {"id": "unique-id", "name": "Component Name", "type": "agent|subagent|tool|external|workflow", "description": "Brief description"}
  ],
  "connections": [
    {"from": "component-id-1", "to": "component-id-2", "type": "uses|triggers|depends-on|outputs-to"}
  ],
  "description": "A paragraph describing the overall architecture"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 2000,
    });

    return JSON.parse(response.choices[0].message.content || '{"components":[],"connections":[],"description":""}');
  } catch (error) {
    return {
      components: agents.map((a, i) => ({
        id: `comp-${i}`,
        name: a.name,
        type: a.type as any,
        description: a.description,
      })),
      connections: [],
      description: 'Architecture analysis unavailable',
    };
  }
}

function generateFallbackWorkflow(agents: AnalyzedAgent[]): WorkflowData {
  const nodes: WorkflowNode[] = [
    { id: 'user', label: 'User', type: 'input' },
    ...agents.map((a, i) => ({ id: `agent-${i}`, label: a.name, type: a.type })),
    { id: 'output', label: 'Output', type: 'output' },
  ];

  const edges: WorkflowEdge[] = [];
  
  if (agents.length > 0) {
    edges.push({ source: 'user', target: 'agent-0', label: 'request' });
    for (let i = 0; i < agents.length - 1; i++) {
      edges.push({ source: `agent-${i}`, target: `agent-${i + 1}` });
    }
    edges.push({ source: `agent-${agents.length - 1}`, target: 'output', label: 'result' });
  }

  return { nodes, edges };
}

function calculateStatistics(agents: AnalyzedAgent[], workflow: WorkflowData): Statistics {
  const agentList = agents.filter(a => a.type === 'agent');
  const subagentList = agents.filter(a => a.type === 'subagent');
  const toolsList = [...new Set(agents.flatMap(a => a.tools))];
  const workflowList = agents.filter(a => a.type === 'workflow');

  // Most connected - agent with most dependencies + tools
  const connectionCounts = agents.map(a => ({
    name: a.name,
    count: a.dependencies.length + a.tools.length
  }));
  const mostConnected = connectionCounts.sort((a, b) => b.count - a.count)[0]?.name || 'N/A';

  // Orphan agents - no dependencies and not depended upon
  const allDeps = new Set(agents.flatMap(a => a.dependencies.map(d => d.toLowerCase())));
  const orphans = agents
    .filter(a => a.dependencies.length === 0 && !allDeps.has(a.name.toLowerCase()))
    .map(a => a.name);

  return {
    totalAgents: agentList.length + subagentList.length,
    totalSubagents: subagentList.length,
    totalTools: toolsList.length,
    totalWorkflows: workflowList.length,
    mostConnected,
    largestWorkflow: `${workflow.nodes.length} nodes`,
    orphanAgents: orphans,
  };
}

// ==================== 3D Architecture Extensions ====================

export interface ArchitectureHealth {
  connectivityScore: number;
  complexityScore: number;
  dependencyDepth: number;
  orphanAgents: string[];
  criticalNodes: string[];
  bottlenecks: string[];
}

export interface ArchitectureReport {
  executiveSummary: string;
  strengths: string[];
  risks: string[];
  recommendations: string[];
}

export interface InferredRelationship {
  from: string;
  to: string;
  type: string;
  confidence: number;
  explanation: string;
}

export async function generateArchitectureHealth(
  agents: AnalyzedAgent[],
  architecture: ArchitectureData
): Promise<ArchitectureHealth> {
  const prompt = `Analyze this agent architecture and provide health metrics.

Agents: ${JSON.stringify(agents.map(a => ({ name: a.name, type: a.type, deps: a.dependencies, tools: a.tools })), null, 2)}

Architecture connections: ${JSON.stringify(architecture.connections, null, 2)}

Respond in this exact JSON format:
{
  "connectivityScore": 75,
  "complexityScore": 45,
  "dependencyDepth": 3,
  "orphanAgents": ["agent names with no connections"],
  "criticalNodes": ["agent names whose failure breaks the system"],
  "bottlenecks": ["agent names that too many others depend on"]
}

Rules:
- connectivityScore: 0-100, how well-connected the system is (higher = more connected)
- complexityScore: 0-100, graph complexity (lower = simpler, better)
- dependencyDepth: max levels of dependency chains
- criticalNodes: agents that if removed would disconnect the graph
- bottlenecks: agents with high in-degree (many dependents)`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 1000,
    });

    return JSON.parse(response.choices[0].message.content || '{}');
  } catch (error) {
    // Fallback with computed metrics
    const allDeps = new Set(agents.flatMap(a => a.dependencies.map(d => d.toLowerCase())));
    const orphans = agents
      .filter(a => a.dependencies.length === 0 && !allDeps.has(a.name.toLowerCase()))
      .map(a => a.name);

    return {
      connectivityScore: Math.round((architecture.connections.length / Math.max(agents.length, 1)) * 50),
      complexityScore: Math.min(architecture.connections.length * 10, 100),
      dependencyDepth: Math.min(agents.reduce((max, a) => Math.max(max, a.dependencies.length), 0), 10),
      orphanAgents: orphans,
      criticalNodes: [],
      bottlenecks: [],
    };
  }
}

export async function generateArchitectureReport(
  agents: AnalyzedAgent[],
  architecture: ArchitectureData
): Promise<ArchitectureReport> {
  const prompt = `Generate an executive architecture report for this agent system.

System description: ${architecture.description}

Agents: ${JSON.stringify(agents.map(a => ({ name: a.name, type: a.type, purpose: a.purpose, deps: a.dependencies, tools: a.tools })), null, 2)}

Connections: ${JSON.stringify(architecture.connections, null, 2)}

Respond in this exact JSON format:
{
  "executiveSummary": "A 3-4 sentence summary of what this agent system does, its architecture style, and key workflows. Write for non-technical stakeholders.",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "risks": ["risk 1", "risk 2", "risk 3"],
  "recommendations": ["recommendation 1", "recommendation 2", "recommendation 3"]
}

Rules:
- executiveSummary should be clear for a VP/Director level reader
- strengths: things the architecture does well (separation of concerns, modularity, etc.)
- risks: potential problems (circular deps, single points of failure, overloaded agents)
- recommendations: actionable improvements (refactoring, new abstractions, consolidation)`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.4,
      max_tokens: 1500,
    });

    return JSON.parse(response.choices[0].message.content || '{}');
  } catch (error) {
    return {
      executiveSummary: 'Architecture report generation failed. Please check your OpenAI API key.',
      strengths: [],
      risks: [],
      recommendations: [],
    };
  }
}

export async function inferRelationships(
  agents: AnalyzedAgent[],
  architecture: ArchitectureData
): Promise<InferredRelationship[]> {
  const prompt = `Analyze these agents and infer hidden relationships that are NOT explicitly defined in the connections.

Agents: ${JSON.stringify(agents.map(a => ({ name: a.name, type: a.type, inputs: a.inputs, outputs: a.outputs, deps: a.dependencies, tools: a.tools })), null, 2)}

Existing explicit connections: ${JSON.stringify(architecture.connections, null, 2)}

Look for:
- Hidden dependencies (Agent A's inputs match Agent B's outputs)
- Workflow chains (likely execution order)
- Shared tools suggesting collaboration
- Circular dependencies
- Critical path agents

Respond in this exact JSON format:
{
  "relationships": [
    {
      "from": "component-id or agent name that is the source",
      "to": "component-id or agent name that is the target",
      "type": "dependency|workflow-chain|shared-resource|circular|critical-path",
      "confidence": 0.85,
      "explanation": "One sentence explaining why this relationship likely exists"
    }
  ]
}

Rules:
- Only include relationships NOT already in the explicit connections
- confidence is 0-1 (1 = very confident)
- Provide clear explanations for non-technical stakeholders
- Maximum 10 inferred relationships`;

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.4,
      max_tokens: 2000,
    });

    const result = JSON.parse(response.choices[0].message.content || '{"relationships":[]}');
    return result.relationships || [];
  } catch (error) {
    return [];
  }
}

export async function generateVersionDiffSummary(
  components1: any[],
  connections1: any[],
  components2: any[],
  connections2: any[]
) {
  const prompt = `You are an expert agent architecture analyst. Compare these two architecture versions and provide an executive summary of changes.

VERSION 1 (Before):
Components: ${JSON.stringify(components1)}
Connections: ${JSON.stringify(connections1)}

VERSION 2 (After):
Components: ${JSON.stringify(components2)}
Connections: ${JSON.stringify(connections2)}

Respond in JSON format:
{
  "executiveSummary": "2-3 sentence overview of what changed",
  "newCapabilities": ["list of new capabilities introduced"],
  "risksIntroduced": ["list of risks from the changes"],
  "workflowChanges": ["list of workflow-level changes"],
  "dependencyChanges": ["list of dependency changes"],
  "recommendations": ["list of actionable recommendations"]
}`;

  const response = await openai.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.4,
    max_tokens: 2000,
  });

  return JSON.parse(response.choices[0].message.content || '{}');
}
