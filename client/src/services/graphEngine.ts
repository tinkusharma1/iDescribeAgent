import type { Graph3DNode, Graph3DEdge, Graph3DData, Graph3DCluster, ArchitectureData, AnalyzedAgent } from '../types';

// Force-directed layout simulation for 3D positioning
export function computeForceLayout(data: Graph3DData): Graph3DData {
  const nodes = [...data.nodes];
  const edges = [...data.edges];

  // Initialize positions randomly in a sphere
  nodes.forEach((node, i) => {
    const phi = Math.acos(-1 + (2 * i) / nodes.length);
    const theta = Math.sqrt(nodes.length * Math.PI) * phi;
    const radius = 40 + Math.random() * 20;
    node.x = radius * Math.cos(theta) * Math.sin(phi);
    node.y = radius * Math.sin(theta) * Math.sin(phi);
    node.z = radius * Math.cos(phi);
  });

  // Build adjacency map
  const adjacency = new Map<string, Set<string>>();
  nodes.forEach(n => adjacency.set(n.id, new Set()));
  edges.forEach(e => {
    adjacency.get(e.source)?.add(e.target);
    adjacency.get(e.target)?.add(e.source);
  });

  // Run force simulation iterations
  const iterations = 100;
  const repulsionStrength = 800;
  const attractionStrength = 0.02;
  const dampening = 0.9;

  const velocities = new Map<string, { vx: number; vy: number; vz: number }>();
  nodes.forEach(n => velocities.set(n.id, { vx: 0, vy: 0, vz: 0 }));

  for (let iter = 0; iter < iterations; iter++) {
    const temp = 1 - iter / iterations;

    // Repulsion between all nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = (a.x || 0) - (b.x || 0);
        const dy = (a.y || 0) - (b.y || 0);
        const dz = (a.z || 0) - (b.z || 0);
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const force = (repulsionStrength * temp) / (dist * dist);

        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        const fz = (dz / dist) * force;

        const va = velocities.get(a.id)!;
        const vb = velocities.get(b.id)!;
        va.vx += fx; va.vy += fy; va.vz += fz;
        vb.vx -= fx; vb.vy -= fy; vb.vz -= fz;
      }
    }

    // Attraction along edges
    for (const edge of edges) {
      const a = nodes.find(n => n.id === edge.source);
      const b = nodes.find(n => n.id === edge.target);
      if (!a || !b) continue;

      const dx = (b.x || 0) - (a.x || 0);
      const dy = (b.y || 0) - (a.y || 0);
      const dz = (b.z || 0) - (a.z || 0);
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

      const force = attractionStrength * dist * temp;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      const fz = (dz / dist) * force;

      const va = velocities.get(a.id)!;
      const vb = velocities.get(b.id)!;
      va.vx += fx; va.vy += fy; va.vz += fz;
      vb.vx -= fx; vb.vy -= fy; vb.vz -= fz;
    }

    // Cluster cohesion - nodes in same cluster attract each other more
    for (const cluster of data.clusters) {
      const clusterNodes = nodes.filter(n => cluster.nodeIds.includes(n.id));
      if (clusterNodes.length < 2) continue;
      
      const cx = clusterNodes.reduce((s, n) => s + (n.x || 0), 0) / clusterNodes.length;
      const cy = clusterNodes.reduce((s, n) => s + (n.y || 0), 0) / clusterNodes.length;
      const cz = clusterNodes.reduce((s, n) => s + (n.z || 0), 0) / clusterNodes.length;

      for (const node of clusterNodes) {
        const v = velocities.get(node.id)!;
        v.vx += (cx - (node.x || 0)) * 0.005 * temp;
        v.vy += (cy - (node.y || 0)) * 0.005 * temp;
        v.vz += (cz - (node.z || 0)) * 0.005 * temp;
      }
    }

    // Apply velocities
    for (const node of nodes) {
      const v = velocities.get(node.id)!;
      node.x = (node.x || 0) + v.vx;
      node.y = (node.y || 0) + v.vy;
      node.z = (node.z || 0) + v.vz;
      v.vx *= dampening;
      v.vy *= dampening;
      v.vz *= dampening;
    }
  }

  return { nodes, edges, clusters: data.clusters };
}

// Convert architecture analysis to 3D graph data
export function buildGraph3DData(
  architecture: ArchitectureData,
  agents: AnalyzedAgent[],
  inferredRelationships?: { from: string; to: string; type: string }[]
): Graph3DData {
  const nodes: Graph3DNode[] = architecture.components.map(comp => ({
    id: comp.id,
    label: comp.name,
    type: comp.type,
    description: comp.description,
    expanded: true,
  }));

  const edges: Graph3DEdge[] = architecture.connections.map((conn, i) => ({
    id: `edge-${i}`,
    source: conn.from,
    target: conn.to,
    type: mapConnectionType(conn.type),
    label: conn.type,
  }));

  // Add inferred relationships
  if (inferredRelationships) {
    inferredRelationships.forEach((rel, i) => {
      // Only add if both nodes exist
      if (nodes.some(n => n.id === rel.from) && nodes.some(n => n.id === rel.to)) {
        edges.push({
          id: `inferred-${i}`,
          source: rel.from,
          target: rel.to,
          type: mapConnectionType(rel.type),
          label: `${rel.type} (inferred)`,
        });
      }
    });
  }

  // Auto-detect clusters based on agent types and naming
  const clusters = detectClusters(nodes, agents);

  return { nodes, edges, clusters };
}

function mapConnectionType(type: string): Graph3DEdge['type'] {
  const lower = type.toLowerCase();
  if (lower.includes('parent') || lower.includes('child')) return 'parent';
  if (lower.includes('depend')) return 'dependency';
  if (lower.includes('tool') || lower.includes('uses')) return 'tool-usage';
  if (lower.includes('trigger') || lower.includes('workflow')) return 'workflow-execution';
  return 'data-flow';
}

function detectClusters(nodes: Graph3DNode[], agents: AnalyzedAgent[]): Graph3DCluster[] {
  const clusterMap = new Map<string, string[]>();

  const clusterPatterns: [string, RegExp][] = [
    ['Testing', /test|qa|quality|validation/i],
    ['Review', /review|check|lint|audit/i],
    ['Planning', /plan|design|architect|strategy/i],
    ['Reporting', /report|output|generate|export/i],
    ['Tools', /tool|utility|helper|service/i],
    ['Integration', /external|api|integration|connect/i],
  ];

  for (const node of nodes) {
    const agentInfo = agents.find(a => 
      a.name.toLowerCase() === node.label.toLowerCase() ||
      a.filePath.includes(node.id)
    );
    const text = `${node.label} ${node.description} ${agentInfo?.responsibilities?.join(' ') || ''}`;

    let assigned = false;
    for (const [cluster, pattern] of clusterPatterns) {
      if (pattern.test(text)) {
        if (!clusterMap.has(cluster)) clusterMap.set(cluster, []);
        clusterMap.get(cluster)!.push(node.id);
        node.cluster = cluster;
        assigned = true;
        break;
      }
    }

    if (!assigned) {
      if (node.type === 'tool') {
        if (!clusterMap.has('Tools')) clusterMap.set('Tools', []);
        clusterMap.get('Tools')!.push(node.id);
        node.cluster = 'Tools';
      } else {
        if (!clusterMap.has('Core')) clusterMap.set('Core', []);
        clusterMap.get('Core')!.push(node.id);
        node.cluster = 'Core';
      }
    }
  }

  const clusterColors: Record<string, string> = {
    Testing: '#7c3aed',
    Review: '#2563eb',
    Planning: '#0891b2',
    Reporting: '#ea580c',
    Tools: '#059669',
    Integration: '#dc2626',
    Core: '#64748b',
  };

  return Array.from(clusterMap.entries())
    .filter(([, ids]) => ids.length > 0)
    .map(([label, nodeIds]) => ({
      id: `cluster-${label.toLowerCase()}`,
      label,
      nodeIds,
      color: clusterColors[label] || '#64748b',
    }));
}

// Compute workflow animation path
export function computeAnimationPath(
  startNodeId: string,
  edges: Graph3DEdge[],
  nodes: Graph3DNode[]
): string[] {
  const path: string[] = [startNodeId];
  const visited = new Set<string>([startNodeId]);

  let current = startNodeId;
  let maxSteps = nodes.length;

  while (maxSteps-- > 0) {
    const outgoing = edges.filter(e => e.source === current && !visited.has(e.target));
    if (outgoing.length === 0) break;

    const next = outgoing[0].target;
    path.push(next);
    visited.add(next);
    current = next;
  }

  return path;
}
