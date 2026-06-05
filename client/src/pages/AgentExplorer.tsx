import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { Bot, ArrowRight, Filter } from 'lucide-react';
import { useState } from 'react';

export default function AgentExplorer() {
  const { analysis, searchQuery } = useAppStore();
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState<string>('all');

  if (!analysis) {
    return (
      <div className="text-center py-20">
        <Bot className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-slate-700">No Agents Loaded</h2>
        <p className="text-sm text-slate-500 mt-1">
          Upload agent files from the Dashboard to get started.
        </p>
      </div>
    );
  }

  const filteredAgents = analysis.agents.filter((agent) => {
    const matchesSearch =
      !searchQuery ||
      agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      agent.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      agent.tools.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = typeFilter === 'all' || agent.type === typeFilter;

    return matchesSearch && matchesType;
  });

  const types = ['all', ...new Set(analysis.agents.map((a) => a.type))];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agent Explorer</h1>
          <p className="text-sm text-slate-500 mt-1">
            {filteredAgents.length} agents found
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            {types.map((type) => (
              <option key={type} value={type}>
                {type === 'all' ? 'All Types' : type.charAt(0).toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filteredAgents.map((agent, index) => (
          <div
            key={agent.filePath}
            onClick={() => navigate(`/agents/${index}`)}
            className="border border-slate-200 rounded-xl p-5 hover:border-primary-300 hover:shadow-sm transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                      agent.type === 'agent'
                        ? 'bg-blue-100 text-blue-700'
                        : agent.type === 'subagent'
                        ? 'bg-purple-100 text-purple-700'
                        : agent.type === 'tool'
                        ? 'bg-green-100 text-green-700'
                        : agent.type === 'workflow'
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {agent.type}
                  </span>
                  <span className="text-xs text-slate-400">{agent.filePath}</span>
                </div>

                <h3 className="font-semibold text-slate-900 text-lg">{agent.name}</h3>
                <p className="text-sm text-slate-600 mt-1">{agent.description}</p>

                {agent.tools.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {agent.tools.slice(0, 5).map((tool) => (
                      <span
                        key={tool}
                        className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded"
                      >
                        {tool}
                      </span>
                    ))}
                    {agent.tools.length > 5 && (
                      <span className="text-xs text-slate-400">
                        +{agent.tools.length - 5} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <div
                      key={score}
                      className={`w-2 h-2 rounded-full ${
                        score <= agent.confidenceScore ? 'bg-primary-500' : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-primary-500 transition-colors" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
