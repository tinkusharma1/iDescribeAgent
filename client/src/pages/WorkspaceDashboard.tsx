import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderOpen,
  Bot,
  GitBranch,
  Network,
  Database,
  Clock,
  TrendingUp,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { getWorkspaceStats } from '../services/api';
import type { WorkspaceStats } from '../types';

export default function WorkspaceDashboard() {
  const [stats, setStats] = useState<WorkspaceStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getWorkspaceStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Workspace</h1>
          <p className="text-slate-500 mt-1">Agent Knowledge Management Platform</p>
        </div>
        <Link
          to="/projects/new"
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          New Project
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        {[
          { label: 'Projects', value: stats?.totalProjects || 0, icon: FolderOpen, color: 'bg-blue-50 text-blue-600' },
          { label: 'Agents', value: stats?.totalAgents || 0, icon: Bot, color: 'bg-emerald-50 text-emerald-600' },
          { label: 'Subagents', value: stats?.totalSubagents || 0, icon: Bot, color: 'bg-teal-50 text-teal-600' },
          { label: 'Workflows', value: stats?.totalWorkflows || 0, icon: GitBranch, color: 'bg-violet-50 text-violet-600' },
          { label: 'Versions', value: stats?.totalVersions || 0, icon: Clock, color: 'bg-amber-50 text-amber-600' },
          { label: 'AI Analyses', value: stats?.totalCacheEntries || 0, icon: TrendingUp, color: 'bg-rose-50 text-rose-600' },
          { label: 'Repository', value: stats?.totalRepoAgents || 0, icon: Database, color: 'bg-indigo-50 text-indigo-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className={`inline-flex p-2 rounded-lg ${color} mb-3`}>
              <Icon className="w-4 h-4" />
            </div>
            <div className="text-2xl font-bold text-slate-900">{value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Recent Projects */}
      <div className="bg-white border border-slate-200 rounded-xl">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent Projects</h2>
          <Link to="/projects" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {stats?.recentProjects && stats.recentProjects.length > 0 ? (
            stats.recentProjects.map((p) => (
              <Link
                key={p.id}
                to={`/projects/${p.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                    <Network className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <div className="font-medium text-slate-900">{p.name}</div>
                    <div className="text-xs text-slate-500">
                      {p.agent_count} agents • Updated {new Date(p.updated_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {p.health_score > 0 && (
                    <div className={`text-xs font-medium px-2 py-1 rounded-full ${
                      p.health_score >= 0.7 ? 'bg-emerald-50 text-emerald-700' :
                      p.health_score >= 0.4 ? 'bg-amber-50 text-amber-700' :
                      'bg-red-50 text-red-700'
                    }`}>
                      {Math.round(p.health_score * 100)}% Health
                    </div>
                  )}
                  <ArrowRight className="w-4 h-4 text-slate-400" />
                </div>
              </Link>
            ))
          ) : (
            <div className="px-6 py-12 text-center">
              <FolderOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 mb-4">No projects yet</p>
              <Link
                to="/projects/new"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                Create your first project
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/projects/new" className="border border-slate-200 rounded-xl p-5 hover:border-primary-300 hover:bg-primary-50/30 transition-all group">
          <FolderOpen className="w-8 h-8 text-primary-600 mb-3" />
          <h3 className="font-semibold text-slate-900 group-hover:text-primary-700">Create Project</h3>
          <p className="text-sm text-slate-500 mt-1">Start a new agent analysis project</p>
        </Link>
        <Link to="/repository" className="border border-slate-200 rounded-xl p-5 hover:border-primary-300 hover:bg-primary-50/30 transition-all group">
          <Database className="w-8 h-8 text-primary-600 mb-3" />
          <h3 className="font-semibold text-slate-900 group-hover:text-primary-700">Agent Repository</h3>
          <p className="text-sm text-slate-500 mt-1">Browse and reuse agents across projects</p>
        </Link>
        <Link to="/" className="border border-slate-200 rounded-xl p-5 hover:border-primary-300 hover:bg-primary-50/30 transition-all group">
          <TrendingUp className="w-8 h-8 text-primary-600 mb-3" />
          <h3 className="font-semibold text-slate-900 group-hover:text-primary-700">Quick Analysis</h3>
          <p className="text-sm text-slate-500 mt-1">Upload and analyze agents instantly</p>
        </Link>
      </div>
    </div>
  );
}
