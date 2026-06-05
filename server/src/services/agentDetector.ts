import { ParsedFile } from './fileParser.js';

export interface DetectedAgent {
  name: string;
  filePath: string;
  content: string;
  type: 'agent' | 'subagent' | 'workflow' | 'tool' | 'prompt';
  relatedFiles: string[];
}

const AGENT_INDICATORS = [
  'agent', 'assistant', 'bot', 'copilot', 'helper',
  'reviewer', 'planner', 'tester', 'generator', 'analyzer'
];

const WORKFLOW_INDICATORS = [
  'workflow', 'pipeline', 'flow', 'process', 'steps'
];

const TOOL_INDICATORS = [
  'tool', 'function', 'action', 'command', 'capability'
];

export function detectAgents(files: ParsedFile[]): DetectedAgent[] {
  const agents: DetectedAgent[] = [];
  const agentPaths = new Set<string>();

  for (const file of files) {
    const lowerPath = file.path.toLowerCase();
    const lowerContent = file.content.toLowerCase();
    const lowerName = file.name.toLowerCase();

    // Check if file is in agents directory
    const isInAgentDir = lowerPath.includes('agent') || 
                          lowerPath.includes('.github/') ||
                          lowerPath.includes('prompts/');

    // Detect agent type
    let type: DetectedAgent['type'] = 'prompt';

    if (isAgentFile(lowerName, lowerContent, file.frontmatter)) {
      type = 'agent';
    } else if (isWorkflowFile(lowerName, lowerContent, file.frontmatter)) {
      type = 'workflow';
    } else if (isToolFile(lowerName, lowerContent, file.frontmatter)) {
      type = 'tool';
    }

    // Extract agent name
    const agentName = extractAgentName(file);

    if (isInAgentDir || type === 'agent' || type === 'workflow') {
      agents.push({
        name: agentName,
        filePath: file.path,
        content: file.content,
        type,
        relatedFiles: findRelatedFiles(file, files)
      });
      agentPaths.add(file.path);
    }
  }

  // Mark subagents (agents referenced by other agents)
  for (const agent of agents) {
    if (agent.type === 'agent') {
      const isReferenced = agents.some(
        other => other.filePath !== agent.filePath && 
                 other.content.toLowerCase().includes(agent.name.toLowerCase())
      );
      if (isReferenced) {
        agent.type = 'subagent';
      }
    }
  }

  return agents;
}

function isAgentFile(name: string, content: string, frontmatter?: Record<string, any>): boolean {
  if (frontmatter?.type === 'agent' || frontmatter?.role) return true;
  return AGENT_INDICATORS.some(i => name.includes(i)) ||
         content.includes('## role') ||
         content.includes('## instructions') ||
         content.includes('you are');
}

function isWorkflowFile(name: string, content: string, frontmatter?: Record<string, any>): boolean {
  if (frontmatter?.type === 'workflow') return true;
  return WORKFLOW_INDICATORS.some(i => name.includes(i)) ||
         content.includes('steps:') ||
         content.includes('## workflow');
}

function isToolFile(name: string, content: string, frontmatter?: Record<string, any>): boolean {
  if (frontmatter?.type === 'tool') return true;
  return TOOL_INDICATORS.some(i => name.includes(i) && !name.includes('agent'));
}

function extractAgentName(file: ParsedFile): string {
  // Try frontmatter
  if (file.frontmatter?.name) return file.frontmatter.name;
  if (file.frontmatter?.title) return file.frontmatter.title;

  // Try first heading
  const headingMatch = file.content.match(/^#\s+(.+)$/m);
  if (headingMatch) return headingMatch[1].trim();

  // Fallback to filename
  const name = file.name.replace(/\.(md|yaml|yml|json|txt)$/i, '');
  return name.split(/[-_]/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function findRelatedFiles(file: ParsedFile, allFiles: ParsedFile[]): string[] {
  const related: string[] = [];
  const baseName = file.name.replace(/\.(md|yaml|yml|json|txt)$/i, '').toLowerCase();

  for (const other of allFiles) {
    if (other.path === file.path) continue;
    if (other.content.toLowerCase().includes(baseName) || 
        file.content.toLowerCase().includes(other.name.replace(/\.(md|yaml|yml|json|txt)$/i, '').toLowerCase())) {
      related.push(other.path);
    }
  }

  return related;
}
