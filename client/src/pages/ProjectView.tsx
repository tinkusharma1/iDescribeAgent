import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  GitBranch,
  Network,
  FileText,
  Upload,
  Download,
  Clock,
  Plus,
  Save,
  Play,
  Tag,
} from 'lucide-react';
import {
  getProject,
  saveAnalysisToProject,
  addAgentsToProject,
  uploadFiles,
  analyzeFiles,
  exportProjectAsAgentpack,
  exportProjectAsJson,
  importAgentFromProject,
} from '../services/api';
import type { ProjectDetails, ParsedFile } from '../types';
import { useAppStore } from '../store/useAppStore';

export default function ProjectView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setAnalysis, setFiles, setCurrentProject, analysis, files } = useAppStore();
  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (id) loadProject();
  }, [id]);

  async function loadProject() {
    try {
      const data = await getProject(id!);
      setProject(data);
      setCurrentProject(data);

      // Load project analysis into app state
      if (data.agents.length > 0 && data.architecture && data.workflow) {
        setAnalysis({
          agents: data.agents,
          workflow: data.workflow,
          architecture: data.architecture,
          statistics: data.statistics || {
            totalAgents: 0, totalSubagents: 0, totalTools: 0,
            totalWorkflows: 0, mostConnected: '', largestWorkflow: '', orphanAgents: [],
          },
          architectureHealth: data.architecture.health,
          architectureReport: data.architecture.report,
          inferredRelationships: data.architecture.inferredRelationships,
        });
      }
    } catch {}
    setLoading(false);
  }

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploading(true);
    setMessage('');
    try {
      const parsed = await uploadFiles(Array.from(fileList));
      setFiles(parsed);

      // Add to project incrementally
      const result = await addAgentsToProject(id!, parsed);
      setMessage(`Added ${result.newFiles.length} new files (v${result.nextVersion})`);
      loadProject();
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    }
    setUploading(false);
    e.target.value = '';
  }, [id]);

  async function handleAnalyze() {
    if (!project || project.files.length === 0) return;
    setAnalyzing(true);
    setMessage('');
    try {
      // Get all file contents for analysis
      const allFiles: ParsedFile[] = project.files.map(f => ({
        path: f.path,
        name: f.name,
        content: '', // content fetched separately if needed
        type: f.type as any,
      }));

      // Use currently uploaded files if available, otherwise use stored data
      const filesToAnalyze = files.length > 0 ? files : allFiles;
      const result = await analyzeFiles(filesToAnalyze);
      setAnalysis(result);
      setMessage('Analysis complete! You can now save or explore results.');
    } catch (err: any) {
      setMessage(`Analysis error: ${err.message}`);
    }
    setAnalyzing(false);
  }

  async function handleSave() {
    if (!analysis || !id) return;
    setSaving(true);
    try {
      await saveAnalysisToProject(id, analysis, files);
      setMessage('Analysis saved to project!');
      loadProject();
    } catch (err: any) {
      setMessage(`Save error: ${err.message}`);
    }
    setSaving(false);
  }

  async function handleExport(format: 'agentpack' | 'json') {
    if (!id) return;
    try {
      if (format === 'agentpack') await exportProjectAsAgentpack(id);
      else await exportProjectAsJson(id);
    } catch {}
  }

  async function handleAddToRepo(agentName: string) {
    if (!id) return;
    try {
      await importAgentFromProject(id, agentName);
      setMessage(`${agentName} added to repository`);
    } catch {}
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!project) {
    return <div className="text-center py-12 text-slate-500">Project not found</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/projects')} className="p-2 hover:bg-slate-100 rounded-lg">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
          {project.description && <p className="text-slate-500 mt-0.5">{project.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => handleExport('json')} className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-sm text-slate-600" title="Export JSON">
            <Download className="w-4 h-4" /> JSON
          </button>
          <button onClick={() => handleExport('agentpack')} className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-sm text-slate-600" title="Export .agentpack">
            <Download className="w-4 h-4" /> .agentpack
          </button>
        </div>
      </div>

      {/* Tags */}
      {project.tags.length > 0 && (
        <div className="flex gap-2">
          {project.tags.map(tag => (
            <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-600 rounded-md text-xs font-medium">
              <Tag className="w-3 h-3" />{tag}
            </span>
          ))}
        </div>
      )}

      {/* Status Message */}
      {message && (
        <div className={`px-4 py-3 rounded-lg text-sm ${message.startsWith('Error') ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {message}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-slate-900">{project.agents.length}</div>
          <div className="text-xs text-slate-500">Agents</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-slate-900">{project.files.length}</div>
          <div className="text-xs text-slate-500">Files</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-slate-900">{project.versions.length}</div>
          <div className="text-xs text-slate-500">Versions</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-slate-900">
            {project.health_score > 0 ? `${Math.round(project.health_score * 100)}%` : '—'}
          </div>
          <div className="text-xs text-slate-500">Health</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-slate-900">{project.latest_version || 0}</div>
          <div className="text-xs text-slate-500">Latest Version</div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <label className={`flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 cursor-pointer text-sm font-medium ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
          <Upload className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Add Agent Files'}
          <input
            type="file"
            multiple
            onChange={handleFileUpload}
            className="hidden"
            {...({ webkitdirectory: 'true', directory: 'true' } as any)}
          />
        </label>

        {(files.length > 0 || project.files.length > 0) && (
          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 text-sm font-medium"
          >
            <Play className="w-4 h-4" />
            {analyzing ? 'Analyzing...' : 'Run Analysis'}
          </button>
        )}

        {analysis && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50 text-sm font-medium"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Analysis'}
          </button>
        )}
      </div>

      {/* Navigation to views */}
      {project.agents.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Link to="/agents" className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl hover:border-primary-200 hover:bg-primary-50/30 transition-all">
            <Bot className="w-6 h-6 text-primary-600" />
            <div>
              <div className="font-medium text-slate-900">Agent Explorer</div>
              <div className="text-xs text-slate-500">Browse all agents</div>
            </div>
          </Link>
          <Link to="/workflow" className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl hover:border-primary-200 hover:bg-primary-50/30 transition-all">
            <GitBranch className="w-6 h-6 text-primary-600" />
            <div>
              <div className="font-medium text-slate-900">Workflow</div>
              <div className="text-xs text-slate-500">View flow diagrams</div>
            </div>
          </Link>
          <Link to="/architecture" className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl hover:border-primary-200 hover:bg-primary-50/30 transition-all">
            <Network className="w-6 h-6 text-primary-600" />
            <div>
              <div className="font-medium text-slate-900">Architecture</div>
              <div className="text-xs text-slate-500">2D & 3D views</div>
            </div>
          </Link>
          <Link to={`/projects/${id}/versions`} className="flex items-center gap-3 p-4 border border-slate-200 rounded-xl hover:border-primary-200 hover:bg-primary-50/30 transition-all">
            <Clock className="w-6 h-6 text-primary-600" />
            <div>
              <div className="font-medium text-slate-900">Version History</div>
              <div className="text-xs text-slate-500">Compare & diff</div>
            </div>
          </Link>
        </div>
      )}

      {/* Agents List */}
      {project.agents.length > 0 && (
        <div className="border border-slate-200 rounded-xl">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Agents ({project.agents.length})</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {project.agents.map((agent) => (
              <div key={agent.name} className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold ${
                    agent.type === 'agent' ? 'bg-blue-500' :
                    agent.type === 'subagent' ? 'bg-teal-500' :
                    agent.type === 'tool' ? 'bg-orange-500' :
                    agent.type === 'workflow' ? 'bg-purple-500' : 'bg-slate-500'
                  }`}>
                    {agent.type[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium text-slate-900">{agent.name}</div>
                    <div className="text-xs text-slate-500">{agent.type} • {agent.description?.slice(0, 60)}</div>
                  </div>
                </div>
                <button
                  onClick={() => handleAddToRepo(agent.name)}
                  className="text-xs text-primary-600 hover:text-primary-700 px-2 py-1 hover:bg-primary-50 rounded"
                  title="Add to repository"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Version Timeline */}
      {project.versions.length > 0 && (
        <div className="border border-slate-200 rounded-xl">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Version History</h2>
            <Link to={`/projects/${id}/versions`} className="text-sm text-primary-600 hover:text-primary-700">
              View all →
            </Link>
          </div>
          <div className="p-6">
            <div className="relative pl-6 space-y-4">
              <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-slate-200" />
              {project.versions.slice(0, 5).map((v) => (
                <div key={v.id} className="relative flex items-start gap-4">
                  <div className="absolute left-[-16px] top-1.5 w-3 h-3 bg-primary-500 rounded-full border-2 border-white" />
                  <div>
                    <div className="font-medium text-sm text-slate-900">{v.label}</div>
                    <div className="text-xs text-slate-500">
                      {new Date(v.created_at).toLocaleDateString()} • {v.change_summary}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
