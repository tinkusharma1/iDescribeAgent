import { X, Star, FileText, Wrench, GitBranch, ArrowRight } from 'lucide-react';
import type { Graph3DNode, AnalyzedAgent } from '../../types';

interface NodeDetailsPanelProps {
  node: Graph3DNode;
  agent?: AnalyzedAgent;
  usedBy: string[];
  onClose: () => void;
}

export default function NodeDetailsPanel({ node, agent, usedBy, onClose }: NodeDetailsPanelProps) {
  return (
    <div className="absolute top-0 right-0 w-96 h-full bg-white border-l border-slate-200 shadow-xl overflow-y-auto z-50 animate-slide-in">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-slate-200 p-4 flex items-center justify-between z-10">
        <div>
          <h3 className="font-bold text-slate-900 text-lg">{node.label}</h3>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getTypeBadgeColor(node.type)}`}>
            {node.type}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-4 h-4 text-slate-500" />
        </button>
      </div>

      <div className="p-4 space-y-5">
        {/* Description */}
        <Section title="Description" icon={FileText}>
          <p className="text-sm text-slate-600">{node.description || agent?.description || 'No description available.'}</p>
        </Section>

        {/* Confidence Score */}
        {agent && (
          <Section title="Confidence Score" icon={Star}>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(score => (
                <Star
                  key={score}
                  className={`w-4 h-4 ${
                    score <= agent.confidenceScore
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-slate-200'
                  }`}
                />
              ))}
              <span className="ml-2 text-sm font-medium text-slate-700">{agent.confidenceScore}/5</span>
            </div>
          </Section>
        )}

        {/* Responsibilities */}
        {agent && agent.responsibilities.length > 0 && (
          <Section title="Responsibilities" icon={GitBranch}>
            <ul className="space-y-1.5">
              {agent.responsibilities.map((r, i) => (
                <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-1.5 flex-shrink-0" />
                  {r}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {/* Inputs */}
        {agent && agent.inputs.length > 0 && (
          <Section title="Inputs" icon={ArrowRight}>
            <div className="space-y-1">
              {agent.inputs.map((input, i) => (
                <div key={i} className="text-sm text-slate-600 flex items-center gap-2">
                  <span className="text-green-500 text-xs">→</span>
                  {input}
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Outputs */}
        {agent && agent.outputs.length > 0 && (
          <Section title="Outputs" icon={ArrowRight}>
            <div className="space-y-1">
              {agent.outputs.map((output, i) => (
                <div key={i} className="text-sm text-slate-600 flex items-center gap-2">
                  <span className="text-blue-500 text-xs">←</span>
                  {output}
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Tools */}
        {agent && agent.tools.length > 0 && (
          <Section title="Tools Used" icon={Wrench}>
            <div className="flex flex-wrap gap-1.5">
              {agent.tools.map(tool => (
                <span key={tool} className="px-2 py-0.5 bg-green-50 text-green-700 border border-green-200 rounded text-xs font-medium">
                  {tool}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Dependencies */}
        {agent && agent.dependencies.length > 0 && (
          <Section title="Dependencies" icon={GitBranch}>
            <div className="flex flex-wrap gap-1.5">
              {agent.dependencies.map(dep => (
                <span key={dep} className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded text-xs font-medium">
                  {dep}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Used By */}
        {usedBy.length > 0 && (
          <Section title="Used By" icon={GitBranch}>
            <div className="flex flex-wrap gap-1.5">
              {usedBy.map(name => (
                <span key={name} className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-xs font-medium">
                  {name}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Source File */}
        {agent?.filePath && (
          <Section title="Source File" icon={FileText}>
            <code className="text-xs text-slate-600 bg-slate-50 px-2 py-1 rounded block">
              {agent.filePath}
            </code>
          </Section>
        )}

        {/* AI Summary */}
        {agent?.purpose && (
          <Section title="AI Generated Summary" icon={Star}>
            <p className="text-sm text-slate-600 italic">{agent.purpose}</p>
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5 mb-2">
        <Icon className="w-3.5 h-3.5" />
        {title}
      </h4>
      {children}
    </div>
  );
}

function getTypeBadgeColor(type: string): string {
  switch (type) {
    case 'agent': return 'bg-blue-100 text-blue-700';
    case 'subagent': return 'bg-purple-100 text-purple-700';
    case 'tool': return 'bg-green-100 text-green-700';
    case 'workflow': return 'bg-orange-100 text-orange-700';
    case 'external': return 'bg-red-100 text-red-700';
    default: return 'bg-slate-100 text-slate-700';
  }
}
