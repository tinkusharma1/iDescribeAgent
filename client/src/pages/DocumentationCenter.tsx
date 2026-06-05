import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { FileText, Download, FileIcon, Loader2 } from 'lucide-react';
import { exportToMarkdown, exportToDocx, exportToPdf } from '../services/documentExport';

export default function DocumentationCenter() {
  const { analysis } = useAppStore();
  const [exporting, setExporting] = useState<string | null>(null);

  if (!analysis) {
    return (
      <div className="text-center py-20">
        <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-slate-700">No Documentation Available</h2>
        <p className="text-sm text-slate-500 mt-1">Upload agent files to generate documentation.</p>
      </div>
    );
  }

  const handleExport = async (format: 'markdown' | 'docx' | 'pdf') => {
    setExporting(format);
    try {
      switch (format) {
        case 'markdown':
          exportToMarkdown(analysis);
          break;
        case 'docx':
          await exportToDocx(analysis);
          break;
        case 'pdf':
          await exportToPdf(analysis);
          break;
      }
    } catch (error) {
      console.error('Export failed:', error);
    }
    setExporting(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Documentation Center</h1>
          <p className="text-sm text-slate-500 mt-1">Auto-generated agent documentation</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleExport('markdown')}
            disabled={exporting !== null}
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 transition-colors"
          >
            {exporting === 'markdown' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Markdown
          </button>
          <button
            onClick={() => handleExport('docx')}
            disabled={exporting !== null}
            className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 transition-colors"
          >
            {exporting === 'docx' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileIcon className="w-4 h-4" />}
            DOCX
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={exporting !== null}
            className="flex items-center gap-2 px-3 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700 transition-colors"
          >
            {exporting === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            PDF
          </button>
        </div>
      </div>

      {/* Documentation Preview */}
      <div className="space-y-6">
        {analysis.agents.map((agent) => (
          <div key={agent.filePath} className="border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-xl font-bold text-slate-900">{agent.name}</h2>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                agent.type === 'agent' ? 'bg-blue-100 text-blue-700' :
                agent.type === 'subagent' ? 'bg-purple-100 text-purple-700' :
                'bg-slate-100 text-slate-700'
              }`}>
                {agent.type}
              </span>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">Overview</h4>
              <p className="text-sm text-slate-600">{agent.description}</p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">Purpose</h4>
              <p className="text-sm text-slate-600">{agent.purpose}</p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">Responsibilities</h4>
              <ul className="list-disc list-inside text-sm text-slate-600 space-y-0.5">
                {agent.responsibilities.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-800 mb-1">Inputs</h4>
                <ul className="list-disc list-inside text-sm text-slate-600 space-y-0.5">
                  {agent.inputs.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-800 mb-1">Outputs</h4>
                <ul className="list-disc list-inside text-sm text-slate-600 space-y-0.5">
                  {agent.outputs.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {agent.workflowSummary.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-slate-800 mb-1">Workflow</h4>
                <ol className="list-decimal list-inside text-sm text-slate-600 space-y-0.5">
                  {agent.workflowSummary.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {agent.exampleUsage && (
              <div>
                <h4 className="text-sm font-semibold text-slate-800 mb-1">Example Execution</h4>
                <pre className="bg-slate-50 rounded p-3 text-xs text-slate-700 overflow-x-auto">
                  {agent.exampleUsage}
                </pre>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
