import { describe, it, expect, beforeEach } from 'vitest';
import { GraphNetwork } from '../core/GraphNetwork.ts';

describe('GraphNetwork (Topology & Switch Logic)', () => {
  let graph: GraphNetwork;

  beforeEach(() => {
    graph = new GraphNetwork();
  });

  it('should initialize default topology with nodes and tracks', () => {
    const nodes = graph.getAllNodes();
    const tracks = graph.getAllTracks();

    expect(nodes.length).toBeGreaterThan(0);
    expect(tracks.length).toBeGreaterThan(0);

    const spawns = graph.getSpawnNodes();
    expect(spawns.length).toBe(1);
    expect(spawns[0].id).toBe('SPAWN_1');

    const junctions = graph.getJunctionNodes();
    expect(junctions.length).toBe(6); // J1 to J6

    const terminals = graph.getTerminalNodes();
    expect(terminals.length).toBe(5); // 4 color terminals + 1 quarantine
  });

  it('should toggle switch on junction node cycling through outgoing tracks', () => {
    const j1 = graph.getNode('J1');
    expect(j1).toBeDefined();
    expect(j1?.activeTrackIndex).toBe(0);

    // First toggle -> switch to index 1
    const idx1 = graph.toggleSwitch('J1');
    expect(idx1).toBe(1);
    expect(graph.getNode('J1')?.activeTrackIndex).toBe(1);

    // Second toggle -> cycles back to index 0 (since J1 has 2 outgoing tracks)
    const idx2 = graph.toggleSwitch('J1');
    expect(idx2).toBe(0);
    expect(graph.getNode('J1')?.activeTrackIndex).toBe(0);
  });

  it('should return active outgoing track correctly', () => {
    graph.setSwitch('J1', 0);
    const track0 = graph.getActiveOutgoingTrack('J1');
    expect(track0?.id).toBe('TR_J1_J2');

    graph.setSwitch('J1', 1);
    const track1 = graph.getActiveOutgoingTrack('J1');
    expect(track1?.id).toBe('TR_J1_J3');
  });

  it('should reject invalid node IDs or out-of-bounds switch indices', () => {
    expect(graph.toggleSwitch('NON_EXISTENT_NODE')).toBe(-1);
    expect(graph.setSwitch('J1', 999)).toBe(false);
    expect(graph.setSwitch('J1', -1)).toBe(false);
  });

  it('should calculate interpolated position along a track (Progress 0 to 1)', () => {
    const posStart = graph.calculatePositionOnTrack('TR_SPAWN_J1', 0);
    const posMid = graph.calculatePositionOnTrack('TR_SPAWN_J1', 0.5);
    const posEnd = graph.calculatePositionOnTrack('TR_SPAWN_J1', 1);

    expect(posStart).not.toBeNull();
    expect(posMid).not.toBeNull();
    expect(posEnd).not.toBeNull();

    // From SPAWN_1 (50, 10) to J1 (50, 28)
    expect(posStart?.x).toBeCloseTo(50, 1);
    expect(posStart?.y).toBeCloseTo(10, 1);
    expect(posEnd?.x).toBeCloseTo(50, 1);
    expect(posEnd?.y).toBeCloseTo(28, 1);
    expect(posMid!.y).toBeGreaterThan(posStart!.y);
    expect(posMid!.y).toBeLessThan(posEnd!.y);
  });
});
