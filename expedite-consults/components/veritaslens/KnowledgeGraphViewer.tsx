'use client';

import React, { useState } from 'react';
import { 
  KnowledgeGraphNode, 
  KnowledgeGraphEdge, 
  ClaimRecord 
} from '@/lib/veritaslens/types';
import { 
  Network, 
  Search, 
  FileText, 
  ShieldCheck, 
  Cpu, 
  UserCheck, 
  Share2, 
  Info, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  GitBranch,
  FileCheck
} from 'lucide-react';
import { useNoctisReader } from './NoctisReaderContext';

interface KnowledgeGraphViewerProps {
  nodes: KnowledgeGraphNode[];
  edges: KnowledgeGraphEdge[];
  claims: ClaimRecord[];
}

export const KnowledgeGraphViewer: React.FC<KnowledgeGraphViewerProps> = ({
  nodes,
  edges,
  claims
}) => {
  const { openReader } = useNoctisReader();
  const [selectedNodeId, setSelectedNodeId] = useState<string>(nodes[0]?.id || '');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  React.useEffect(() => {
    if (nodes.length > 0 && !nodes.some(n => n.id === selectedNodeId)) {
      setSelectedNodeId(nodes[0].id);
    }
  }, [nodes, selectedNodeId]);

  const selectedNode = nodes.find(n => n.id === selectedNodeId) || nodes[0];
  const associatedClaim = claims.find(c => c.id === selectedNode?.id) || claims[0];

  const filteredNodes = nodes.filter(n => {
    const matchesFilter = filterType === 'ALL' || n.type === filterType;
    const matchesSearch = (n.label?.toLowerCase() || '').includes((searchQuery || '').toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const NODE_COLORS: Record<string, { fill: string; border: string; text: string; bg: string }> = {
    Article: { fill: 'var(--vl-surface)', border: 'var(--vl-border)', text: 'var(--vl-fg)', bg: 'vl-badge-neutral' },
    Claim: { fill: 'var(--vl-primary-soft)', border: 'var(--vl-primary)', text: 'var(--vl-primary)', bg: 'vl-badge-neutral' },
    Entity: { fill: 'var(--vl-surface-2)', border: 'var(--vl-left)', text: 'var(--vl-left)', bg: 'vl-badge-neutral' },
    Evidence: { fill: 'var(--vl-ok-bg)', border: 'var(--vl-ok)', text: 'var(--vl-ok)', bg: 'vl-badge-ok' },
    Model: { fill: 'var(--vl-surface-2)', border: 'var(--vl-center)', text: 'var(--vl-fg)', bg: 'vl-badge-neutral' },
    Reviewer: { fill: 'var(--vl-warn-bg)', border: 'var(--vl-warn)', text: 'var(--vl-warn)', bg: 'vl-badge-warn' },
    StoryCluster: { fill: 'var(--vl-surface-2)', border: 'var(--vl-right)', text: 'var(--vl-right)', bg: 'vl-badge-neutral' }
  };

  // Assign deterministic non-overlapping positions to dynamically synced nodes lacking x/y
  const extraNodes = nodes.filter(n => typeof n.x !== 'number' || typeof n.y !== 'number');
  const layoutById = new Map<string, { x: number; y: number }>();
  nodes.forEach(n => {
    if (typeof n.x === 'number' && typeof n.y === 'number') {
      layoutById.set(n.id, { x: n.x, y: n.y });
    }
  });
  extraNodes.forEach((n, idx) => {
    const col = Math.floor(idx / 4);
    const row = idx % 4;
    const x = 790 + col * 145;
    const y = 70 + row * 95;
    layoutById.set(n.id, { x, y });
  });
  const numExtraCols = Math.ceil(extraNodes.length / 4);
  const viewBoxWidth = numExtraCols > 0 ? 790 + (numExtraCols - 1) * 145 + 110 : 740;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5 text-emerald-400" />
              <h2 className="text-lg font-bold text-white">
                VeritasGraph: Knowledge Graph, Provenance & Data Lineage
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Neo4j-powered semantic graph connecting articles, extracted claims, resolved entities, evidence, and model audit records.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search graph nodes..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-xs text-white pl-8 pr-3 py-1.5 rounded-lg focus:outline-none focus:border-emerald-500 w-44"
              />
            </div>

            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-xs text-white px-3 py-1.5 rounded-lg focus:outline-none focus:border-emerald-500 font-mono"
            >
              <option value="ALL">All Node Types</option>
              <option value="Article">Articles</option>
              <option value="Claim">Claims</option>
              <option value="Entity">Entities</option>
              <option value="Evidence">Evidence Citations</option>
              <option value="Model">ML Models</option>
              <option value="Reviewer">Human Reviewers</option>
            </select>
          </div>
        </div>

        {/* Graph Canvas & Inspector Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
          {/* Interactive Graph Canvas */}
          <div className="lg:col-span-8 bg-slate-950 rounded-xl border border-slate-800 p-4 relative min-h-[460px] flex flex-col justify-between overflow-hidden shadow-inner">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
              <span>Interactive Graph Space (Click any node to inspect lineage)</span>
              <span className="text-emerald-400 font-bold">{nodes.length} Nodes | {edges.length} Edges</span>
            </div>

            {/* SVG Visualizer */}
            <div className="w-full h-[400px] relative border border-[var(--vl-border)] rounded-lg overflow-hidden bg-[var(--vl-surface)]">
              <svg viewBox={`0 0 ${viewBoxWidth} 490`} className="w-full h-full" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <marker
                    id="arrowhead"
                    markerWidth="8"
                    markerHeight="6"
                    refX="22"
                    refY="3"
                    orient="auto"
                  >
                    <polygon points="0 0, 8 3, 0 6" fill="var(--vl-muted)" />
                  </marker>
                </defs>

                {/* Edges */}
                {edges.map(edge => {
                  const srcPos = layoutById.get(edge.source);
                  const tgtPos = layoutById.get(edge.target);
                  if (!srcPos || !tgtPos) return null;
                  const relationLabel = edge.relation || (edge as any).relationship || '';

                  return (
                    <g key={edge.id}>
                      <line
                        x1={srcPos.x}
                        y1={srcPos.y}
                        x2={tgtPos.x}
                        y2={tgtPos.y}
                        stroke={relationLabel.includes('CONTRADICT') ? 'var(--vl-bad)' : relationLabel.includes('SUPPORT') ? 'var(--vl-ok)' : 'var(--vl-border)'}
                        strokeWidth="1.5"
                        strokeDasharray={relationLabel.includes('EXTRACTED') ? '4 2' : 'none'}
                        markerEnd="url(#arrowhead)"
                      />
                      <text
                        x={(srcPos.x + tgtPos.x) / 2}
                        y={(srcPos.y + tgtPos.y) / 2 - 4}
                        fill="var(--vl-muted)"
                        stroke="var(--vl-surface)"
                        strokeWidth="4"
                        paintOrder="stroke"
                        fontSize="9"
                        fontFamily="sans-serif"
                        textAnchor="middle"
                      >
                        {relationLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {filteredNodes.map(node => {
                  const style = NODE_COLORS[node.type] || NODE_COLORS.Article;
                  const isSelected = node.id === selectedNodeId;
                  const pos = layoutById.get(node.id) || { x: 150, y: 150 };

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer group"
                    >
                      <circle
                        r={isSelected ? 26 : 22}
                        fill={style.fill}
                        stroke={isSelected ? 'var(--vl-primary)' : style.border}
                        strokeWidth={isSelected ? 3 : 1.5}
                        className="transition-all duration-200"
                      />
                      <text
                        dy=".3em"
                        textAnchor="middle"
                        fill={style.text}
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="sans-serif"
                        className="pointer-events-none select-none"
                      >
                        {node.type.slice(0, 3)}
                      </text>
                      <text
                        y="36"
                        textAnchor="middle"
                        fill="var(--vl-fg)"
                        stroke="var(--vl-surface)"
                        strokeWidth="4"
                        paintOrder="stroke"
                        fontSize="10"
                        fontFamily="sans-serif"
                        className="pointer-events-none select-none"
                      >
                        {node.label.length > 20 ? node.label.slice(0, 18) + '...' : node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-900 text-[11px] font-mono">
              <span className="text-slate-500">Legend:</span>
              {Object.entries(NODE_COLORS).map(([type, c]) => (
                <div key={type} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.border }}></span>
                  <span className="text-slate-300">{type}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Node Lineage Inspector Drawer */}
          <div className="lg:col-span-4 bg-slate-950 rounded-xl border border-slate-800 p-5 space-y-4 shadow-xl">
            {!selectedNode ? (
              <p className="text-xs text-[var(--vl-muted)]">No live graph nodes available yet.</p>
            ) : (
            <>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono uppercase font-bold text-slate-400">Node Provenance Inspector</span>
                <h3 className="text-base font-bold text-white leading-tight">{selectedNode.label}</h3>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${NODE_COLORS[selectedNode.type]?.bg} ${NODE_COLORS[selectedNode.type]?.text}`}>
                {selectedNode.type}
              </span>
            </div>

            {/* Node Properties */}
            <div className="space-y-2">
              <div className="text-xs uppercase font-mono text-slate-400 font-bold">Metadata Properties:</div>
              <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 font-mono text-xs text-slate-300 space-y-1.5">
                {Object.entries(selectedNode.properties || { details: (selectedNode as any).details || 'Synced live story cluster' }).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2">
                    <span className="text-slate-500 shrink-0">{k}:</span>
                    {typeof v === 'string' && v.startsWith('http') ? (
                      <button
                        type="button"
                        onClick={() =>
                          openReader({
                            url: v,
                            title: selectedNode.label,
                            sourceName: String(
                              selectedNode.properties?.outlet ||
                                selectedNode.properties?.source ||
                                'VeritasLens'
                            ),
                          })
                        }
                        className="text-[var(--vl-primary)] hover:underline truncate cursor-pointer"
                      >
                        Read with Noctis
                      </button>
                    ) : (
                      <span className="text-cyan-300 font-bold text-right">{String(v)}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Explainable AI (XAI) Score Contributions */}
            {associatedClaim && (
              <div className="space-y-2">
                <div className="text-xs uppercase font-mono text-slate-400 font-bold flex items-center justify-between">
                  <span>Confidence Factors:</span>
                  <span className="text-emerald-400">Audit Ready</span>
                </div>
                <div className="space-y-1.5">
                  {associatedClaim.lineage.confidenceContributions.map((contrib, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs bg-slate-900 p-2 rounded border border-slate-800 font-mono">
                      <span className="text-slate-300 text-[11px] truncate max-w-[180px]">{contrib.factor}</span>
                      <span className={`font-bold ${contrib.weight >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {contrib.weight > 0 ? `+${contrib.weight}` : contrib.weight}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* OpenLineage Trace Summary */}
            <div className="bg-slate-900/90 p-3.5 rounded-lg border border-slate-800 text-xs space-y-2">
              <div className="text-[11px] text-emerald-400 font-bold uppercase flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5" />
                <span>Provenance Trail</span>
              </div>
              <div className="text-[11px] text-slate-400 space-y-1">
                <div>Classifier: <strong className="text-slate-200">{associatedClaim?.lineage?.classificationModel || 'VeritasLens-Lexical-v1'}</strong></div>
                <div>Tokenizer: <strong className="text-slate-200">{associatedClaim?.lineage?.tokenizer || 'word-boundary-lexical'}</strong></div>
                <div>Source feed: <strong className="text-slate-200">{associatedClaim?.lineage?.originOutlet || selectedNode.properties?.outlet || selectedNode.properties?.source || 'Live RSS Sync'}</strong></div>
              </div>
            </div>
            </>
            )}
          </div>
        </div>
      </div>

      {/* Live Propagation Snapshot */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">
              Live Pipeline Flow (Current Sync Snapshot)
            </h3>
          </div>
          <span className="text-xs text-cyan-300 px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800">
            Live RSS
          </span>
        </div>

        <p className="text-xs text-slate-400">
          How each live news item moves from its publisher feed into cluster comparison and published fact-check matching.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 pt-2">
          {[
            { step: '1. Ingest', title: 'Live RSS Feeds', desc: 'Polls 17 active newsroom and fact-check feeds with strict freshness checks', time: 'Real-time' },
            { step: '2. Clean', title: 'Entity & Ad Filter', desc: 'Decodes HTML entities, strips source suffixes, and drops stale or ad items', time: 'Automated' },
            { step: '3. Cluster', title: 'Multi-Outlet Grouping', desc: 'Groups overlapping headlines across Left, Center, and Right outlets', time: 'Automated' },
            { step: '4. Score', title: 'Lexical & Coverage Audit', desc: 'Calculates outlet coverage percentages and loaded-word rates', time: 'Automated' },
            { step: '5. Cross-Check', title: 'Fact-Check Matching', desc: 'Links clusters to published PolitiFact, FactCheck.org, and AP Fact Check items', time: 'Live links' }
          ].map((flow, idx) => (
            <div key={idx} className="vl-surface-2 p-3.5 rounded-xl space-y-1.5">
              <div className="flex justify-between items-center text-[10px] text-slate-400">
                <span className="font-bold text-white">{flow.step}</span>
                <span className="text-cyan-400">{flow.time}</span>
              </div>
              <div className="text-xs font-bold text-slate-100">{flow.title}</div>
              <div className="text-[11px] text-slate-400 leading-relaxed">{flow.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
