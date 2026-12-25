import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Cog,
  GitBranch,
  Layers,
  MoveHorizontal,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getFamilyTree } from '../api/client.js';
import SelectMenu from '../components/SelectMenu.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

const EDGE_META = {
  lineage_next: {
    label: 'Generation Lineage',
    shortLabel: 'Lineage',
    stroke: '#FF3B30',
    badgeClass: 'border-bp-gold/60 bg-bp-gold/10 text-bp-gold',
  },
  shared_platform: {
    label: 'Shared Platform',
    shortLabel: 'Platform',
    stroke: '#22D3EE',
    badgeClass: 'border-bp-mint/60 bg-bp-mint/10 text-bp-mint',
  },
  uses_engine: {
    label: 'Verified Engine',
    shortLabel: 'Engine',
    stroke: '#64748B',
    badgeClass: 'border-bp-line-control bg-bp-panel-elevated text-bp-ink',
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

function getEdgeDirectionLabel(edge, selectedNode) {
  if (edge.type === 'lineage_next') {
    return edge.source === selectedNode.id ? 'Successor →' : '← Predecessor';
  }
  if (edge.type === 'shared_platform') {
    return 'Shared Platform';
  }
  if (edge.type === 'uses_engine') {
    return selectedNode.nodeType === 'vehicle' ? 'Uses Engine' : 'Powers Vehicle';
  }
  return edge.label || 'Verified Link';
}

function FamilyTreeSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse" aria-busy="true" aria-label="Loading family tree">
      <div className="lg:col-span-8 bg-bp-panel border border-bp-line rounded-sm p-4 space-y-3">
        <div className="h-5 w-64 bg-bp-panel-elevated rounded-sm" />
        <div className="h-96 w-full bg-bp-ground border border-bp-line rounded-sm" />
      </div>
      <div className="lg:col-span-4 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4">
        <div className="space-y-2 border-b border-bp-line pb-4">
          <div className="h-4 w-32 bg-bp-panel-elevated rounded-sm" />
          <div className="h-7 w-48 bg-bp-panel-elevated rounded-sm" />
          <div className="h-4 w-40 bg-bp-panel-elevated rounded-sm" />
        </div>
        <div className="space-y-2.5">
          <div className="h-24 w-full bg-bp-ground border border-bp-line rounded-sm" />
          <div className="h-24 w-full bg-bp-ground border border-bp-line rounded-sm" />
        </div>
        <div className="h-11 w-full bg-bp-panel-elevated rounded-sm" />
      </div>
    </div>
  );
}

export default function FamilyTreePage() {
  usePageMeta({
    title: 'Engineering Family Tree — ChassisCode',
    description:
      'Explore verified lineage between automakers, chronological vehicle generations, shared platforms, and engine codes.',
    canonicalPath: '/family-tree',
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const hasMakeParam = searchParams.has('make');
  const selectedMake = hasMakeParam ? searchParams.get('make') || '' : 'Toyota';
  const nodeParam = searchParams.get('node') || '';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [selectedNodeId, setSelectedNodeId] = useState(nodeParam);
  const [focusedNodeId, setFocusedNodeId] = useState('');
  const [treeQuery, setTreeQuery] = useState('');
  const [visibleEdges, setVisibleEdges] = useState({
    lineage_next: true,
    shared_platform: true,
    uses_engine: true,
  });

  useEffect(() => {
    document.title = selectedMake
      ? `${selectedMake} Family Tree — ChassisCode`
      : 'Family Tree — ChassisCode';
  }, [selectedMake]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getFamilyTree(selectedMake)
      .then((payload) => {
        if (!active) return;
        setData(payload);
        const nodes = payload.nodes || [];
        const matchedFromParam = nodeParam
          ? nodes.find(
              (n) =>
                n.id === nodeParam ||
                n.id === `car:${nodeParam}` ||
                n.id === `engine:${nodeParam}` ||
                n.slug === nodeParam
            )
          : null;
        const firstCar = nodes.find((n) => n.nodeType === 'vehicle');
        setSelectedNodeId(matchedFromParam?.id || firstCar?.id || nodes[0]?.id || '');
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
  }, [selectedMake, retryCount]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync external URL ?node= changes when data is already loaded
  useEffect(() => {
    if (!data?.nodes || !nodeParam) return;
    const match = data.nodes.find(
      (n) =>
        n.id === nodeParam ||
        n.id === `car:${nodeParam}` ||
        n.id === `engine:${nodeParam}` ||
        n.slug === nodeParam
    );
    if (match && match.id !== selectedNodeId) {
      setSelectedNodeId(match.id);
    }
  }, [nodeParam, data]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSelectMake(nextMake) {
    const nextParams = new URLSearchParams();
    nextParams.set('make', nextMake);
    setSearchParams(nextParams);
    setTreeQuery('');
  }

  function handleSelectNode(nextNodeId) {
    setSelectedNodeId(nextNodeId);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('make', selectedMake);
    if (nextNodeId) {
      nextParams.set('node', nextNodeId);
    } else {
      nextParams.delete('node');
    }
    setSearchParams(nextParams, { replace: true });
  }

  function toggleEdgeType(type) {
    setVisibleEdges((prev) => ({ ...prev, [type]: !prev[type] }));
  }

  const nodeById = useMemo(() => {
    const map = new Map();
    for (const n of data?.nodes || []) map.set(n.id, n);
    return map;
  }, [data]);

  /**
   * Builds a 3-column hierarchical Blueprint Engineering Tree with a dedicated,
   * non-overlapping interval-packed lane for lineage & platform brackets.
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

    const engineEdges = visibleEdges.uses_engine
      ? allEdges.filter((e) => e.type === 'uses_engine' && displayVehicleIds.has(e.source))
      : [];

    const carToCarEdges = allEdges.filter(
      (e) =>
        e.type !== 'uses_engine' &&
        Boolean(visibleEdges[e.type]) &&
        displayVehicleIds.has(e.source) &&
        displayVehicleIds.has(e.target)
    );

    const rowPitch = 74;
    const padTop = 58;
    const padBottom = 38;
    const height = Math.max(300, padTop + Math.max(displayVehicles.length, 1) * rowPitch + padBottom);

    // Pre-assign non-overlapping vertical lanes for car-to-car brackets
    const vehicleRowIndex = new Map(displayVehicles.map((v, idx) => [v.id, idx]));
    const rawBracketSpecs = carToCarEdges
      .map((edge) => {
        const iFrom = vehicleRowIndex.get(edge.source);
        const iTo = vehicleRowIndex.get(edge.target);
        if (iFrom === undefined || iTo === undefined) return null;
        return {
          edge,
          minIdx: Math.min(iFrom, iTo),
          maxIdx: Math.max(iFrom, iTo),
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.minIdx - b.minIdx || a.maxIdx - b.maxIdx);

    const laneEnds = [];
    const bracketAssignments = rawBracketSpecs.map((spec) => {
      let lane = laneEnds.findIndex((endIdx) => endIdx < spec.minIdx);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(spec.maxIdx);
      } else {
        laneEnds[lane] = spec.maxIdx;
      }
      return { ...spec, lane };
    });

    const laneCount = laneEnds.length;
    const laneStep = 14;
    const bracketLaneWidth = laneCount > 0 ? laneCount * laneStep + 16 : 0;

    // Column coordinates (dynamically widened when multiple non-overlapping bracket lanes exist)
    const rootX = 24;
    const rootW = 148;
    const rootH = 62;

    const carX = 236 + bracketLaneWidth;
    const carW = 236;
    const carH = 54;

    const engX = carX + carW + 84;
    const engW = 206;
    const engH = 50;
    const width = Math.max(790, engX + engW + 24);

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

    // Column 3: Converging Engine Nodes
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

    // Non-overlapping car-to-car lineage/platform brackets in dedicated gutter lane
    const lineageArcs = bracketAssignments
      .map(({ edge, lane }) => {
        const from = carPositions.get(edge.source);
        const to = carPositions.get(edge.target);
        if (!from || !to) return null;
        const gutterX = carX - 16 - lane * laneStep;
        const fromOffset = from.cy < to.cy ? 10 : -10;
        const toOffset = from.cy < to.cy ? -10 : 10;
        return {
          edge,
          from,
          to,
          path: `M ${from.x} ${from.cy + fromOffset} H ${gutterX} V ${to.cy + toOffset} H ${to.x}`,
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
      carX,
      engX,
      root,
      carItems,
      engineItems,
      lineageArcs,
      engineBranches,
    };
  }, [data, selectedMake, visibleEdges]);

  const normalizedQuery = treeQuery.trim().toLowerCase();
  const matchedNodeIds = useMemo(() => {
    if (!normalizedQuery || !treeLayout) return null;
    const set = new Set();
    for (const item of treeLayout.carItems) {
      const hay = `${item.node.label || ''} ${item.node.sublabel || ''} ${item.node.slug || ''}`.toLowerCase();
      if (hay.includes(normalizedQuery)) set.add(item.id);
    }
    for (const item of treeLayout.engineItems) {
      const hay = `${item.node.label || ''} ${item.node.sublabel || ''}`.toLowerCase();
      if (hay.includes(normalizedQuery)) set.add(item.id);
    }
    return set;
  }, [normalizedQuery, treeLayout]);

  const selectedNode = nodeById.get(selectedNodeId) || null;
  const connectedEdges = useMemo(() => {
    if (!selectedNodeId || !data?.edges) return [];
    return data.edges.filter((e) => e.source === selectedNodeId || e.target === selectedNodeId);
  }, [selectedNodeId, data]);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <section className="border-b border-bp-line pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold inline-flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Evidence-Based Engineering Tree</span>
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-bp-ink mt-1">
            Vehicle Family Tree
          </h1>
          <p className="mt-2 text-sm text-bp-muted max-w-2xl">
            Branch from manufacturer root → verified vehicle generations → converging engine families. Every
            branch is backed by a verified archive record.
          </p>
        </div>

        {data?.summary && (
          <div className="flex flex-wrap gap-2 text-xs font-mono-telemetry">
            <span className="px-2.5 py-1.5 rounded-sm bg-bp-panel border border-bp-line text-bp-ink">
              {data.summary.vehicleCount} Verified Cars
            </span>
            <span className="px-2.5 py-1.5 rounded-sm bg-bp-panel border border-bp-line text-bp-gold">
              {data.summary.engineCount} Engines
            </span>
            <span className="px-2.5 py-1.5 rounded-sm bg-bp-panel border border-bp-line text-bp-mint">
              {data.summary.edgeCount} Verified Links
            </span>
          </div>
        )}
      </section>

      {/* Brand Tree Switcher */}
      <section
        aria-label="Select manufacturer family tree"
        className="bg-bp-panel border border-bp-line rounded-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Featured brand trees">
          <button
            type="button"
            aria-pressed={selectedMake === ''}
            onClick={() => handleSelectMake('')}
            className={`min-h-[44px] px-3 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer border transition-colors ${FOCUS_RING} ${
              selectedMake === ''
                ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink'
            }`}
          >
            All Connected Lineages
          </button>
          {FEATURED_FAMILIES.map((fam) => (
            <button
              key={fam.id}
              type="button"
              aria-pressed={selectedMake === fam.id}
              onClick={() => handleSelectMake(fam.id)}
              className={`min-h-[44px] px-3 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer border transition-colors ${FOCUS_RING} ${
                selectedMake === fam.id
                  ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                  : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink'
              }`}
            >
              {fam.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0 lg:self-start">
          <label
            htmlFor="family-tree-make"
            className="text-xs font-mono-telemetry uppercase tracking-wider text-bp-muted whitespace-nowrap"
          >
            All Makes
          </label>
          <SelectMenu
            id="family-tree-make"
            value={selectedMake}
            onChange={(val) => handleSelectMake(val)}
            menuAlign="right"
            className="min-w-[190px]"
            options={[
              { value: '', label: 'All Connected Lineages' },
              ...(data?.makes || []).map((make) => ({ value: make, label: make })),
            ]}
          />
        </div>
      </section>

      {loading && <FamilyTreeSkeleton />}

      {error && (
        <div
          className="p-4 rounded-sm border border-[#FF8A80] bg-bp-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          role="alert"
        >
          <p className="text-sm text-bp-ink">{error}</p>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer shrink-0 ${FOCUS_RING}`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!loading && !error && treeLayout && treeLayout.carItems.length === 0 && (
        <div className="bg-bp-panel border border-bp-line rounded-sm p-8 text-center space-y-3">
          <p className="text-xl font-display font-bold uppercase text-bp-ink">
            No linked vehicles found for {selectedMake || 'this selection'}
          </p>
          <p className="text-sm text-bp-muted max-w-lg mx-auto">
            This manufacturer currently has no verified generation or engine links in the family tree.
          </p>
          {selectedMake && (
            <button
              type="button"
              onClick={() => handleSelectMake('')}
              className={`min-h-[44px] px-4 rounded-sm bg-bp-panel-elevated border border-bp-gold text-xs font-mono-telemetry uppercase tracking-wider text-bp-gold cursor-pointer ${FOCUS_RING}`}
            >
              View All Connected Lineages
            </button>
          )}
        </div>
      )}

      {!loading && !error && treeLayout && treeLayout.carItems.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* True 3-Level Hierarchical Blueprint Tree */}
          <section
            aria-label="Interactive hierarchical family tree"
            className="lg:col-span-8 bg-bp-panel border border-bp-line rounded-sm p-4 space-y-3"
          >
            {/* Tree Controls: In-tree search + Edge-type filter toggles */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xs">
                <label htmlFor="family-tree-search" className="sr-only">
                  Highlight nodes in tree
                </label>
                <Search
                  className="w-4 h-4 text-bp-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="family-tree-search"
                  type="text"
                  value={treeQuery}
                  onChange={(e) => setTreeQuery(e.target.value)}
                  placeholder="Highlight vehicle or engine..."
                  className={`w-full min-h-[44px] pl-9 pr-11 bg-bp-ground border border-bp-line-control rounded-sm text-xs text-bp-ink placeholder:text-bp-muted/70 ${FOCUS_RING}`}
                />
                {treeQuery && (
                  <button
                    type="button"
                    onClick={() => setTreeQuery('')}
                    aria-label="Clear tree search"
                    className={`absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-bp-muted hover:text-bp-ink cursor-pointer rounded-sm ${FOCUS_RING}`}
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Toggle link types">
                {(['lineage_next', 'shared_platform', 'uses_engine']).map((edgeType) => {
                  const meta = EDGE_META[edgeType];
                  const active = visibleEdges[edgeType];
                  return (
                    <button
                      key={edgeType}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleEdgeType(edgeType)}
                      className={`inline-flex items-center gap-2 min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${FOCUS_RING} ${
                        active
                          ? 'bg-bp-panel-elevated border-bp-line-control text-bp-ink'
                          : 'bg-bp-ground border-bp-line text-bp-muted opacity-60 hover:opacity-100'
                      }`}
                    >
                      <span
                        className="w-3 h-0.5 shrink-0"
                        style={{ backgroundColor: meta.stroke }}
                        aria-hidden="true"
                      />
                      <span>{meta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {matchedNodeIds && (
              <p className="text-xs font-mono-telemetry text-bp-gold" role="status" aria-live="polite">
                {matchedNodeIds.size === 0
                  ? `No nodes match "${treeQuery}".`
                  : `${matchedNodeIds.size} matching ${matchedNodeIds.size === 1 ? 'node' : 'nodes'} highlighted.`}
              </p>
            )}

            {/* Mobile horizontal scroll hint */}
            <p className="md:hidden inline-flex items-center gap-1.5 text-[11px] font-mono-telemetry text-bp-muted">
              <MoveHorizontal className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
              <span>Scroll horizontally to inspect all 3 engineering columns</span>
            </p>

            <div
              role="region"
              aria-label="Interactive hierarchical engineering family tree diagram"
              className="bg-bp-ground border border-bp-line rounded-sm p-2 overflow-x-auto"
            >
              <svg
                viewBox={`0 0 ${treeLayout.width} ${treeLayout.height}`}
                aria-label="Hierarchical engineering family tree connecting brand root, verified vehicle generations, and shared engines"
                className="w-full min-w-[660px] h-auto block"
              >
                <defs>
                  <pattern id="ft-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path
                      d="M 24 0 L 0 0 0 24"
                      fill="none"
                      stroke="#2E3444"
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
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#FF3B30" />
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
                <text x="24" y="26" fill="#9CA6BA" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.08em">
                  01 · ROOT FAMILY
                </text>
                <text x={treeLayout.carX} y="26" fill="#FF3B30" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.08em">
                  02 · VERIFIED GENERATIONS (CHRONOLOGICAL)
                </text>
                <text x={treeLayout.engX} y="26" fill="#22D3EE" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.08em">
                  03 · VERIFIED ENGINES
                </text>
                <line x1="24" y1="36" x2={treeLayout.width - 24} y2="36" stroke="#2E3444" strokeOpacity="0.45" strokeWidth="1" />

                {/* Root -> Vehicle Bezier Tree Branches */}
                {treeLayout.carItems.map((car) => {
                  const active = selectedNodeId === car.id;
                  const dimmed = matchedNodeIds && !matchedNodeIds.has(car.id);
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
                      stroke={active ? '#FF3B30' : '#2E3444'}
                      strokeWidth={active ? 2.2 : 1.3}
                      strokeOpacity={dimmed ? 0.2 : active ? 1 : 0.7}
                    />
                  );
                })}

                {/* Dedicated Non-Overlapping Lineage / Shared-Platform Bracket Connectors */}
                {treeLayout.lineageArcs.map(({ edge, path }) => {
                  const meta = EDGE_META[edge.type] || EDGE_META.lineage_next;
                  const active =
                    selectedNodeId === edge.source || selectedNodeId === edge.target;
                  const dimmed =
                    matchedNodeIds &&
                    !matchedNodeIds.has(edge.source) &&
                    !matchedNodeIds.has(edge.target);
                  return (
                    <path
                      key={edge.id}
                      d={path}
                      fill="none"
                      stroke={meta.stroke}
                      strokeWidth={active ? 2.4 : 1.6}
                      strokeDasharray={edge.type === 'shared_platform' ? '4 3' : undefined}
                      markerEnd={edge.type === 'lineage_next' ? 'url(#ft-arrow-yellow)' : undefined}
                      strokeOpacity={dimmed ? 0.2 : active ? 1 : 0.85}
                    />
                  );
                })}

                {/* Vehicle -> Converging Engine Bezier Branches */}
                {treeLayout.engineBranches.map(({ edge, path }) => {
                  const active =
                    selectedNodeId === edge.source || selectedNodeId === edge.target;
                  const dimmed =
                    matchedNodeIds &&
                    !matchedNodeIds.has(edge.source) &&
                    !matchedNodeIds.has(edge.target);
                  return (
                    <path
                      key={edge.id}
                      d={path}
                      fill="none"
                      stroke={active ? '#22D3EE' : '#64748B'}
                      strokeWidth={active ? 2.2 : 1.3}
                      strokeOpacity={dimmed ? 0.2 : active ? 1 : 0.65}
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
                    fill="#1A1E28"
                    stroke="#FF3B30"
                    strokeWidth="2"
                  />
                  <text
                    x={treeLayout.root.x + 12}
                    y={treeLayout.root.y + 26}
                    fill="#F5F7FA"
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
                    fill="#FF3B30"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {treeLayout.root.sublabel}
                  </text>
                  <circle
                    cx={treeLayout.root.x + treeLayout.root.w}
                    cy={treeLayout.root.cy}
                    r="4"
                    fill="#FF3B30"
                  />
                </g>

                {/* Col 2: Uniform Chronological Vehicle Nodes */}
                {treeLayout.carItems.map((item) => {
                  const isSelected = selectedNodeId === item.id;
                  const isFocused = focusedNodeId === item.id;
                  const isMatch = matchedNodeIds ? matchedNodeIds.has(item.id) : false;
                  const dimmed = matchedNodeIds && !isMatch;
                  return (
                    <g
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={`Inspect ${item.node.label}${item.node.sublabel ? ` (${item.node.sublabel})` : ''}`}
                      onClick={() => handleSelectNode(item.id)}
                      onFocus={() => setFocusedNodeId(item.id)}
                      onBlur={() => setFocusedNodeId((cur) => (cur === item.id ? '' : cur))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectNode(item.id);
                        }
                      }}
                      opacity={dimmed ? 0.28 : 1}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-bp-gold"
                    >
                      <title>
                        {item.node.label}
                        {item.node.sublabel ? ` (${item.node.sublabel})` : ''}
                        {item.node.years ? ` · ${formatYears(item.node.years)}` : ''}
                      </title>
                      {isFocused && (
                        <rect
                          x={item.x - 4}
                          y={item.y - 4}
                          width={item.w + 8}
                          height={item.h + 8}
                          rx="4"
                          fill="none"
                          stroke="#FF3B30"
                          strokeWidth="2.5"
                          strokeDasharray="4 2"
                        />
                      )}
                      <rect
                        x={item.x}
                        y={item.y}
                        width={item.w}
                        height={item.h}
                        rx="2"
                        fill={isSelected ? '#1A1E28' : '#12141A'}
                        stroke={isSelected || isMatch ? '#FF3B30' : '#525C70'}
                        strokeWidth={isSelected || isMatch ? 2.2 : 1.2}
                      />
                      <circle cx={item.x} cy={item.cy} r="3" fill={isSelected ? '#FF3B30' : '#525C70'} />
                      <text
                        x={item.x + 12}
                        y={item.y + 22}
                        fill="#F5F7FA"
                        fontSize="11.5"
                        fontWeight="600"
                        fontFamily="IBM Plex Sans, sans-serif"
                      >
                        {shortModelLabel(item.node, Boolean(selectedMake))}
                      </text>
                      <text
                        x={item.x + 12}
                        y={item.y + 40}
                        fill="#FF3B30"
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
                  const isFocused = focusedNodeId === item.id;
                  const isMatch = matchedNodeIds ? matchedNodeIds.has(item.id) : false;
                  const dimmed = matchedNodeIds && !isMatch;
                  const isShared = item.sharedCount >= 2;
                  return (
                    <g
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={`Inspect engine ${item.node.label}`}
                      onClick={() => handleSelectNode(item.id)}
                      onFocus={() => setFocusedNodeId(item.id)}
                      onBlur={() => setFocusedNodeId((cur) => (cur === item.id ? '' : cur))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectNode(item.id);
                        }
                      }}
                      opacity={dimmed ? 0.28 : 1}
                      className="cursor-pointer focus-visible:outline-2 focus-visible:outline-bp-gold"
                    >
                      <title>
                        {item.node.label}
                        {item.node.sublabel ? ` — ${item.node.sublabel}` : ''}
                      </title>
                      {isFocused && (
                        <rect
                          x={item.x - 4}
                          y={item.y - 4}
                          width={item.w + 8}
                          height={item.h + 8}
                          rx="4"
                          fill="none"
                          stroke="#FF3B30"
                          strokeWidth="2.5"
                          strokeDasharray="4 2"
                        />
                      )}
                      <rect
                        x={item.x}
                        y={item.y}
                        width={item.w}
                        height={item.h}
                        rx="2"
                        fill={isSelected ? '#1A1E28' : '#12141A'}
                        stroke={isSelected || isMatch ? '#FF3B30' : isShared ? '#22D3EE' : '#525C70'}
                        strokeWidth={isSelected || isMatch ? 2.2 : isShared ? 1.8 : 1.2}
                      />
                      <circle cx={item.x} cy={item.cy} r="3" fill={isShared ? '#22D3EE' : '#64748B'} />
                      <text
                        x={item.x + 12}
                        y={item.y + 20}
                        fill="#22D3EE"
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
                        fill="#9CA6BA"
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
            className="lg:col-span-4 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4"
          >
            {selectedNode ? (
              <>
                <div className="space-y-1 border-b border-bp-line pb-4">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-mint">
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
                  <h2 className="text-2xl font-bold uppercase text-bp-ink">
                    {selectedNode.label}
                  </h2>
                  <p className="text-xs font-mono-telemetry text-bp-gold">
                    {selectedNode.sublabel}
                    {selectedNode.years ? ` · ${formatYears(selectedNode.years)}` : ''}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted">
                    Direct Verified Connections ({connectedEdges.length})
                  </p>

                  {connectedEdges.length === 0 && (
                    <p className="text-xs text-bp-muted bg-bp-ground border border-bp-line rounded-sm p-3">
                      Battery-electric or standalone verified record with no linked ICE engine block.
                    </p>
                  )}

                  {connectedEdges.map((edge) => {
                    const otherId = edge.source === selectedNode.id ? edge.target : edge.source;
                    const other = nodeById.get(otherId);
                    const meta = EDGE_META[edge.type] || EDGE_META.uses_engine;
                    if (!other) return null;

                    const directionLabel = getEdgeDirectionLabel(edge, selectedNode);

                    return (
                      <div
                        key={edge.id}
                        className="p-3 rounded-sm bg-bp-ground border border-bp-line space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-mono-telemetry uppercase px-1.5 py-0.5 rounded-sm border ${meta.badgeClass}`}
                          >
                            {directionLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSelectNode(other.id)}
                            className={`min-h-[44px] px-2 text-xs font-mono-telemetry text-bp-gold hover:underline cursor-pointer rounded-sm ${FOCUS_RING}`}
                          >
                            Focus node
                          </button>
                        </div>
                        <p className="text-sm font-semibold text-bp-ink">
                          {other.label}{' '}
                          <span className="font-mono-telemetry text-xs text-bp-muted">
                            ({other.sublabel})
                          </span>
                        </p>
                        <p className="text-xs text-bp-muted leading-relaxed">{edge.evidence}</p>
                        {selectedNode.nodeType === 'vehicle' && other.nodeType === 'vehicle' && (
                          <Link
                            to={`/compare?cars=${encodeURIComponent(selectedNode.slug)},${encodeURIComponent(other.slug)}`}
                            className={`inline-flex items-center gap-1.5 min-h-[44px] text-xs font-mono-telemetry text-bp-mint hover:underline rounded-sm ${FOCUS_RING}`}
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
                  className={`w-full min-h-[44px] px-4 rounded-sm bg-bp-panel-elevated border border-bp-gold text-sm font-medium text-bp-ink inline-flex items-center justify-center gap-2 hover:bg-[#19548F] transition-colors ${FOCUS_RING}`}
                >
                  <span>Open full verified dossier</span>
                  <ArrowUpRight className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <p className="text-sm text-bp-muted">Select a node in the tree to inspect its provenance.</p>
            )}
          </aside>
        </div>
      )}

      {/* Shared Engine Clusters Strip */}
      {!loading && data?.sharedEngineClusters?.length > 0 && (
        <section aria-label="Shared engine families" className="space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-bp-gold" aria-hidden="true" />
            <h2 className="text-xl font-bold uppercase text-bp-ink">
              Shared Engine Applications
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.sharedEngineClusters.map((cluster) => (
              <div
                key={cluster.engineCode}
                className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Link
                      to={cluster.enginePath}
                      className={`font-mono-telemetry text-lg font-bold text-bp-gold hover:underline rounded-sm ${FOCUS_RING}`}
                    >
                      {cluster.engineCode}
                    </Link>
                    <p className="text-xs text-bp-muted">{cluster.engineName}</p>
                  </div>
                  {cluster.vehicles.length >= 2 && (
                    <Link
                      to={`/compare?cars=${encodeURIComponent(cluster.vehicles[0].slug)},${encodeURIComponent(cluster.vehicles[1].slug)}`}
                      className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-mint text-xs font-mono-telemetry text-bp-mint ${FOCUS_RING}`}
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
                      className={`inline-flex items-center min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs text-bp-ink ${FOCUS_RING}`}
                    >
                      <span>
                        {v.label}{' '}
                        <span className="font-mono-telemetry text-bp-gold">({v.code})</span>
                      </span>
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
