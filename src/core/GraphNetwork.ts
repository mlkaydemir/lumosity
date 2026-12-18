import { NetworkNode, TrackSegment, Point } from './types.ts';

export interface NetworkTopologyConfig {
  nodes: NetworkNode[];
  tracks: TrackSegment[];
}

export class GraphNetwork {
  private nodes: Map<string, NetworkNode> = new Map();
  private tracks: Map<string, TrackSegment> = new Map();

  constructor(customConfig?: NetworkTopologyConfig) {
    if (customConfig) {
      this.loadTopology(customConfig);
    } else {
      this.loadDefaultTopology();
    }
  }

  public loadTopology(config: NetworkTopologyConfig): void {
    this.nodes.clear();
    this.tracks.clear();

    for (const node of config.nodes) {
      this.nodes.set(node.id, {
        ...node,
        outgoingTrackIds: [...node.outgoingTrackIds]
      });
    }

    for (const track of config.tracks) {
      this.tracks.set(track.id, { ...track });
    }
  }

  public loadDefaultTopology(): void {
    // 1 Spawn at top, 3 Layers of junctions, 5 Bottom sinks (4 colored terminals + 1 quarantine)
    const nodes: NetworkNode[] = [
      // Top Spawn
      {
        id: 'SPAWN_1',
        label: 'CORE INGESTION',
        x: 50,
        y: 10,
        type: 'spawn',
        outgoingTrackIds: ['TR_SPAWN_J1'],
        activeTrackIndex: 0
      },

      // Layer 1 Junction
      {
        id: 'J1',
        label: 'A1',
        x: 50,
        y: 28,
        type: 'junction',
        outgoingTrackIds: ['TR_J1_J2', 'TR_J1_J3'],
        activeTrackIndex: 0
      },

      // Layer 2 Junctions
      {
        id: 'J2',
        label: 'B1',
        x: 28,
        y: 48,
        type: 'junction',
        outgoingTrackIds: ['TR_J2_J4', 'TR_J2_J5'],
        activeTrackIndex: 0
      },
      {
        id: 'J3',
        label: 'B2',
        x: 72,
        y: 48,
        type: 'junction',
        outgoingTrackIds: ['TR_J3_J5', 'TR_J3_J6'],
        activeTrackIndex: 1
      },

      // Layer 3 Junctions
      {
        id: 'J4',
        label: 'C1',
        x: 18,
        y: 70,
        type: 'junction',
        outgoingTrackIds: ['TR_J4_TCYAN', 'TR_J4_TMAGENTA'],
        activeTrackIndex: 0
      },
      {
        id: 'J5',
        label: 'C2',
        x: 50,
        y: 70,
        type: 'junction',
        outgoingTrackIds: ['TR_J5_TMAGENTA', 'TR_J5_TQUARANTINE', 'TR_J5_TEMERALD'],
        activeTrackIndex: 1
      },
      {
        id: 'J6',
        label: 'C3',
        x: 82,
        y: 70,
        type: 'junction',
        outgoingTrackIds: ['TR_J6_TEMERALD', 'TR_J6_TVIOLET'],
        activeTrackIndex: 1
      },

      // Bottom Terminals
      {
        id: 'TERM_CYAN',
        label: 'CYAN SINK',
        x: 10,
        y: 92,
        type: 'terminal',
        colorTarget: 'cyan',
        outgoingTrackIds: [],
        activeTrackIndex: 0
      },
      {
        id: 'TERM_MAGENTA',
        label: 'MAGENTA SINK',
        x: 30,
        y: 92,
        type: 'terminal',
        colorTarget: 'magenta',
        outgoingTrackIds: [],
        activeTrackIndex: 0
      },
      {
        id: 'TERM_QUARANTINE',
        label: 'FIREWALL / ISOLATION',
        x: 50,
        y: 92,
        type: 'quarantine',
        outgoingTrackIds: [],
        activeTrackIndex: 0
      },
      {
        id: 'TERM_EMERALD',
        label: 'EMERALD SINK',
        x: 70,
        y: 92,
        type: 'terminal',
        colorTarget: 'emerald',
        outgoingTrackIds: [],
        activeTrackIndex: 0
      },
      {
        id: 'TERM_VIOLET',
        label: 'VIOLET SINK',
        x: 90,
        y: 92,
        type: 'terminal',
        colorTarget: 'violet',
        outgoingTrackIds: [],
        activeTrackIndex: 0
      }
    ];

    const tracks: TrackSegment[] = [
      { id: 'TR_SPAWN_J1', fromNodeId: 'SPAWN_1', toNodeId: 'J1' },
      { id: 'TR_J1_J2', fromNodeId: 'J1', toNodeId: 'J2' },
      { id: 'TR_J1_J3', fromNodeId: 'J1', toNodeId: 'J3' },
      { id: 'TR_J2_J4', fromNodeId: 'J2', toNodeId: 'J4' },
      { id: 'TR_J2_J5', fromNodeId: 'J2', toNodeId: 'J5' },
      { id: 'TR_J3_J5', fromNodeId: 'J3', toNodeId: 'J5' },
      { id: 'TR_J3_J6', fromNodeId: 'J3', toNodeId: 'J6' },
      { id: 'TR_J4_TCYAN', fromNodeId: 'J4', toNodeId: 'TERM_CYAN' },
      { id: 'TR_J4_TMAGENTA', fromNodeId: 'J4', toNodeId: 'TERM_MAGENTA' },
      { id: 'TR_J5_TMAGENTA', fromNodeId: 'J5', toNodeId: 'TERM_MAGENTA' },
      { id: 'TR_J5_TQUARANTINE', fromNodeId: 'J5', toNodeId: 'TERM_QUARANTINE' },
      { id: 'TR_J5_TEMERALD', fromNodeId: 'J5', toNodeId: 'TERM_EMERALD' },
      { id: 'TR_J6_TEMERALD', fromNodeId: 'J6', toNodeId: 'TERM_EMERALD' },
      { id: 'TR_J6_TVIOLET', fromNodeId: 'J6', toNodeId: 'TERM_VIOLET' }
    ];

    this.loadTopology({ nodes, tracks });
  }

  public getNode(nodeId: string): NetworkNode | undefined {
    return this.nodes.get(nodeId);
  }

  public getAllNodes(): NetworkNode[] {
    return Array.from(this.nodes.values());
  }

  public getJunctionNodes(): NetworkNode[] {
    return Array.from(this.nodes.values()).filter((n) => n.type === 'junction');
  }

  public getSpawnNodes(): NetworkNode[] {
    return Array.from(this.nodes.values()).filter((n) => n.type === 'spawn');
  }

  public getTerminalNodes(): NetworkNode[] {
    return Array.from(this.nodes.values()).filter(
      (n) => n.type === 'terminal' || n.type === 'quarantine'
    );
  }

  public getTrack(trackId: string): TrackSegment | undefined {
    return this.tracks.get(trackId);
  }

  public getAllTracks(): TrackSegment[] {
    return Array.from(this.tracks.values());
  }

  /**
   * Toggles the switch at a junction node to cycle to the next available route
   */
  public toggleSwitch(nodeId: string): number {
    const node = this.nodes.get(nodeId);
    if (!node || node.type !== 'junction') {
      return -1;
    }

    if (node.outgoingTrackIds.length <= 1) {
      return 0;
    }

    node.activeTrackIndex = (node.activeTrackIndex + 1) % node.outgoingTrackIds.length;
    return node.activeTrackIndex;
  }

  /**
   * Sets explicit active route index for a node
   */
  public setSwitch(nodeId: string, index: number): boolean {
    const node = this.nodes.get(nodeId);
    if (!node || node.type !== 'junction') {
      return false;
    }
    if (index >= 0 && index < node.outgoingTrackIds.length) {
      node.activeTrackIndex = index;
      return true;
    }
    return false;
  }

  /**
   * Returns the currently active outgoing track for a node
   */
  public getActiveOutgoingTrack(nodeId: string): TrackSegment | null {
    const node = this.nodes.get(nodeId);
    if (!node || node.outgoingTrackIds.length === 0) {
      return null;
    }
    const trackId = node.outgoingTrackIds[node.activeTrackIndex] ?? node.outgoingTrackIds[0];
    return this.tracks.get(trackId) ?? null;
  }

  /**
   * Interpolate (x, y) coordinate along a track given progress (0..1)
   */
  public calculatePositionOnTrack(trackId: string, progress: number): Point | null {
    const track = this.tracks.get(trackId);
    if (!track) return null;

    const fromNode = this.nodes.get(track.fromNodeId);
    const toNode = this.nodes.get(track.toNodeId);
    if (!fromNode || !toNode) return null;

    const clampedProgress = Math.max(0, Math.min(1, progress));

    // Smooth Bezier or direct linear interpolation with slight curve for visual aesthetics
    const startX = fromNode.x;
    const startY = fromNode.y;
    const endX = toNode.x;
    const endY = toNode.y;

    // Cubic bezier control points if not provided
    const cp1x = startX;
    const cp1y = startY + (endY - startY) * 0.5;
    const cp2x = endX;
    const cp2y = startY + (endY - startY) * 0.5;

    const t = clampedProgress;
    const mt = 1 - t;

    const x = mt * mt * mt * startX + 3 * mt * mt * t * cp1x + 3 * mt * t * t * cp2x + t * t * t * endX;
    const y = mt * mt * mt * startY + 3 * mt * mt * t * cp1y + 3 * mt * t * t * cp2y + t * t * t * endY;

    return { x, y };
  }
}
