import { useMemo } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import type { Graph3DCluster, Graph3DNode } from '../../types';

interface ClusterRegionProps {
  cluster: Graph3DCluster;
  nodes: Graph3DNode[];
}

export default function ClusterRegion({ cluster, nodes }: ClusterRegionProps) {
  const clusterNodes = nodes.filter(n => cluster.nodeIds.includes(n.id));

  const { center, radius } = useMemo(() => {
    if (clusterNodes.length === 0) return { center: [0, 0, 0] as [number, number, number], radius: 5 };

    const cx = clusterNodes.reduce((s, n) => s + (n.x || 0), 0) / clusterNodes.length;
    const cy = clusterNodes.reduce((s, n) => s + (n.y || 0), 0) / clusterNodes.length;
    const cz = clusterNodes.reduce((s, n) => s + (n.z || 0), 0) / clusterNodes.length;

    // Compute radius to contain all nodes
    let maxDist = 0;
    for (const node of clusterNodes) {
      const dx = (node.x || 0) - cx;
      const dy = (node.y || 0) - cy;
      const dz = (node.z || 0) - cz;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      maxDist = Math.max(maxDist, dist);
    }

    return {
      center: [cx, cy, cz] as [number, number, number],
      radius: Math.max(maxDist + 6, 8),
    };
  }, [clusterNodes]);

  if (clusterNodes.length === 0) return null;

  return (
    <group position={center}>
      {/* Transparent sphere representing the cluster boundary */}
      <mesh>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshStandardMaterial
          color={cluster.color}
          transparent
          opacity={0.04}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Wireframe outline */}
      <mesh>
        <sphereGeometry args={[radius, 16, 16]} />
        <meshBasicMaterial
          color={cluster.color}
          wireframe
          transparent
          opacity={0.1}
        />
      </mesh>

      {/* Cluster label */}
      <Text
        position={[0, radius + 2, 0]}
        fontSize={1.5}
        color={cluster.color}
        anchorX="center"
        anchorY="bottom"
        font={undefined}
      >
        {cluster.label}
      </Text>
    </group>
  );
}
