import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { ArrowLeft, Bot, Wrench, GitBranch, FileText, Star } from 'lucide-react';

export default function AgentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { analysis } = useAppStore();

  if (!analysis || !id) {
    return null;
  }

  const agent = analysis.agents[parseInt(id)];
  if (!agent) {
    navigate('/agents');
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/agents')}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-slate-500" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{agent.name}</h1>
            <span
              className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                agent.type === 'agent'
                  ? 'bg-blue-100 text-blue-700'
                  : agent.type === 'subagent'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {agent.type}
            </span>
          </div>
          <p className="text-sm text-slate-500">{agent.filePath}</p>
        </div>
      </div>

      {/* Confidence Score */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
        <div>
          <span className="text-sm font-medium text-slate-700">Confidence Score</span>
          <p className="text-xs text-slate-500">How accurately the system understands this agent</p>
        </div>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((score) => (
            <Star
              key={score}
              className={`w-5 h-5 ${
                score <= agent.confidenceScore
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-slate-200'
              }`}
            />
          ))}
          <span className="ml-2 text-sm font-semibold text-slate-700">
            {agent.confidenceScore}/5
          </span>
        </div>
      </div>

      {/* Description */}
      <Section title="What is this Agent?" icon={Bot}>
        <p className="text-slate-700">{agent.description}</p>
      </Section>

      {/* Purpose */}
      <Section title="Purpose" icon={FileText}>
        <p className="text-slate-700">{agent.purpose}</p>
      </Section>

      {/* Responsibilities */}
      <Section title="Responsibilities" icon={GitBranch}>
        <ul className="space-y-2">
          {agent.responsibilities.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-slate-700">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 flex-shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </Section>

      {/* Inputs & Outputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900 mb-3 text-sm uppercase tracking-wide">
            Inputs
          </h3>
          <ul className="space-y-1.5">
            {agent.inputs.map((item, i) => (
              <li key={i} className="text-sm text-slate-700 flex items-center gap-2">
                <span className="text-green-500">→</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="border border-slate-200 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900 mb-3 text-sm uppercase tracking-wide">
            Outputs
          </h3>
          <ul className="space-y-1.5">
            {agent.outputs.map((item, i) => (
              <li key={i} className="text-sm text-slate-700 flex items-center gap-2">
                <span className="text-blue-500">←</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Tools */}
      {agent.tools.length > 0 && (
        <Section title="Tools Used" icon={Wrench}>
          <div className="flex flex-wrap gap-2">
            {agent.tools.map((tool) => (
              <span
                key={tool}
                className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm font-medium"
              >
                {tool}
              </span>
            ))}
          </div>
        </Section>
      )}

      {/* Dependencies */}
      {agent.dependencies.length > 0 && (
        <Section title="Dependencies" icon={GitBranch}>
          <div className="flex flex-wrap gap-2">
            {agent.dependencies.map((dep) => (
              <span
                key={dep}
                className="px-3 py-1.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-sm font-medium"
              >
                {dep}
              </span>
            ))}
          </div>
        </Section>
      )}

      {/* Workflow Summary */}
      {agent.workflowSummary.length > 0 && (
        <Section title="Workflow Summary" icon={GitBranch}>
          <ol className="space-y-2">
            {agent.workflowSummary.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-slate-700">
                <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center flex-shrink-0 font-medium">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Section>
      )}

      {/* Example Usage */}
      {agent.exampleUsage && (
        <Section title="Example Usage" icon={FileText}>
          <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-700 font-mono">
            {agent.exampleUsage}
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <div className="border border-slate-200 rounded-xl p-5">
      <h3 className="font-semibold text-slate-900 flex items-center gap-2 mb-3">
        <Icon className="w-4 h-4 text-primary-600" />
        {title}
      </h3>
      {children}
    </div>
  );
}
