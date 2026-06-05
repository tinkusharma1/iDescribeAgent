export interface ParsedFile {
  path: string;
  name: string;
  content: string;
  type: 'markdown' | 'yaml' | 'json' | 'text' | 'unknown';
  frontmatter?: Record<string, any>;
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

export interface WorkflowData {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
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

export interface ArchitectureData {
  components: ArchitectureComponent[];
  connections: ArchitectureConnection[];
  description: string;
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

export interface AgentAnalysis {
  agents: AnalyzedAgent[];
  workflow: WorkflowData;
  architecture: ArchitectureData;
  statistics: Statistics;
  architectureHealth?: ArchitectureHealth;
  architectureReport?: ArchitectureReport;
  inferredRelationships?: InferredRelationship[];
}

export type AnalysisStatus = 'idle' | 'uploading' | 'analyzing' | 'complete' | 'error';

// ==================== 3D Architecture Types ====================

export interface Graph3DNode {
  id: string;
  label: string;
  type: 'agent' | 'subagent' | 'tool' | 'workflow' | 'external';
  description: string;
  cluster?: string;
  // Position computed by force layout
  x?: number;
  y?: number;
  z?: number;
  // Visual state
  expanded?: boolean;
  highlighted?: boolean;
  animating?: boolean;
}

export interface Graph3DEdge {
  id: string;
  source: string;
  target: string;
  type: 'parent' | 'dependency' | 'tool-usage' | 'workflow-execution' | 'data-flow';
  label?: string;
  animated?: boolean;
}

export interface Graph3DData {
  nodes: Graph3DNode[];
  edges: Graph3DEdge[];
  clusters: Graph3DCluster[];
}

export interface Graph3DCluster {
  id: string;
  label: string;
  nodeIds: string[];
  color: string;
}

export interface InferredRelationship {
  from: string;
  to: string;
  type: string;
  confidence: number;
  explanation: string;
}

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
