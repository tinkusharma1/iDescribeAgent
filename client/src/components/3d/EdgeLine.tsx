import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Graph3DEdge, Graph3DNode } from '../../types';

interface EdgeLineProps {
  edge: Graph3DEdge;
  sourceNode: Graph3DNode;
  targetNode: Graph3DNode;
  isHighlighted: boolean;
  isAnimating: boolean;
}

const EDGE_COLORS: Record<string, string> = {
  parent: '#2563eb',
  dependency: '#7c3aed',
  'tool-usage': '#059669',
  'workflow-execution': '#ea580c',
  'data-flow': '#0891b2',
};

export default function EdgeLine({
  edge,
  sourceNode,
  targetNode,
  isHighlighted,
  isAnimating,
}: EdgeLineProps) {
  const lineRef = useRef<THREE.Line>(null);
  const particleRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  const color = EDGE_COLORS[edge.type] || '#94a3b8';
  const opacity = isHighlighted || isAnimating ? 0.9 : 0.4;
  const lineWidth = isHighlighted ? 2 : 1;

  const source = useMemo(
    () => new THREE.Vector3(sourceNode.x || 0, sourceNode.y || 0, sourceNode.z || 0),
    [sourceNode.x, sourceNode.y, sourceNode.z]
  );

  const target = useMemo(
    () => new THREE.Vector3(targetNode.x || 0, targetNode.y || 0, targetNode.z || 0),
    [targetNode.x, targetNode.y, targetNode.z]
  );

  // Create a curved line between nodes
  const curve = useMemo(() => {
    const mid = new THREE.Vector3().lerpVectors(source, target, 0.5);
    const offset = new THREE.Vector3()
      .subVectors(target, source)
      .cross(new THREE.Vector3(0, 1, 0))
      .normalize()
      .multiplyScalar(2);
    mid.add(offset);
    return new THREE.QuadraticBezierCurve3(source, mid, target);
  }, [source, target]);

  const points = useMemo(() => curve.getPoints(32), [curve]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    return geo;
  }, [points]);

  const lineObject = useMemo(() => {
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      linewidth: lineWidth,
    });
    return new THREE.Line(geometry, material);
  }, [geometry, color, opacity, lineWidth]);

  // Animate particle along edge
  useFrame((_, delta) => {
    if (isAnimating && particleRef.current) {
      progressRef.current = (progressRef.current + delta * 0.5) % 1;
      const pos = curve.getPoint(progressRef.current);
      particleRef.current.position.copy(pos);
    }
  });

  return (
    <group>
      <primitive object={lineObject} />

      {/* Arrow head at target */}
      <mesh position={[target.x, target.y, target.z]}>
        <coneGeometry args={[0.3, 0.8, 8]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} />
      </mesh>

      {/* Animated particle for data flow visualization */}
      {isAnimating && (
        <mesh ref={particleRef}>
          <sphereGeometry args={[0.4, 16, 16]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
    </group>
  );
}
