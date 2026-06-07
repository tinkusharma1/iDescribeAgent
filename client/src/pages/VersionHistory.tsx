import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  GitCompare,
  Sparkles,
  Plus,
  Minus,
  Edit3,
  ArrowRight,
} from 'lucide-react';
import { getProjectVersions, getVersionDiff, getVersionDiffSummary } from '../services/api';
import type { ProjectVersion, VersionDiff, VersionDiffSummary } from '../types';

export default function VersionHistory() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedV1, setSelectedV1] = useState<number | null>(null);
  const [selectedV2, setSelectedV2] = useState<number | null>(null);
  const [diff, setDiff] = useState<VersionDiff | null>(null);
  const [diffSummary, setDiffSummary] = useState<VersionDiffSummary | null>(null);
  const [loadingDiff, setLoadingDiff] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);

  useEffect(() => {
    if (id) {
      getProjectVersions(id)
        .then(setVersions)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [id]);

  async function handleCompare() {
    if (!id || !selectedV1 || !selectedV2) return;
    setLoadingDiff(true);
    setDiff(null);
    setDiffSummary(null);
    try {
      const result = await getVersionDiff(id, selectedV1, selectedV2);
      setDiff(result);
    } catch {}
    setLoadingDiff(false);
  }

  async function handleAISummary() {
    if (!id || !selectedV1 || !selectedV2) return;
    setLoadingSummary(true);
    try {
      const result = await getVersionDiffSummary(id, selectedV1, selectedV2);
      setDiffSummary(result);
    } catch {}
    setLoadingSummary(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(`/projects/${id}`)} className="p-2 hover:bg-slate-100 rounded-lg">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Version History</h1>
          <p className="text-slate-500 mt-0.5">{versions.length} version{versions.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {/* Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Version List */}
        <div className="border border-slate-200 rounded-xl">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Architecture Timeline</h2>
          </div>
          <div className="p-6">
            {versions.length > 0 ? (
              <div className="relative pl-8 space-y-6">
                <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-gradient-to-b from-primary-400 to-slate-200" />
                {versions.map((v) => (
                  <div key={v.id} className="relative">
                    <div className={`absolute left-[-20px] top-1 w-4 h-4 rounded-full border-2 border-white shadow ${
                      selectedV1 === v.version_number || selectedV2 === v.version_number
                        ? 'bg-primary-500' : 'bg-slate-300'
                    }`} />
                    <div className={`p-4 rounded-lg border transition-all cursor-pointer ${
                      selectedV1 === v.version_number || selectedV2 === v.version_number
                        ? 'border-primary-300 bg-primary-50'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                      onClick={() => {
                        if (!selectedV1 || (selectedV1 && selectedV2)) {
                          setSelectedV1(v.version_number);
                          setSelectedV2(null);
                          setDiff(null);
                          setDiffSummary(null);
                        } else {
                          setSelectedV2(v.version_number);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-slate-900">{v.label}</div>
                        <span className="text-xs text-slate-400">v{v.version_number}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {new Date(v.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </div>
                      {v.change_summary && (
                        <div className="text-xs text-slate-600 mt-2">{v.change_summary}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-sm">No versions yet. Upload and analyze agents to create versions.</p>
              </div>
            )}
          </div>
        </div>

        {/* Comparison Panel */}
        <div className="space-y-4">
          {/* Compare controls */}
          {selectedV1 && (
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-sm font-medium">
                  v{selectedV1}
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <div className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                  selectedV2 ? 'bg-primary-50 text-primary-700' : 'bg-slate-100 text-slate-400'
                }`}>
                  {selectedV2 ? `v${selectedV2}` : 'Select version'}
                </div>
              </div>
              {selectedV2 && (
                <div className="flex gap-3">
                  <button
                    onClick={handleCompare}
                    disabled={loadingDiff}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 text-sm font-medium"
                  >
                    <GitCompare className="w-4 h-4" />
                    {loadingDiff ? 'Comparing...' : 'Compare'}
                  </button>
                  {diff && (
                    <button
                      onClick={handleAISummary}
                      disabled={loadingSummary}
                      className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50 text-sm font-medium"
                    >
                      <Sparkles className="w-4 h-4" />
                      {loadingSummary ? 'Generating...' : 'AI Summary'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Diff Results */}
          {diff && (
            <div className="border border-slate-200 rounded-xl">
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-900">Changes: v{diff.version1} → v{diff.version2}</h3>
              </div>
              <div className="p-6 space-y-4">
                {/* Summary */}
                <div className="flex flex-wrap gap-3">
                  <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-medium">
                    +{diff.summary.added} added
                  </span>
                  <span className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-medium">
                    -{diff.summary.removed} removed
                  </span>
                  <span className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded-lg text-xs font-medium">
                    ~{diff.summary.modified} modified
                  </span>
                  <span className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-medium">
                    +{diff.summary.newRelationships} relationships
                  </span>
                </div>

                {/* Added */}
                {diff.addedAgents.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-emerald-700 flex items-center gap-1 mb-2">
                      <Plus className="w-3.5 h-3.5" /> Added Agents
                    </h4>
                    <div className="space-y-1">
                      {diff.addedAgents.map(a => (
                        <div key={a.id} className="flex items-center gap-2 px-3 py-2 bg-emerald-50 rounded-lg text-sm">
                          <span className="font-medium text-emerald-800">{a.name}</span>
                          <span className="text-emerald-600 text-xs">({a.type})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Removed */}
                {diff.removedAgents.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-red-700 flex items-center gap-1 mb-2">
                      <Minus className="w-3.5 h-3.5" /> Removed Agents
                    </h4>
                    <div className="space-y-1">
                      {diff.removedAgents.map(a => (
                        <div key={a.id} className="flex items-center gap-2 px-3 py-2 bg-red-50 rounded-lg text-sm">
                          <span className="font-medium text-red-800">{a.name}</span>
                          <span className="text-red-600 text-xs">({a.type})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Modified */}
                {diff.modifiedAgents.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-amber-700 flex items-center gap-1 mb-2">
                      <Edit3 className="w-3.5 h-3.5" /> Modified Agents
                    </h4>
                    <div className="space-y-1">
                      {diff.modifiedAgents.map(a => (
                        <div key={a.id} className="flex items-center gap-2 px-3 py-2 bg-amber-50 rounded-lg text-sm">
                          <span className="font-medium text-amber-800">{a.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI Summary */}
          {diffSummary && (
            <div className="border border-violet-200 rounded-xl bg-violet-50/50">
              <div className="px-6 py-4 border-b border-violet-100">
                <h3 className="font-semibold text-violet-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> AI Change Summary
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-slate-700 mb-1">Executive Summary</h4>
                  <p className="text-sm text-slate-600">{diffSummary.executiveSummary}</p>
                </div>
                {diffSummary.newCapabilities.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-emerald-700 mb-1">New Capabilities</h4>
                    <ul className="text-sm text-slate-600 space-y-1">
                      {diffSummary.newCapabilities.map((c, i) => <li key={i}>• {c}</li>)}
                    </ul>
                  </div>
                )}
                {diffSummary.risksIntroduced.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-red-700 mb-1">Risks Introduced</h4>
                    <ul className="text-sm text-slate-600 space-y-1">
                      {diffSummary.risksIntroduced.map((r, i) => <li key={i}>• {r}</li>)}
                    </ul>
                  </div>
                )}
                {diffSummary.recommendations.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-blue-700 mb-1">Recommendations</h4>
                    <ul className="text-sm text-slate-600 space-y-1">
                      {diffSummary.recommendations.map((r, i) => <li key={i}>• {r}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
