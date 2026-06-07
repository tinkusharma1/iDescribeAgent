import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import * as THREE from 'three';
import NodeMesh from './NodeMesh';
import EdgeLine from './EdgeLine';
import ClusterRegion from './ClusterRegion';
import type { Graph3DData, Graph3DNode } from '../../types';

interface Graph3DCanvasProps {
  data: Graph3DData;
  selectedNodeId: string | null;
  highlightedNodeIds: Set<string>;
  animatingPath: string[];
  onNodeClick: (node: Graph3DNode) => void;
  searchQuery: string;
}

export default function Graph3DCanvas({
  data,
  selectedNodeId,
  highlightedNodeIds,
  animatingPath,
  onNodeClick,
  searchQuery,
}: Graph3DCanvasProps) {
  const searchHighlightIds = useMemo(() => {
    if (!searchQuery) return new Set<string>();
    const q = searchQuery.toLowerCase();
    return new Set(
      data.nodes
        .filter(n => n.label.toLowerCase().includes(q) || n.type.includes(q))
        .map(n => n.id)
    );
  }, [searchQuery, data.nodes]);

  const effectiveHighlightIds = useMemo(() => {
    const combined = new Set(highlightedNodeIds);
    searchHighlightIds.forEach(id => combined.add(id));
    return combined;
  }, [highlightedNodeIds, searchHighlightIds]);

  return (
    <Canvas shadows className="w-full h-full" style={{ background: '#f8fafc' }}>
      <PerspectiveCamera makeDefault position={[80, 60, 80]} fov={50} />
      <OrbitControlsWithRef selectedNodeId={selectedNodeId} nodes={data.nodes} />

      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[50, 80, 50]}
        intensity={0.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight position={[-30, 40, -30]} intensity={0.3} />
      <hemisphereLight args={['#dbeafe', '#f1f5f9', 0.4]} />

      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -30, 0]} receiveShadow>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial color="#f1f5f9" transparent opacity={0.5} />
      </mesh>

      {/* Grid */}
      <gridHelper args={[200, 40, '#e2e8f0', '#e2e8f0']} position={[0, -29.9, 0]} />

      {/* Cluster regions */}
      {data.clusters.map(cluster => (
        <ClusterRegion
          key={cluster.id}
          cluster={cluster}
          nodes={data.nodes}
        />
      ))}

      {/* Edges */}
      {data.edges.map((edge, index) => {
        const sourceNode = data.nodes.find(n => n.id === edge.source);
        const targetNode = data.nodes.find(n => n.id === edge.target);
        if (!sourceNode || !targetNode) return null;

        const isEdgeHighlighted =
          effectiveHighlightIds.has(edge.source) && effectiveHighlightIds.has(edge.target);
        const isEdgeAnimating =
          animatingPath.includes(edge.source) && animatingPath.includes(edge.target);

        return (
          <EdgeLine
            key={edge.id}
            edge={edge}
            sourceNode={sourceNode}
            targetNode={targetNode}
            isHighlighted={isEdgeHighlighted}
            isAnimating={isEdgeAnimating}
            entranceDelay={300 + index * 50}
          />
        );
      })}

      {/* Nodes */}
      {data.nodes.map((node, index) => (
        <NodeMesh
          key={node.id}
          node={node}
          position={[node.x || 0, node.y || 0, node.z || 0]}
          isSelected={node.id === selectedNodeId}
          isHighlighted={effectiveHighlightIds.has(node.id)}
          isAnimating={animatingPath.includes(node.id)}
          onClick={() => onNodeClick(node)}
          entranceDelay={index * 80}
        />
      ))}

    </Canvas>
  );
}

// Unified orbit controls + camera focus component
function OrbitControlsWithRef({ selectedNodeId, nodes }: { selectedNodeId: string | null; nodes: Graph3DNode[] }) {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  const animRef = useRef<{ startTime: number; startPos: THREE.Vector3; endPos: THREE.Vector3; startTarget: THREE.Vector3; endTarget: THREE.Vector3; duration: number } | null>(null);

  useEffect(() => {
    if (!selectedNodeId) return;
    const target = nodes.find(n => n.id === selectedNodeId);
    if (!target) return;

    const targetPos = new THREE.Vector3(target.x || 0, target.y || 0, target.z || 0);
    // Position camera at an offset that places the node in center
    const direction = new THREE.Vector3().subVectors(camera.position, controlsRef.current?.target || new THREE.Vector3()).normalize();
    const distance = 35;
    const newCamPos = targetPos.clone().add(direction.multiplyScalar(distance));

    animRef.current = {
      startTime: Date.now(),
      startPos: camera.position.clone(),
      endPos: newCamPos,
      startTarget: controlsRef.current?.target.clone() || new THREE.Vector3(),
      endTarget: targetPos.clone(),
      duration: 800,
    };
  }, [selectedNodeId, nodes, camera]);

  useFrame(() => {
    if (!animRef.current || !controlsRef.current) return;
    const { startTime, startPos, endPos, startTarget, endTarget, duration } = animRef.current;
    const elapsed = Date.now() - startTime;
    const t = Math.min(elapsed / duration, 1);
    // easeInOutCubic for smoother feel
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    camera.position.lerpVectors(startPos, endPos, eased);
    controlsRef.current.target.lerpVectors(startTarget, endTarget, eased);
    controlsRef.current.update();

    if (t >= 1) animRef.current = null;
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.05}
      minDistance={10}
      maxDistance={800}
      enablePan
      zoomSpeed={1.2}
    />
  );
}
