import { useAppStore } from '../store/useAppStore';
import FileUpload from '../components/FileUpload';
import { Bot, Wrench, GitBranch, AlertTriangle, TrendingUp, Zap } from 'lucide-react';

export default function Dashboard() {
  const { analysis, status } = useAppStore();

  if (!analysis || status !== 'complete') {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-slate-900 mb-3">
            AI-Powered Agent Analyzer
          </h1>
          <p className="text-slate-600 max-w-xl mx-auto">
            Upload your agent configuration files to automatically generate
            comprehensive analysis, workflow diagrams, and documentation.
          </p>
        </div>
        <FileUpload />

        {status === 'error' && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 text-center">
            <AlertTriangle className="w-4 h-4 inline mr-2" />
            {useAppStore.getState().statusMessage}
          </div>
        )}
      </div>
    );
  }

  const { statistics, agents } = analysis;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">Overview of your agent ecosystem</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Bot}
          label="Total Agents"
          value={statistics.totalAgents}
          color="blue"
        />
        <StatCard
          icon={Bot}
          label="Sub-Agents"
          value={statistics.totalSubagents}
          color="purple"
        />
        <StatCard
          icon={Wrench}
          label="Tools"
          value={statistics.totalTools}
          color="green"
        />
        <StatCard
          icon={GitBranch}
          label="Workflows"
          value={statistics.totalWorkflows}
          color="orange"
        />
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-primary-600" />
            Insights
          </h3>
          <div className="space-y-3">
            <InsightRow label="Most Connected" value={statistics.mostConnected} />
            <InsightRow label="Largest Workflow" value={statistics.largestWorkflow} />
            <InsightRow
              label="Orphan Agents"
              value={statistics.orphanAgents.length > 0 ? statistics.orphanAgents.join(', ') : 'None'}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-primary-600" />
            Agent Confidence
          </h3>
          <div className="space-y-2">
            {agents.slice(0, 5).map((agent) => (
              <div key={agent.filePath} className="flex items-center justify-between">
                <span className="text-sm text-slate-700 truncate">{agent.name}</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <div
                      key={score}
                      className={`w-2 h-2 rounded-full ${
                        score <= agent.confidenceScore ? 'bg-primary-500' : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Agent List Preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="font-semibold text-slate-900 mb-4">Detected Agents</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {agents.map((agent) => (
            <div
              key={agent.filePath}
              className="border border-slate-200 rounded-lg p-4 hover:border-primary-300 transition-colors"
            >
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                    agent.type === 'agent'
                      ? 'bg-blue-100 text-blue-700'
                      : agent.type === 'subagent'
                      ? 'bg-purple-100 text-purple-700'
                      : agent.type === 'tool'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {agent.type}
                </span>
              </div>
              <h4 className="font-medium text-slate-900 text-sm">{agent.name}</h4>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{agent.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: any;
  label: string;
  value: number;
  color: string;
}) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    purple: 'bg-purple-50 text-purple-600 border-purple-200',
    green: 'bg-green-50 text-green-600 border-green-200',
    orange: 'bg-orange-50 text-orange-600 border-orange-200',
  };

  return (
    <div className={`rounded-xl border p-5 ${colors[color]}`}>
      <Icon className="w-5 h-5 mb-2" />
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm opacity-80">{label}</div>
    </div>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-medium text-slate-800">{value}</span>
    </div>
  );
}
