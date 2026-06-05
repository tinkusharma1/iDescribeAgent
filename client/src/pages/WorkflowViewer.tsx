import { useCallback, useMemo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  MiniMap,
  Background,
  useNodesState,
  useEdgesState,
  MarkerType,
  Position,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useAppStore } from '../store/useAppStore';
import { GitBranch } from 'lucide-react';

const nodeColors: Record<string, string> = {
  agent: '#2563eb',
  subagent: '#7c3aed',
  tool: '#059669',
  input: '#0891b2',
  output: '#dc2626',
  workflow: '#ea580c',
};

export default function WorkflowViewer() {
  const { analysis } = useAppStore();

  const { initialNodes, initialEdges } = useMemo(() => {
    if (!analysis?.workflow) {
      return { initialNodes: [], initialEdges: [] };
    }

    const { nodes: wfNodes, edges: wfEdges } = analysis.workflow;

    // Auto-layout: position nodes in a vertical flow
    const initialNodes: Node[] = wfNodes.map((node, index) => ({
      id: node.id,
      data: {
        label: (
          <div className="px-3 py-2 text-center">
            <div className="text-[10px] uppercase tracking-wider opacity-70 mb-0.5">
              {node.type}
            </div>
            <div className="font-medium text-sm">{node.label}</div>
          </div>
        ),
      },
      position: {
        x: 250 + (index % 3) * 200 - (wfNodes.length > 5 ? 100 : 0),
        y: Math.floor(index / (wfNodes.length > 8 ? 3 : 1)) * 120 + index * 80,
      },
      style: {
        background: nodeColors[node.type] || '#64748b',
        color: '#ffffff',
        borderRadius: '10px',
        border: 'none',
        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
        minWidth: '150px',
      },
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
    }));

    const initialEdges: Edge[] = wfEdges.map((edge, index) => ({
      id: `edge-${index}`,
      source: edge.source,
      target: edge.target,
      label: edge.label,
      type: 'smoothstep',
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed },
      style: { stroke: '#94a3b8', strokeWidth: 2 },
      labelStyle: { fontSize: 11, fill: '#64748b' },
    }));

    return { initialNodes, initialEdges };
  }, [analysis]);

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  if (!analysis) {
    return (
      <div className="text-center py-20">
        <GitBranch className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-slate-700">No Workflow Data</h2>
        <p className="text-sm text-slate-500 mt-1">Upload agent files to generate workflow visualization.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 h-full">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Workflow Viewer</h1>
        <p className="text-sm text-slate-500 mt-1">Interactive workflow diagram of your agent system</p>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden" style={{ height: 'calc(100vh - 200px)' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          attributionPosition="bottom-left"
        >
          <Controls />
          <MiniMap
            nodeColor={(node) => node.style?.background as string || '#64748b'}
            style={{ borderRadius: 8 }}
          />
          <Background color="#e2e8f0" gap={20} />
        </ReactFlow>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap">
        {Object.entries(nodeColors).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: color }} />
            <span className="text-xs text-slate-600 capitalize">{type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
