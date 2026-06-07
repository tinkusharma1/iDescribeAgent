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

// ==================== Project & Workspace Types ====================

export interface Project {
  id: string;
  name: string;
  description: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  health_score: number;
  metadata: Record<string, any>;
  agent_count?: number;
  subagent_count?: number;
  file_count?: number;
  latest_version?: number;
}

export interface ProjectDetails extends Project {
  agents: AnalyzedAgent[];
  files: ProjectFile[];
  statistics: Statistics | null;
  architecture: (ArchitectureData & { health?: ArchitectureHealth; report?: ArchitectureReport; inferredRelationships?: InferredRelationship[] }) | null;
  workflow: WorkflowData | null;
  versions: ProjectVersion[];
}

export interface ProjectFile {
  id: string;
  path: string;
  name: string;
  type: string;
  added_at: string;
  version_added: number;
}

export interface ProjectVersion {
  id: string;
  version_number: number;
  label: string;
  created_at: string;
  change_summary: string;
  snapshot?: Record<string, any>;
  total_files?: number;
}

export interface VersionDiff {
  version1: number;
  version2: number;
  addedAgents: ArchitectureComponent[];
  removedAgents: ArchitectureComponent[];
  modifiedAgents: ArchitectureComponent[];
  addedRelationships: ArchitectureConnection[];
  removedRelationships: ArchitectureConnection[];
  summary: {
    added: number;
    removed: number;
    modified: number;
    newRelationships: number;
    lostRelationships: number;
  };
}

export interface VersionDiffSummary {
  executiveSummary: string;
  newCapabilities: string[];
  risksIntroduced: string[];
  workflowChanges: string[];
  dependencyChanges: string[];
  recommendations: string[];
}

export interface RepositoryAgent {
  id: string;
  name: string;
  description: string;
  purpose: string;
  type: string;
  framework: string;
  tags: string[];
  definition: Record<string, any>;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceStats {
  totalProjects: number;
  totalAgents: number;
  totalSubagents: number;
  totalWorkflows: number;
  totalVersions: number;
  totalCacheEntries: number;
  totalRepoAgents: number;
  recentProjects: { id: string; name: string; updated_at: string; health_score: number; agent_count: number }[];
}
