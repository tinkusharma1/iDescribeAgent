import { FileText, Shield, AlertTriangle, Lightbulb, Activity } from 'lucide-react';
import type { ArchitectureHealth, ArchitectureReport as ReportType, InferredRelationship } from '../../types';

interface ArchitectureReportProps {
  health?: ArchitectureHealth;
  report?: ReportType;
  inferredRelationships?: InferredRelationship[];
}

export default function ArchitectureReport({
  health,
  report,
  inferredRelationships,
}: ArchitectureReportProps) {
  return (
    <div className="space-y-6">
      {/* Health Metrics */}
      {health && (
        <div className="border border-slate-200 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-primary-600" />
            Architecture Health
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <MetricCard
              label="Connectivity"
              value={health.connectivityScore}
              max={100}
              color={health.connectivityScore > 70 ? 'green' : health.connectivityScore > 40 ? 'yellow' : 'red'}
            />
            <MetricCard
              label="Complexity"
              value={health.complexityScore}
              max={100}
              color={health.complexityScore < 50 ? 'green' : health.complexityScore < 75 ? 'yellow' : 'red'}
            />
            <MetricCard
              label="Dependency Depth"
              value={health.dependencyDepth}
              max={10}
              color={health.dependencyDepth < 4 ? 'green' : health.dependencyDepth < 7 ? 'yellow' : 'red'}
            />
          </div>

          {health.criticalNodes.length > 0 && (
            <div className="mt-4">
              <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Critical Nodes</h4>
              <div className="flex flex-wrap gap-1.5">
                {health.criticalNodes.map(node => (
                  <span key={node} className="px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded text-xs">
                    {node}
                  </span>
                ))}
              </div>
            </div>
          )}

          {health.bottlenecks.length > 0 && (
            <div className="mt-3">
              <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Bottlenecks</h4>
              <div className="flex flex-wrap gap-1.5">
                {health.bottlenecks.map(node => (
                  <span key={node} className="px-2 py-0.5 bg-orange-50 text-orange-700 border border-orange-200 rounded text-xs">
                    {node}
                  </span>
                ))}
              </div>
            </div>
          )}

          {health.orphanAgents.length > 0 && (
            <div className="mt-3">
              <h4 className="text-xs font-semibold text-slate-500 uppercase mb-2">Orphan Agents</h4>
              <div className="flex flex-wrap gap-1.5">
                {health.orphanAgents.map(node => (
                  <span key={node} className="px-2 py-0.5 bg-slate-100 text-slate-600 border border-slate-200 rounded text-xs">
                    {node}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Architecture Report */}
      {report && (
        <>
          {/* Executive Summary */}
          <div className="border border-slate-200 rounded-xl p-5">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-primary-600" />
              Executive Summary
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">{report.executiveSummary}</p>
          </div>

          {/* Strengths */}
          <div className="border border-green-200 bg-green-50/30 rounded-xl p-5">
            <h3 className="font-semibold text-green-800 flex items-center gap-2 mb-3">
              <Shield className="w-4 h-4 text-green-600" />
              Strengths
            </h3>
            <ul className="space-y-2">
              {report.strengths.map((item, i) => (
                <li key={i} className="text-sm text-green-800 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Risks */}
          <div className="border border-red-200 bg-red-50/30 rounded-xl p-5">
            <h3 className="font-semibold text-red-800 flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              Risks
            </h3>
            <ul className="space-y-2">
              {report.risks.map((item, i) => (
                <li key={i} className="text-sm text-red-800 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Recommendations */}
          <div className="border border-blue-200 bg-blue-50/30 rounded-xl p-5">
            <h3 className="font-semibold text-blue-800 flex items-center gap-2 mb-3">
              <Lightbulb className="w-4 h-4 text-blue-600" />
              Recommendations
            </h3>
            <ul className="space-y-2">
              {report.recommendations.map((item, i) => (
                <li key={i} className="text-sm text-blue-800 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* Inferred Relationships */}
      {inferredRelationships && inferredRelationships.length > 0 && (
        <div className="border border-slate-200 rounded-xl p-5">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-primary-600" />
            AI-Inferred Relationships
          </h3>
          <div className="space-y-3">
            {inferredRelationships.map((rel, i) => (
              <div key={i} className="bg-slate-50 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-slate-800">{rel.from}</span>
                  <span className="text-xs text-slate-400">→</span>
                  <span className="text-sm font-medium text-slate-800">{rel.to}</span>
                  <span className="text-xs px-1.5 py-0.5 bg-primary-100 text-primary-700 rounded ml-auto">
                    {Math.round(rel.confidence * 100)}% confident
                  </span>
                </div>
                <p className="text-xs text-slate-600 italic">{rel.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: 'green' | 'yellow' | 'red';
}) {
  const percentage = Math.min((value / max) * 100, 100);
  const colors = {
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500',
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3">
      <div className="text-xs text-slate-500 mb-1">{label}</div>
      <div className="text-lg font-bold text-slate-900">{value}{max === 100 ? '%' : ''}</div>
      <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2">
        <div
          className={`h-full rounded-full ${colors[color]} transition-all`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
