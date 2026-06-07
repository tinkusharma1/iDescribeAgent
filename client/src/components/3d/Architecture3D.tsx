import { useState, useMemo, useCallback, useRef } from 'react';
import {
  Search,
  Maximize2,
  Minimize2,
  Play,
  Square,
  RotateCcw,
  Layers,
} from 'lucide-react';
import Graph3DCanvas from './Graph3DCanvas';
import NodeDetailsPanel from './NodeDetailsPanel';
import { computeForceLayout, buildGraph3DData, computeAnimationPath } from '../../services/graphEngine';
import type { Graph3DNode, Graph3DData, AgentAnalysis, InferredRelationship } from '../../types';

interface Architecture3DProps {
  analysis: AgentAnalysis;
}

export default function Architecture3D({ analysis }: Architecture3DProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatingPath, setAnimatingPath] = useState<string[]>([]);
  const [showClusters, setShowClusters] = useState(true);

  // Build and compute layout
  const graphData: Graph3DData = useMemo(() => {
    const raw = buildGraph3DData(
      analysis.architecture,
      analysis.agents,
      analysis.inferredRelationships
    );
    return computeForceLayout(raw);
  }, [analysis]);

  // Get visible data (handle cluster visibility)
  const visibleData = useMemo(() => {
    if (showClusters) return graphData;
    return { ...graphData, clusters: [] };
  }, [graphData, showClusters]);

  // Selected node details
  const selectedNode = useMemo(
    () => graphData.nodes.find(n => n.id === selectedNodeId) || null,
    [graphData.nodes, selectedNodeId]
  );

  const selectedAgent = useMemo(() => {
    if (!selectedNode) return undefined;
    return analysis.agents.find(a =>
      a.name.toLowerCase() === selectedNode.label.toLowerCase() ||
      a.filePath.includes(selectedNode.id)
    );
  }, [selectedNode, analysis.agents]);

  // Find nodes that reference the selected node
  const usedBy = useMemo(() => {
    if (!selectedNodeId) return [];
    return graphData.edges
      .filter(e => e.target === selectedNodeId)
      .map(e => {
        const src = graphData.nodes.find(n => n.id === e.source);
        return src?.label || e.source;
      });
  }, [selectedNodeId, graphData]);

  // Highlight connected nodes when one is selected
  const highlightedNodeIds = useMemo(() => {
    if (!selectedNodeId) return new Set<string>();
    const ids = new Set<string>([selectedNodeId]);
    graphData.edges.forEach(e => {
      if (e.source === selectedNodeId) ids.add(e.target);
      if (e.target === selectedNodeId) ids.add(e.source);
    });
    return ids;
  }, [selectedNodeId, graphData.edges]);

  const handleNodeClick = useCallback((node: Graph3DNode) => {
    setSelectedNodeId(prev => prev === node.id ? null : node.id);
  }, []);

  const animationTimerRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Workflow animation - sequential node highlighting
  const startAnimation = useCallback(() => {
    const startId = selectedNodeId || graphData.nodes[0]?.id;
    if (!startId) return;
    const path = computeAnimationPath(startId, graphData.edges, graphData.nodes);
    if (path.length === 0) return;

    setIsAnimating(true);
    setAnimatingPath([]);

    // Sequentially add nodes to the animating path
    const timers: ReturnType<typeof setTimeout>[] = [];
    path.forEach((nodeId, i) => {
      const timer = setTimeout(() => {
        setAnimatingPath(prev => [...prev, nodeId]);
      }, i * 400);
      timers.push(timer);
    });

    // After all nodes are highlighted, keep them lit briefly then restart loop
    const loopTimer = setTimeout(() => {
      setAnimatingPath([]);
      // Restart from beginning for continuous loop
      const restartTimer = setTimeout(() => {
        if (animationTimerRef.current.length > 0) {
          startAnimation();
        }
      }, 600);
      timers.push(restartTimer);
    }, path.length * 400 + 1500);
    timers.push(loopTimer);

    animationTimerRef.current = timers;
  }, [selectedNodeId, graphData]);

  const stopAnimation = useCallback(() => {
    animationTimerRef.current.forEach(t => clearTimeout(t));
    animationTimerRef.current = [];
    setIsAnimating(false);
    setAnimatingPath([]);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  return (
    <div className={`relative w-full ${isFullscreen ? 'h-screen' : 'h-full'}`}>
      {/* Toolbar */}
      <div className="absolute top-4 left-4 z-40 flex items-center gap-2">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search nodes..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-sm bg-white/90 backdrop-blur border border-slate-200 rounded-lg w-48 focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
          />
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1 bg-white/90 backdrop-blur border border-slate-200 rounded-lg p-1 shadow-sm">
          <button
            onClick={isAnimating ? stopAnimation : startAnimation}
            className={`p-1.5 rounded transition-colors ${isAnimating ? 'bg-red-100 text-red-600' : 'hover:bg-slate-100 text-slate-600'}`}
            title={isAnimating ? 'Stop Animation' : 'Animate Workflow'}
          >
            {isAnimating ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setShowClusters(!showClusters)}
            className={`p-1.5 rounded transition-colors ${showClusters ? 'bg-primary-100 text-primary-600' : 'hover:bg-slate-100 text-slate-600'}`}
            title="Toggle Clusters"
          >
            <Layers className="w-4 h-4" />
          </button>

          <button
            onClick={() => { setSelectedNodeId(null); setSearchQuery(''); stopAnimation(); }}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600 transition-colors"
            title="Reset View"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600 transition-colors"
            title="Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-40 bg-white/90 backdrop-blur border border-slate-200 rounded-lg p-3 shadow-sm">
        <div className="text-xs font-semibold text-slate-600 mb-2">Node Types</div>
        <div className="space-y-1.5">
          <LegendItem shape="sphere" color="#2563eb" label="Agent" />
          <LegendItem shape="sphere-sm" color="#7c3aed" label="Sub-Agent" />
          <LegendItem shape="cube" color="#059669" label="Tool" />
          <LegendItem shape="hexagon" color="#ea580c" label="Workflow" />
          <LegendItem shape="diamond" color="#dc2626" label="External" />
        </div>
        <div className="text-xs font-semibold text-slate-600 mb-2 mt-3">Edge Types</div>
        <div className="space-y-1.5">
          <EdgeLegend color="#2563eb" label="Parent" />
          <EdgeLegend color="#7c3aed" label="Dependency" />
          <EdgeLegend color="#059669" label="Tool Usage" />
          <EdgeLegend color="#ea580c" label="Workflow Exec" />
          <EdgeLegend color="#0891b2" label="Data Flow" />
        </div>
      </div>

      {/* Stats Overlay */}
      <div className="absolute top-4 right-4 z-40 bg-white/90 backdrop-blur border border-slate-200 rounded-lg p-3 shadow-sm">
        <div className="text-xs font-semibold text-slate-600 mb-1">Graph</div>
        <div className="text-xs text-slate-500 space-y-0.5">
          <div>{graphData.nodes.length} nodes</div>
          <div>{graphData.edges.length} edges</div>
          <div>{graphData.clusters.length} clusters</div>
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="w-full h-full">
        <Graph3DCanvas
          data={visibleData}
          selectedNodeId={selectedNodeId}
          highlightedNodeIds={highlightedNodeIds}
          animatingPath={animatingPath}
          onNodeClick={handleNodeClick}
          searchQuery={searchQuery}
        />
      </div>

      {/* Node Details Panel */}
      {selectedNode && (
        <NodeDetailsPanel
          node={selectedNode}
          agent={selectedAgent}
          usedBy={usedBy}
          onClose={() => setSelectedNodeId(null)}
        />
      )}
    </div>
  );
}

function LegendItem({ shape, color, label }: { shape: string; color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-3 h-3 ${
          shape === 'cube' ? 'rounded-sm' :
          shape === 'diamond' ? 'rotate-45 rounded-sm' :
          shape === 'hexagon' ? 'rounded-sm' :
          'rounded-full'
        } ${shape === 'sphere-sm' ? 'w-2.5 h-2.5' : ''}`}
        style={{ backgroundColor: color }}
      />
      <span className="text-xs text-slate-600">{label}</span>
    </div>
  );
}

function EdgeLegend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-4 h-0.5 rounded" style={{ backgroundColor: color }} />
      <span className="text-xs text-slate-600">{label}</span>
    </div>
  );
}
