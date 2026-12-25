import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Cog,
  GitBranch,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { getFamilyTree } from '../api/client.js';

const EDGE_META = {
  lineage_next: {
    label: 'Generation Lineage',
    stroke: '#FFD23F',
    badgeClass: 'border-[#FFD23F]/60 bg-[#FFD23F]/10 text-[#FFD23F]',
  },
  shared_platform: {
    label: 'Shared Platform',
    stroke: '#7EE2B8',
    badgeClass: 'border-[#7EE2B8]/60 bg-[#7EE2B8]/10 text-[#7EE2B8]',
  },
  uses_engine: {
    label: 'Verified Engine',
    stroke: '#8AB4E1',
    badgeClass: 'border-[#3D6A99] bg-[#14477A] text-[#F4F8FC]',
  },
};

const FEATURED_FAMILIES = [
  { id: 'Toyota', label: 'Toyota' },
  { id: 'Nissan', label: 'Nissan' },
  { id: 'BMW', label: 'BMW' },
  { id: 'Porsche', label: 'Porsche' },
  { id: 'Honda', label: 'Honda' },
  { id: 'Ford', label: 'Ford' },
  { id: 'Chevrolet', label: 'Chevrolet' },
  { id: 'Mercedes-Benz', label: 'Mercedes-Benz' },
];

function formatYears(years) {
  if (!years?.start) return '';
  if (years.end && years.end === years.start) return String(years.start);
  return `${years.start}–${years.end || 'Present'}`;
}

function bezierPath(x1, y1, x2, y2) {
  const dx = Math.max(36, (x2 - x1) * 0.5);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

function shortModelLabel(node, stripMake = false) {
  if (!node) return '';
  let text = node.label || '';
  if (stripMake && node.make && text.startsWith(`${node.make} `)) {
    text = text.slice(node.make.length + 1);
  }
  return text.length > 26 ? `${text.slice(0, 25)}…` : text;
}

export default function FamilyTreePage() {
  const [selectedMake, setSelectedMake] = useState('Toyota');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getFamilyTree(selectedMake)
      .then((payload) => {
        if (!active) return;
        setData(payload);
        const firstCar = payload.nodes?.find((n) => n.nodeType === 'vehicle');
        setSelectedNodeId(firstCar?.id || payload.nodes?.[0]?.id || '');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load family tree');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedMake]);

  const nodeById = useMemo(() => {
    const map = new Map();
    for (const n of data?.nodes || []) map.set(n.id, n);
    return map;
  }, [data]);

  /**
   * Builds a true 3-column hierarchical Blueprint Engineering Tree:
   *   Col 1 (x=28):  Brand / Archive Root Node (centered vertically)
   *   Col 2 (x=242): Verified Vehicle Nodes (ordered chronologically, with
   *                  vertical lineage / shared-platform bracket connectors)
   *   Col 3 (x=548): Verified Engine Nodes (shared engines converge cleanly!)
   */
  const treeLayout = useMemo(() => {
    if (!data) return null;

    const vehicles = (data.nodes || [])
      .filter((n) => n.nodeType === 'vehicle')
      .sort((a, b) => (a.years?.start || 0) - (b.years?.start || 0));

    const engines = (data.nodes || []).filter((n) => n.nodeType === 'engine');
    const allEdges = data.edges || [];

    // Limit "All Makes" overview to vehicles that participate in a lineage, shared-platform, or shared-engine link
    let displayVehicles = vehicles;
    if (!selectedMake) {
      const linkedSet = new Set();
      for (const e of allEdges) {
        if (e.type !== 'uses_engine') {
          linkedSet.add(e.source);
          linkedSet.add(e.target);
        }
      }
      for (const cluster of data.sharedEngineClusters || []) {
        for (const v of cluster.vehicles) linkedSet.add(`car:${v.slug}`);
      }
      displayVehicles = vehicles.filter((v) => linkedSet.has(v.id));
    }

    const displayVehicleIds = new Set(displayVehicles.map((v) => v.id));

    // Only keep engines connected to displayed vehicles, ordered by the average Y of their connected vehicles
    const engineEdges = allEdges.filter(
      (e) => e.type === 'uses_engine' && displayVehicleIds.has(e.source)
    );
    const carToCarEdges = allEdges.filter(
      (e) =>
        e.type !== 'uses_engine' &&
        displayVehicleIds.has(e.source) &&
        displayVehicleIds.has(e.target)
    );

    const rowPitch = 74;
    const padTop = 58;
    const padBottom = 38;
    const width = 790;
    const height = Math.max(300, padTop + Math.max(displayVehicles.length, 1) * rowPitch + padBottom);

    // Column 2: Vehicle Nodes (uniform 236x54 boxes, strictly left-aligned at x=240)
    const carX = 240;
    const carW = 236;
    const carH = 54;
    const carPositions = new Map();
    const carItems = displayVehicles.map((v, idx) => {
      const y = padTop + idx * rowPitch;
      const item = {
        id: v.id,
        node: v,
        x: carX,
        y,
        w: carW,
        h: carH,
        cy: y + carH / 2,
      };
      carPositions.set(v.id, item);
      return item;
    });

    // Column 1: Root Brand / Family Node (vertically centered across all vehicle rows)
    const rootW = 148;
    const rootH = 62;
    const rootX = 24;
    const firstCy = carItems[0]?.cy ?? height / 2;
    const lastCy = carItems[carItems.length - 1]?.cy ?? height / 2;
    const rootCy = (firstCy + lastCy) / 2;
    const root = {
      label: selectedMake || 'VERIFIED TREE',
      sublabel: `${displayVehicles.length} vehicles`,
      x: rootX,
      y: rootCy - rootH / 2,
      w: rootW,
      h: rootH,
      cy: rootCy,
    };

    // Column 3: Converging Engine Nodes (uniform 206x50 boxes, aligned at x=560)
    const engX = 560;
    const engW = 206;
    const engH = 50;
    const connectedEngIds = Array.from(new Set(engineEdges.map((e) => e.target)));
    const engineWithTargetY = connectedEngIds
      .map((eid) => {
        const eng = engines.find((e) => e.id === eid);
        const parentCars = engineEdges
          .filter((e) => e.target === eid)
          .map((e) => carPositions.get(e.source))
          .filter(Boolean);
        const avgCy =
          parentCars.length > 0
            ? parentCars.reduce((sum, p) => sum + p.cy, 0) / parentCars.length
            : rootCy;
        return { id: eid, node: eng, avgCy, sharedCount: parentCars.length };
      })
      .filter((item) => Boolean(item.node))
      .sort((a, b) => a.avgCy - b.avgCy);

    // Prevent engine node overlap while keeping them close to their parent vehicle(s)
    const minEngGap = 62;
    const engPositions = new Map();
    const engineItems = [];
    let prevEngCy = padTop + engH / 2 - minEngGap;

    for (const entry of engineWithTargetY) {
      const cy = Math.max(entry.avgCy, prevEngCy + minEngGap);
      prevEngCy = cy;
      const item = {
        id: entry.id,
        node: entry.node,
        sharedCount: entry.sharedCount,
        x: engX,
        y: cy - engH / 2,
        w: engW,
        h: engH,
        cy,
      };
      engPositions.set(entry.id, item);
      engineItems.push(item);
    }

    const maxEngBottom =
      engineItems.length > 0
        ? engineItems[engineItems.length - 1].y + engH + padBottom
        : height;
    const finalHeight = Math.max(height, maxEngBottom);

    // Car-to-car lineage/platform arc connectors on the right side of the car column
    const lineageArcs = carToCarEdges
      .map((edge, idx) => {
        const from = carPositions.get(edge.source);
        const to = carPositions.get(edge.target);
        if (!from || !to) return null;
        // Draw clean bracket on the left-inner gutter between trunk and car or right gutter
        const gutterX = carX - 18 - (idx % 3) * 8;
        return {
          edge,
          from,
          to,
          path: `M ${from.x} ${from.cy + 10} H ${gutterX} V ${to.cy - 10} H ${to.x}`,
        };
      })
      .filter(Boolean);

    const engineBranches = engineEdges
      .map((edge) => {
        const from = carPositions.get(edge.source);
        const to = engPositions.get(edge.target);
        if (!from || !to) return null;
        return {
          edge,
          from,
          to,
          path: bezierPath(from.x + from.w, from.cy, to.x, to.cy),
        };
      })
      .filter(Boolean);

    return {
      width,
      height: finalHeight,
      root,
      carItems,
      engineItems,
      lineageArcs,
      engineBranches,
    };
  }, [data, selectedMake]);

  const selectedNode = nodeById.get(selectedNodeId) || null;
  const connectedEdges = useMemo(() => {
    if (!selectedNodeId || !data?.edges) return [];
    return data.edges.filter((e) => e.source === selectedNodeId || e.target === selectedNodeId);
  }, [selectedNodeId, data]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <section className="border-b border-[#3D6A99] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-[#FFD23F] inline-flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Evidence-Based Engineering Tree</span>
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-[#F4F8FC] mt-1">
            Vehicle Family Tree
          </h1>
          <p className="mt-2 text-sm text-[#B7CCE3] max-w-2xl">
            Branch from manufacturer root → verified vehicle generations → converging engine families. Every
            branch is backed by a verified archive record.
          </p>
        </div>

        {data?.summary && (
          <div className="flex flex-wrap gap-2 text-xs font-mono-telemetry">
            <span className="px-2.5 py-1.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] text-[#F4F8FC]">
              {data.summary.vehicleCount} Verified Cars
            </span>
            <span className="px-2.5 py-1.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] text-[#FFD23F]">
              {data.summary.engineCount} Engines
            </span>
            <span className="px-2.5 py-1.5 rounded-sm bg-[#0F3A66] border border-[#3D6A99] text-[#7EE2B8]">
              {data.summary.edgeCount} Verified Links
            </span>
          </div>
        )}
      </section>

      {/* Brand Tree Switcher */}
      <section
        aria-label="Select manufacturer family tree"
        className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Featured brand trees">
          <button
            type="button"
            aria-pressed={selectedMake === ''}
            onClick={() => setSelectedMake('')}
            className={`min-h-[40px] px-3 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer border transition-colors ${
              selectedMake === ''
                ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC]'
            }`}
          >
            All Connected Lineages
          </button>
          {FEATURED_FAMILIES.map((fam) => (
            <button
              key={fam.id}
              type="button"
              aria-pressed={selectedMake === fam.id}
              onClick={() => setSelectedMake(fam.id)}
              className={`min-h-[40px] px-3 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer border transition-colors ${
                selectedMake === fam.id
                  ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                  : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC]'
              }`}
            >
              {fam.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="family-tree-make"
            className="text-xs font-mono-telemetry uppercase tracking-wider text-[#B7CCE3]"
          >
            All Makes
          </label>
          <select
            id="family-tree-make"
            value={selectedMake}
            onChange={(e) => setSelectedMake(e.target.value)}
            className="min-h-[40px] px-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] text-sm text-[#F4F8FC]"
          >
            <option value="">All Connected Lineages</option>
            {(data?.makes || []).map((make) => (
              <option key={make} value={make}>
                {make}
              </option>
            ))}
          </select>
        </div>
      </section>

      {loading && (
        <p className="text-sm font-mono-telemetry text-[#B7CCE3]" role="status">
          Building hierarchical family tree...
        </p>
      )}

      {error && (
        <div className="p-4 rounded-sm border border-[#FF8A80] bg-[#0F3A66] text-sm text-[#F4F8FC]" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && treeLayout && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* True 3-Level Hierarchical Blueprint Tree */}
          <section
            aria-label="Interactive hierarchical family tree"
            className="lg:col-span-8 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry text-[#B7CCE3]">
              <span>Click any vehicle or engine node to inspect its verified provenance.</span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#FFD23F]" aria-hidden="true" /> Lineage
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#7EE2B8]" aria-hidden="true" /> Platform
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#8AB4E1]" aria-hidden="true" /> Engine
                </span>
              </div>
            </div>

            <div className="bg-[#0B2F55] border border-[#3D6A99] rounded-sm p-2 overflow-x-auto">
              <svg
                viewBox={`0 0 ${treeLayout.width} ${treeLayout.height}`}
                role="img"
                aria-label="Hierarchical engineering family tree connecting brand root, verified vehicle generations, and shared engines"
                className="w-full min-w-[660px] h-auto block"
              >
                <defs>
                  <pattern id="ft-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path
                      d="M 24 0 L 0 0 0 24"
                      fill="none"
                      stroke="#3D6A99"
                      strokeOpacity="0.16"
                      strokeWidth="0.75"
                    />
                  </pattern>
                  <marker
                    id="ft-arrow-yellow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#FFD23F" />
                  </marker>
                </defs>

                <rect
                  x="0"
                  y="0"
                  width={treeLayout.width}
                  height={treeLayout.height}
                  fill="url(#ft-grid)"
                />

                {/* Column Blueprint Headers */}
                <text x="24" y="26" fill="#B7CCE3" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.08em">
                  01 · ROOT FAMILY
                </text>
                <text x="240" y="26" fill="#FFD23F" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.08em">
                  02 · VERIFIED GENERATIONS (CHRONOLOGICAL)
                </text>
                <text x="560" y="26" fill="#7EE2B8" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.08em">
                  03 · VERIFIED ENGINES
                </text>
                <line x1="24" y1="36" x2={treeLayout.width - 24} y2="36" stroke="#3D6A99" strokeOpacity="0.45" strokeWidth="1" />

                {/* Root -> Vehicle Bezier Tree Branches */}
                {treeLayout.carItems.map((car) => {
                  const active = selectedNodeId === car.id;
                  return (
                    <path
                      key={`trunk-${car.id}`}
                      d={bezierPath(
                        treeLayout.root.x + treeLayout.root.w,
                        treeLayout.root.cy,
                        car.x,
                        car.cy
                      )}
                      fill="none"
                      stroke={active ? '#FFD23F' : '#3D6A99'}
                      strokeWidth={active ? 2.2 : 1.3}
                      strokeOpacity={active ? 1 : 0.7}
                    />
                  );
                })}

                {/* Lineage / Shared-Platform Vertical Bracket Connectors */}
                {treeLayout.lineageArcs.map(({ edge, path }) => {
                  const meta = EDGE_META[edge.type] || EDGE_META.lineage_next;
                  const active =
                    selectedNodeId === edge.source || selectedNodeId === edge.target;
                  return (
                    <path
                      key={edge.id}
                      d={path}
                      fill="none"
                      stroke={meta.stroke}
                      strokeWidth={active ? 2.4 : 1.6}
                      strokeDasharray={edge.type === 'shared_platform' ? '4 3' : undefined}
                      markerEnd={edge.type === 'lineage_next' ? 'url(#ft-arrow-yellow)' : undefined}
                      strokeOpacity={active ? 1 : 0.8}
                    />
                  );
                })}

                {/* Vehicle -> Converging Engine Bezier Branches */}
                {treeLayout.engineBranches.map(({ edge, path }) => {
                  const active =
                    selectedNodeId === edge.source || selectedNodeId === edge.target;
                  return (
                    <path
                      key={edge.id}
                      d={path}
                      fill="none"
                      stroke={active ? '#7EE2B8' : '#8AB4E1'}
                      strokeWidth={active ? 2.2 : 1.3}
                      strokeOpacity={active ? 1 : 0.65}
                    />
                  );
                })}

                {/* Col 1: Root Brand Box */}
                <g>
                  <rect
                    x={treeLayout.root.x}
                    y={treeLayout.root.y}
                    width={treeLayout.root.w}
                    height={treeLayout.root.h}
                    rx="3"
                    fill="#14477A"
                    stroke="#FFD23F"
                    strokeWidth="2"
                  />
                  <text
                    x={treeLayout.root.x + 12}
                    y={treeLayout.root.y + 26}
                    fill="#F4F8FC"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="Barlow Condensed, sans-serif"
                    letterSpacing="0.06em"
                  >
                    {treeLayout.root.label.toUpperCase()}
                  </text>
                  <text
                    x={treeLayout.root.x + 12}
                    y={treeLayout.root.y + 45}
                    fill="#FFD23F"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {treeLayout.root.sublabel}
                  </text>
                  <circle
                    cx={treeLayout.root.x + treeLayout.root.w}
                    cy={treeLayout.root.cy}
                    r="4"
                    fill="#FFD23F"
                  />
                </g>

                {/* Col 2: Uniform Chronological Vehicle Nodes */}
                {treeLayout.carItems.map((item) => {
                  const isSelected = selectedNodeId === item.id;
                  return (
                    <g
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect ${item.node.label}`}
                      onClick={() => setSelectedNodeId(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNodeId(item.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <rect
                        x={item.x}
                        y={item.y}
                        width={item.w}
                        height={item.h}
                        rx="2"
                        fill={isSelected ? '#14477A' : '#0F3A66'}
                        stroke={isSelected ? '#FFD23F' : '#3D6A99'}
                        strokeWidth={isSelected ? 2.2 : 1.2}
                      />
                      <circle cx={item.x} cy={item.cy} r="3" fill={isSelected ? '#FFD23F' : '#3D6A99'} />
                      <text
                        x={item.x + 12}
                        y={item.y + 22}
                        fill="#F4F8FC"
                        fontSize="11.5"
                        fontWeight="600"
                        fontFamily="IBM Plex Sans, sans-serif"
                      >
                        {shortModelLabel(item.node, Boolean(selectedMake))}
                      </text>
                      <text
                        x={item.x + 12}
                        y={item.y + 40}
                        fill="#FFD23F"
                        fontSize="10"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {item.node.sublabel} · {formatYears(item.node.years)}
                      </text>
                    </g>
                  );
                })}

                {/* Col 3: Converging Engine Leaf Nodes */}
                {treeLayout.engineItems.map((item) => {
                  const isSelected = selectedNodeId === item.id;
                  const isShared = item.sharedCount >= 2;
                  return (
                    <g
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect engine ${item.node.label}`}
                      onClick={() => setSelectedNodeId(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNodeId(item.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <rect
                        x={item.x}
                        y={item.y}
                        width={item.w}
                        height={item.h}
                        rx="2"
                        fill={isSelected ? '#14477A' : '#0F3A66'}
                        stroke={isSelected ? '#FFD23F' : isShared ? '#7EE2B8' : '#3D6A99'}
                        strokeWidth={isSelected ? 2.2 : isShared ? 1.8 : 1.2}
                      />
                      <circle cx={item.x} cy={item.cy} r="3" fill={isShared ? '#7EE2B8' : '#8AB4E1'} />
                      <text
                        x={item.x + 12}
                        y={item.y + 20}
                        fill="#7EE2B8"
                        fontSize="11.5"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {item.node.label}
                        {isShared ? ` (${item.sharedCount}×)` : ''}
                      </text>
                      <text
                        x={item.x + 12}
                        y={item.y + 37}
                        fill="#B7CCE3"
                        fontSize="9.5"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {item.node.displacementCc
                          ? `${item.node.displacementCc.toLocaleString('en-US')} cc`
                          : item.node.sublabel?.slice(0, 24)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </section>

          {/* Right Node Inspector */}
          <aside
            aria-label="Selected node details"
            className="lg:col-span-4 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 space-y-4"
          >
            {selectedNode ? (
              <>
                <div className="space-y-1 border-b border-[#3D6A99] pb-4">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-telemetry uppercase tracking-wider text-[#7EE2B8]">
                    {selectedNode.nodeType === 'engine' ? (
                      <>
                        <Cog className="w-3.5 h-3.5" aria-hidden="true" /> Verified Engine Node
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> Verified Vehicle Node
                      </>
                    )}
                  </span>
                  <h2 className="text-2xl font-bold uppercase text-[#F4F8FC]">
                    {selectedNode.label}
                  </h2>
                  <p className="text-xs font-mono-telemetry text-[#FFD23F]">
                    {selectedNode.sublabel}
                    {selectedNode.years ? ` · ${formatYears(selectedNode.years)}` : ''}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-mono-telemetry uppercase tracking-wider text-[#B7CCE3]">
                    Direct Verified Connections ({connectedEdges.length})
                  </p>

                  {connectedEdges.length === 0 && (
                    <p className="text-xs text-[#B7CCE3] bg-[#0B2F55] border border-[#3D6A99] rounded-sm p-3">
                      Battery-electric or standalone verified record with no linked ICE engine block.
                    </p>
                  )}

                  {connectedEdges.map((edge) => {
                    const otherId = edge.source === selectedNode.id ? edge.target : edge.source;
                    const other = nodeById.get(otherId);
                    const meta = EDGE_META[edge.type] || EDGE_META.uses_engine;
                    if (!other) return null;

                    return (
                      <div
                        key={edge.id}
                        className="p-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-mono-telemetry uppercase px-1.5 py-0.5 rounded-sm border ${meta.badgeClass}`}
                          >
                            {edge.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedNodeId(other.id)}
                            className="text-xs font-mono-telemetry text-[#FFD23F] hover:underline cursor-pointer"
                          >
                            Focus node
                          </button>
                        </div>
                        <p className="text-sm font-semibold text-[#F4F8FC]">
                          {other.label}{' '}
                          <span className="font-mono-telemetry text-xs text-[#B7CCE3]">
                            ({other.sublabel})
                          </span>
                        </p>
                        <p className="text-xs text-[#B7CCE3] leading-relaxed">{edge.evidence}</p>
                        {selectedNode.nodeType === 'vehicle' && other.nodeType === 'vehicle' && (
                          <Link
                            to={`/compare?cars=${encodeURIComponent(selectedNode.slug)},${encodeURIComponent(other.slug)}`}
                            className="inline-flex items-center gap-1.5 text-xs font-mono-telemetry text-[#7EE2B8] hover:underline pt-1"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                            Compare side-by-side
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>

                <Link
                  to={selectedNode.path}
                  className="w-full min-h-[44px] px-4 rounded-sm bg-[#14477A] border border-[#FFD23F] text-sm font-medium text-[#F4F8FC] inline-flex items-center justify-center gap-2 hover:bg-[#19548F] transition-colors"
                >
                  <span>Open full verified dossier</span>
                  <ArrowUpRight className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <p className="text-sm text-[#B7CCE3]">Select a node in the tree to inspect its provenance.</p>
            )}
          </aside>
        </div>
      )}

      {/* Shared Engine Clusters Strip */}
      {!loading && data?.sharedEngineClusters?.length > 0 && (
        <section aria-label="Shared engine families" className="space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
            <h2 className="text-xl font-bold uppercase text-[#F4F8FC]">
              Shared Engine Applications
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.sharedEngineClusters.map((cluster) => (
              <div
                key={cluster.engineCode}
                className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Link
                      to={cluster.enginePath}
                      className="font-mono-telemetry text-lg font-bold text-[#FFD23F] hover:underline"
                    >
                      {cluster.engineCode}
                    </Link>
                    <p className="text-xs text-[#B7CCE3]">{cluster.engineName}</p>
                  </div>
                  {cluster.vehicles.length >= 2 && (
                    <Link
                      to={`/compare?cars=${encodeURIComponent(cluster.vehicles[0].slug)},${encodeURIComponent(cluster.vehicles[1].slug)}`}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#7EE2B8] text-xs font-mono-telemetry text-[#7EE2B8]"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                      Compare
                    </Link>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {cluster.vehicles.map((v) => (
                    <Link
                      key={v.slug}
                      to={v.path}
                      className="px-3 py-1.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#FFD23F] text-xs text-[#F4F8FC]"
                    >
                      {v.label}{' '}
                      <span className="font-mono-telemetry text-[#FFD23F]">({v.code})</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
