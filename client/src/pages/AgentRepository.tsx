import { useEffect, useState } from 'react';
import {
  Database,
  Search,
  Plus,
  Trash2,
  Tag,
  Bot,
  Filter,
  Download,
} from 'lucide-react';
import { getRepositoryAgents, deleteFromRepository, addToRepository } from '../services/api';
import type { RepositoryAgent } from '../types';

const FRAMEWORKS = ['generic', 'github', 'claude', 'openai', 'crewai', 'autogen', 'langgraph', 'custom'];
const TYPES = ['agent', 'subagent', 'tool', 'workflow', 'prompt'];

export default function AgentRepository() {
  const [agents, setAgents] = useState<RepositoryAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterFramework, setFilterFramework] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newAgent, setNewAgent] = useState({ name: '', description: '', purpose: '', type: 'agent', framework: 'generic', tags: '', definition: '' });
  const [selected, setSelected] = useState<RepositoryAgent | null>(null);

  useEffect(() => {
    loadAgents();
  }, [search, filterFramework, filterType]);

  async function loadAgents() {
    setLoading(true);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (filterFramework) params.framework = filterFramework;
      if (filterType) params.type = filterType;
      const data = await getRepositoryAgents(params);
      setAgents(data);
    } catch {}
    setLoading(false);
  }

  async function handleAdd() {
    if (!newAgent.name.trim()) return;
    try {
      let definition: any;
      try {
        definition = JSON.parse(newAgent.definition || '{}');
      } catch {
        definition = { content: newAgent.definition };
      }
      await addToRepository({
        name: newAgent.name.trim(),
        description: newAgent.description.trim(),
        purpose: newAgent.purpose.trim(),
        type: newAgent.type,
        framework: newAgent.framework,
        tags: newAgent.tags.split(',').map(t => t.trim()).filter(Boolean),
        definition,
      });
      setShowAdd(false);
      setNewAgent({ name: '', description: '', purpose: '', type: 'agent', framework: 'generic', tags: '', definition: '' });
      loadAgents();
    } catch {}
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this agent from the repository?')) return;
    try {
      await deleteFromRepository(id);
      setAgents(agents.filter(a => a.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch {}
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agent Repository</h1>
          <p className="text-slate-500 mt-1">Reusable agents across all projects</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Agent
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search agents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500 text-sm"
          />
        </div>
        <select
          value={filterFramework}
          onChange={(e) => setFilterFramework(e.target.value)}
          className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm"
        >
          <option value="">All Frameworks</option>
          {FRAMEWORKS.map(f => <option key={f} value={f}>{f}</option>)}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm"
        >
          <option value="">All Types</option>
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Add to Repository</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                <input type="text" value={newAgent.name} onChange={(e) => setNewAgent({...newAgent, name: e.target.value})}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="e.g. Security Agent" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <input type="text" value={newAgent.description} onChange={(e) => setNewAgent({...newAgent, description: e.target.value})}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Purpose</label>
                <input type="text" value={newAgent.purpose} onChange={(e) => setNewAgent({...newAgent, purpose: e.target.value})}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                  <select value={newAgent.type} onChange={(e) => setNewAgent({...newAgent, type: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                    {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Framework</label>
                  <select value={newAgent.framework} onChange={(e) => setNewAgent({...newAgent, framework: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm">
                    {FRAMEWORKS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tags (comma-separated)</label>
                <input type="text" value={newAgent.tags} onChange={(e) => setNewAgent({...newAgent, tags: e.target.value})}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" placeholder="testing, security" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Definition (JSON or text)</label>
                <textarea value={newAgent.definition} onChange={(e) => setNewAgent({...newAgent, definition: e.target.value})}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono resize-none" rows={6}
                  placeholder='{"responsibilities": [...], "tools": [...]}' />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={handleAdd} disabled={!newAgent.name.trim()} className="px-4 py-2 text-sm bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">Add</button>
            </div>
          </div>
        </div>
      )}

      {/* Agent Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full" />
            </div>
          ) : agents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  onClick={() => setSelected(agent)}
                  className={`border rounded-xl p-4 cursor-pointer transition-all ${
                    selected?.id === agent.id
                      ? 'border-primary-300 bg-primary-50/50 ring-1 ring-primary-200'
                      : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold ${
                      agent.type === 'agent' ? 'bg-blue-500' :
                      agent.type === 'subagent' ? 'bg-teal-500' :
                      agent.type === 'tool' ? 'bg-orange-500' :
                      agent.type === 'workflow' ? 'bg-purple-500' : 'bg-slate-500'
                    }`}>
                      {agent.type[0].toUpperCase()}
                    </div>
                    <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded">{agent.framework}</span>
                  </div>
                  <h3 className="font-semibold text-slate-900">{agent.name}</h3>
                  {agent.description && (
                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">{agent.description}</p>
                  )}
                  {agent.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {agent.tags.slice(0, 3).map(t => (
                        <span key={t} className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded">{t}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border border-dashed border-slate-300 rounded-xl">
              <Database className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 mb-2">No agents in repository</p>
              <p className="text-sm text-slate-400">Add agents manually or import from projects</p>
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div>
          {selected ? (
            <div className="border border-slate-200 rounded-xl sticky top-6">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">{selected.name}</h3>
                <button onClick={() => handleDelete(selected.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <div className="text-xs font-medium text-slate-500 uppercase mb-1">Type</div>
                  <div className="text-sm text-slate-900">{selected.type}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500 uppercase mb-1">Framework</div>
                  <div className="text-sm text-slate-900">{selected.framework}</div>
                </div>
                {selected.purpose && (
                  <div>
                    <div className="text-xs font-medium text-slate-500 uppercase mb-1">Purpose</div>
                    <div className="text-sm text-slate-700">{selected.purpose}</div>
                  </div>
                )}
                {selected.description && (
                  <div>
                    <div className="text-xs font-medium text-slate-500 uppercase mb-1">Description</div>
                    <div className="text-sm text-slate-700">{selected.description}</div>
                  </div>
                )}
                {selected.tags.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-slate-500 uppercase mb-1">Tags</div>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.tags.map(t => (
                        <span key={t} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs">{t}</span>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <div className="text-xs font-medium text-slate-500 uppercase mb-1">Added</div>
                  <div className="text-sm text-slate-700">{new Date(selected.created_at).toLocaleDateString()}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-dashed border-slate-200 rounded-xl p-8 text-center text-slate-400">
              <Bot className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm">Select an agent to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
