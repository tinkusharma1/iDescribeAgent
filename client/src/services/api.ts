import type { ParsedFile, AgentAnalysis, Project, ProjectDetails, ProjectVersion, VersionDiff, VersionDiffSummary, RepositoryAgent, WorkspaceStats } from '../types';

const API_BASE = '/api';

const SUPPORTED_EXTENSIONS = ['.md', '.yaml', '.yml', '.json', '.txt'];

function isSupportedFile(name: string): boolean {
  const ext = name.toLowerCase().split('.').pop();
  return SUPPORTED_EXTENSIONS.includes(`.${ext}`);
}

export async function uploadFiles(files: File[]): Promise<ParsedFile[]> {
  // Read files in browser and send as JSON content (avoids multer field name issues)
  const parsedFiles: ParsedFile[] = [];

  for (const file of files) {
    const filePath = (file as any).webkitRelativePath || file.name;
    if (!isSupportedFile(file.name)) continue;

    try {
      const content = await file.text();
      parsedFiles.push({
        path: filePath,
        name: file.name,
        content,
        type: getFileType(file.name),
      });
    } catch {
      // Skip unreadable files
    }
  }

  if (parsedFiles.length === 0) {
    throw new Error('No supported files found (.md, .yaml, .yml, .json, .txt)');
  }

  // Send as JSON content to avoid multer issues
  const response = await fetch(`${API_BASE}/upload/content`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files: parsedFiles }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Upload failed');
  }

  const data = await response.json();
  return data.files;
}

function getFileType(name: string): ParsedFile['type'] {
  const ext = name.toLowerCase().split('.').pop();
  switch (ext) {
    case 'md': return 'markdown';
    case 'yaml':
    case 'yml': return 'yaml';
    case 'json': return 'json';
    case 'txt': return 'text';
    default: return 'unknown';
  }
}

export async function uploadZip(file: File): Promise<ParsedFile[]> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/upload/zip`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'ZIP upload failed');
  }

  const data = await response.json();
  return data.files;
}

export async function uploadContent(files: ParsedFile[]): Promise<ParsedFile[]> {
  const response = await fetch(`${API_BASE}/upload/content`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Content upload failed');
  }

  const data = await response.json();
  return data.files;
}

export async function analyzeFiles(files: ParsedFile[]): Promise<AgentAnalysis> {
  const response = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Analysis failed');
  }

  return response.json();
}

export async function analyzeFilesStream(
  files: ParsedFile[],
  onProgress: (data: any) => void
): Promise<AgentAnalysis> {
  const response = await fetch(`${API_BASE}/analyze/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Stream analysis failed');
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let result: AgentAnalysis | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const text = decoder.decode(value);
    const lines = text.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const parsed = JSON.parse(line.slice(6));
          onProgress(parsed);

          if (parsed.type === 'complete') {
            result = parsed.data;
          }
        } catch {}
      }
    }
  }

  if (!result) throw new Error('No analysis result received');
  return result;
}

// ==================== Project Management ====================

export async function getProjects(): Promise<Project[]> {
  const response = await fetch(`${API_BASE}/projects`);
  if (!response.ok) throw new Error('Failed to fetch projects');
  return response.json();
}

export async function getProject(id: string): Promise<ProjectDetails> {
  const response = await fetch(`${API_BASE}/projects/${id}`);
  if (!response.ok) throw new Error('Failed to fetch project');
  return response.json();
}

export async function createProject(data: { name: string; description?: string; tags?: string[] }): Promise<Project> {
  const response = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create project');
  return response.json();
}

export async function updateProject(id: string, data: { name: string; description?: string; tags?: string[] }): Promise<Project> {
  const response = await fetch(`${API_BASE}/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update project');
  return response.json();
}

export async function deleteProject(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/projects/${id}`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Failed to delete project');
}

export async function saveAnalysisToProject(projectId: string, analysis: AgentAnalysis, files: ParsedFile[]): Promise<void> {
  const response = await fetch(`${API_BASE}/projects/${projectId}/save-analysis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      agents: analysis.agents,
      workflow: analysis.workflow,
      architecture: analysis.architecture,
      statistics: analysis.statistics,
      architectureHealth: analysis.architectureHealth,
      architectureReport: analysis.architectureReport,
      inferredRelationships: analysis.inferredRelationships,
      files,
    }),
  });
  if (!response.ok) throw new Error('Failed to save analysis');
}

export async function addAgentsToProject(projectId: string, files: ParsedFile[]): Promise<{ newFiles: ParsedFile[]; nextVersion: number }> {
  const response = await fetch(`${API_BASE}/projects/${projectId}/add-agents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files }),
  });
  if (!response.ok) throw new Error('Failed to add agents');
  return response.json();
}

// ==================== Versions ====================

export async function getProjectVersions(projectId: string): Promise<ProjectVersion[]> {
  const response = await fetch(`${API_BASE}/versions/${projectId}`);
  if (!response.ok) throw new Error('Failed to fetch versions');
  return response.json();
}

export async function getVersionArchitecture(projectId: string, versionNumber: number) {
  const response = await fetch(`${API_BASE}/versions/${projectId}/architecture/${versionNumber}`);
  if (!response.ok) throw new Error('Failed to fetch version architecture');
  return response.json();
}

export async function getVersionDiff(projectId: string, v1: number, v2: number): Promise<VersionDiff> {
  const response = await fetch(`${API_BASE}/versions/${projectId}/diff/${v1}/${v2}`);
  if (!response.ok) throw new Error('Failed to fetch version diff');
  return response.json();
}

export async function getVersionDiffSummary(projectId: string, v1: number, v2: number): Promise<VersionDiffSummary> {
  const response = await fetch(`${API_BASE}/versions/${projectId}/ai-summary/${v1}/${v2}`, { method: 'POST' });
  if (!response.ok) throw new Error('Failed to generate diff summary');
  return response.json();
}

// ==================== Repository ====================

export async function getRepositoryAgents(params?: { search?: string; framework?: string; type?: string }): Promise<RepositoryAgent[]> {
  const query = new URLSearchParams(params as any).toString();
  const response = await fetch(`${API_BASE}/repository${query ? `?${query}` : ''}`);
  if (!response.ok) throw new Error('Failed to fetch repository');
  return response.json();
}

export async function addToRepository(data: { name: string; description: string; purpose?: string; type?: string; framework?: string; tags?: string[]; definition: any }): Promise<RepositoryAgent> {
  const response = await fetch(`${API_BASE}/repository`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to add to repository');
  return response.json();
}

export async function deleteFromRepository(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/repository/${id}`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Failed to delete from repository');
}

export async function importAgentFromProject(projectId: string, agentName: string, framework?: string): Promise<void> {
  const response = await fetch(`${API_BASE}/repository/import-from-project`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, agentName, framework }),
  });
  if (!response.ok) throw new Error('Failed to import agent to repository');
}

export async function importRepositoryAgentToProject(agentId: string, projectId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/repository/import-to-project`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentId, projectId }),
  });
  if (!response.ok) throw new Error('Failed to import from repository');
}

// ==================== Workspace ====================

export async function getWorkspaceStats(): Promise<WorkspaceStats> {
  const response = await fetch(`${API_BASE}/workspace/stats`);
  if (!response.ok) throw new Error('Failed to fetch workspace stats');
  return response.json();
}

// ==================== Export/Import ====================

export async function exportProjectAsAgentpack(projectId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/export/${projectId}/agentpack`);
  if (!response.ok) throw new Error('Export failed');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `project.agentpack`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportProjectAsJson(projectId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/export/${projectId}/json`);
  if (!response.ok) throw new Error('Export failed');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `project.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importProject(data: any): Promise<{ projectId: string }> {
  const response = await fetch(`${API_BASE}/export/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Import failed');
  return response.json();
}

// ==================== Graph Layout ====================

export async function getGraphLayout(projectId: string, viewType: string) {
  const response = await fetch(`${API_BASE}/graph-layout/${projectId}/${viewType}`);
  if (!response.ok) return null;
  return response.json();
}

export async function saveGraphLayout(projectId: string, viewType: string, data: { nodePositions: any; viewport: any; customLabels?: any; customGroups?: any }) {
  const response = await fetch(`${API_BASE}/graph-layout/${projectId}/${viewType}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to save layout');
}
