import { useState, useMemo } from 'react';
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
import { Network, Box, Grid3x3, FileBarChart } from 'lucide-react';
import Architecture3D from '../components/3d/Architecture3D';
import ArchitectureReport from '../components/3d/ArchitectureReport';

type ViewMode = '3d' | '2d' | 'report';

const typeColors: Record<string, string> = {
  agent: '#2563eb',
  subagent: '#7c3aed',
  tool: '#059669',
  external: '#dc2626',
  workflow: '#ea580c',
};

export default function ArchitectureViewer() {
  const { analysis } = useAppStore();
  const [viewMode, setViewMode] = useState<ViewMode>('3d');

  if (!analysis) {
    return (
      <div className="text-center py-20">
        <Network className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h2 className="text-lg font-semibold text-slate-700">No Architecture Data</h2>
        <p className="text-sm text-slate-500 mt-1">Upload agent files to generate architecture visualization.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* Header with mode toggle */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Architecture Viewer</h1>
          <p className="text-sm text-slate-500 mt-1">
            {viewMode === '3d'
              ? 'Interactive 3D architecture visualization'
              : viewMode === '2d'
              ? 'System architecture (2D view)'
              : 'Architecture health & AI report'}
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex items-center bg-slate-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('3d')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === '3d'
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <Box className="w-4 h-4" />
            3D
          </button>
          <button
            onClick={() => setViewMode('2d')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === '2d'
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <Grid3x3 className="w-4 h-4" />
            2D
          </button>
          <button
            onClick={() => setViewMode('report')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'report'
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <FileBarChart className="w-4 h-4" />
            Report
          </button>
        </div>
      </div>

      {/* Architecture description */}
      {analysis.architecture.description && viewMode !== '3d' && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex-shrink-0">
          <p className="text-sm text-slate-700">{analysis.architecture.description}</p>
        </div>
      )}

      {/* View content */}
      <div className="flex-1 min-h-0">
        {viewMode === '3d' && (
          <div className="border border-slate-200 rounded-xl overflow-hidden h-full" style={{ minHeight: 'calc(100vh - 220px)' }}>
            <Architecture3D analysis={analysis} />
          </div>
        )}

        {viewMode === '2d' && (
          <Architecture2DView analysis={analysis} />
        )}

        {viewMode === 'report' && (
          <div className="overflow-y-auto h-full">
            <ArchitectureReport
              health={analysis.architectureHealth}
              report={analysis.architectureReport}
              inferredRelationships={analysis.inferredRelationships}
            />
          </div>
        )}
      </div>

      {/* Legend (for 2D mode) */}
      {viewMode === '2d' && (
        <div className="flex items-center gap-4 flex-wrap flex-shrink-0">
          {Object.entries(typeColors).map(([type, color]) => (
            <div key={type} className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded" style={{ backgroundColor: color }} />
              <span className="text-xs text-slate-600 capitalize">{type}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 2D React Flow view (existing functionality)
function Architecture2DView({ analysis }: { analysis: NonNullable<ReturnType<typeof useAppStore.getState>['analysis']> }) {
  const { initialNodes, initialEdges } = useMemo(() => {
    const { components, connections } = analysis.architecture;

    // Calculate dynamic spacing based on number of nodes
    const nodeCount = components.length;
    const minRadius = 400;
    const radiusIncrement = Math.max(50, nodeCount * 15);
    const radius = minRadius + radiusIncrement;
    
    // Use spiral layout for better distribution
    const spiralSpacing = 80;
    const centerX = 0;
    const centerY = 0;

    const initialNodes: Node[] = components.map((comp, index) => {
      const layer = Math.floor(index / 8);
      const posInLayer = index % 8;
      const layerRadius = radius + (layer * spiralSpacing);
      const angle = (2 * Math.PI * posInLayer) / Math.min(8, nodeCount - layer * 8);
      const x = centerX + layerRadius * Math.cos(angle);
      const y = centerY + layerRadius * Math.sin(angle);

      return {
        id: comp.id,
        data: {
          label: (
            <div className="px-4 py-3">
              <div className="text-[9px] uppercase tracking-wider opacity-80 mb-1 font-semibold">
                {comp.type}
              </div>
              <div className="font-bold text-base mb-1.5">{comp.name}</div>
              <div className="text-xs opacity-90 leading-relaxed max-w-[180px]">
                {comp.description}
              </div>
            </div>
          ),
        },
        position: { x, y },
        style: {
          background: typeColors[comp.type] || '#64748b',
          color: '#ffffff',
          borderRadius: '12px',
          border: '2px solid rgba(255,255,255,0.2)',
          boxShadow: '0 8px 16px -4px rgb(0 0 0 / 0.2)',
          minWidth: '200px',
          padding: '12px',
        },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
      };
    });

    const initialEdges: Edge[] = connections.map((conn, index) => ({
      id: `arch-edge-${index}`,
      source: conn.from,
      target: conn.to,
      label: conn.type,
      type: 'smoothstep',
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed },
      style: { stroke: '#94a3b8', strokeWidth: 2 },
      labelStyle: { 
        fontSize: 11, 
        fill: '#475569',
        fontWeight: 600,
        background: '#ffffff',
        padding: '4px 8px',
        borderRadius: '4px',
      },
    }));

    return { initialNodes, initialEdges };
  }, [analysis]);

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden h-full" style={{ minHeight: 'calc(100vh - 300px)' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        fitViewOptions={{
          padding: 0.3,
          minZoom: 0.1,
          maxZoom: 1.5,
        }}
        minZoom={0.05}
        maxZoom={2}
        defaultViewport={{ x: 0, y: 0, zoom: 0.5 }}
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
  );
}
