import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Graph3DNode } from '../../types';

interface NodeMeshProps {
  node: Graph3DNode;
  position: [number, number, number];
  isSelected: boolean;
  isHighlighted: boolean;
  isAnimating: boolean;
  onClick: () => void;
}

const TYPE_COLORS: Record<string, string> = {
  agent: '#2563eb',
  subagent: '#7c3aed',
  tool: '#059669',
  workflow: '#ea580c',
  external: '#dc2626',
};

export default function NodeMesh({
  node,
  position,
  isSelected,
  isHighlighted,
  isAnimating,
  onClick,
}: NodeMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const color = TYPE_COLORS[node.type] || '#64748b';
  const scale = isSelected ? 1.3 : hovered ? 1.15 : 1;
  const emissiveIntensity = isAnimating ? 0.8 : isHighlighted ? 0.4 : hovered ? 0.2 : 0;

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    // Gentle floating animation
    meshRef.current.rotation.y += delta * 0.3;
    if (isAnimating) {
      meshRef.current.scale.setScalar(1 + Math.sin(Date.now() * 0.005) * 0.1);
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'default'; }}
        scale={scale}
        castShadow
        receiveShadow
      >
        <NodeGeometry type={node.type} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          roughness={0.4}
          metalness={0.1}
          transparent={!isHighlighted && !isSelected && !isAnimating}
          opacity={isHighlighted || isSelected || isAnimating ? 1 : 0.85}
        />
      </mesh>

      {/* Node label - always faces camera */}
      <Text
        position={[0, getNodeSize(node.type) + 1.2, 0]}
        fontSize={1.2}
        color="#0f172a"
        anchorX="center"
        anchorY="bottom"
        font={undefined}
      >
        {node.label}
      </Text>

      {/* Type label */}
      <Text
        position={[0, getNodeSize(node.type) + 2.4, 0]}
        fontSize={0.7}
        color="#64748b"
        anchorX="center"
        anchorY="bottom"
        font={undefined}
      >
        {node.type.toUpperCase()}
      </Text>

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[getNodeSize(node.type) + 0.5, getNodeSize(node.type) + 0.8, 32]} />
          <meshBasicMaterial color="#2563eb" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function NodeGeometry({ type }: { type: string }) {
  switch (type) {
    case 'agent':
      // Sphere
      return <sphereGeometry args={[2, 32, 32]} />;
    case 'subagent':
      // Smaller sphere
      return <sphereGeometry args={[1.4, 32, 32]} />;
    case 'tool':
      // Cube
      return <boxGeometry args={[2.2, 2.2, 2.2]} />;
    case 'workflow':
      // Hexagon (cylinder with 6 sides)
      return <cylinderGeometry args={[2, 2, 1.2, 6]} />;
    case 'external':
      // Diamond (octahedron)
      return <octahedronGeometry args={[1.8]} />;
    default:
      return <sphereGeometry args={[1.5, 32, 32]} />;
  }
}

function getNodeSize(type: string): number {
  switch (type) {
    case 'agent': return 2;
    case 'subagent': return 1.4;
    case 'tool': return 1.1;
    case 'workflow': return 2;
    case 'external': return 1.8;
    default: return 1.5;
  }
}
