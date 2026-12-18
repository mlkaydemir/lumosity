import { describe, it, expect, beforeEach } from 'vitest';
import { GraphNetwork } from '../core/GraphNetwork.ts';
import { PacketManager } from '../core/PacketManager.ts';

describe('PacketManager (Packet Movement & Collision/Arrival/Split)', () => {
  let graph: GraphNetwork;
  let pm: PacketManager;

  beforeEach(() => {
    graph = new GraphNetwork();
    pm = new PacketManager(graph);
  });

  it('should spawn packets with correct default values on spawn node', () => {
    const packet = pm.spawnPacket({ color: 'cyan' });
    expect(packet).not.toBeNull();
    expect(packet?.color).toBe('cyan');
    expect(packet?.type).toBe('standard');
    expect(packet?.currentTrackId).toBe('TR_SPAWN_J1');
    expect(packet?.progress).toBe(0);
    expect(pm.getPacketCount()).toBe(1);
  });

  it('should advance packet progress during update', () => {
    const packet = pm.spawnPacket({ color: 'magenta', speed: 0.5 });
    expect(packet).not.toBeNull();

    const { arrivals } = pm.update(1.0);
    expect(arrivals.length).toBe(0);
    expect(pm.getPackets()[0].progress).toBeCloseTo(0.5, 2);
  });

  it('should transition packet across junction onto active outgoing track', () => {
    graph.setSwitch('J1', 1);

    const packet = pm.spawnPacket({ color: 'cyan', speed: 1.0 });
    expect(packet?.currentTrackId).toBe('TR_SPAWN_J1');

    pm.update(1.1);

    const activePackets = pm.getPackets();
    expect(activePackets.length).toBe(1);
    expect(activePackets[0].currentTrackId).toBe('TR_J1_J3');
    expect(activePackets[0].progress).toBeCloseTo(0.1, 2);
  });

  it('should split dual-color split packets into 2 child packets upon reaching a junction', () => {
    // Spawn a dual-color split packet (Cyan / Magenta)
    const splitPacket = pm.spawnPacket({
      color: 'cyan',
      secondaryColor: 'magenta',
      type: 'split',
      speed: 1.0
    });

    expect(splitPacket).not.toBeNull();
    expect(splitPacket?.type).toBe('split');
    expect(pm.getPacketCount()).toBe(1);

    // Update by 1.1s so it reaches J1 (which has 2 outgoing branches: TR_J1_J2 and TR_J1_J3)
    const { fissions } = pm.update(1.1);

    expect(fissions.length).toBe(1);
    expect(fissions[0].junctionNode.id).toBe('J1');
    expect(fissions[0].childPackets.length).toBe(2);

    // Verify child 1 and child 2 properties
    const [c1, c2] = fissions[0].childPackets;
    expect(c1.color).toBe('cyan');
    expect(c1.currentTrackId).toBe('TR_J1_J2');
    expect(c1.isSplitChild).toBe(true);

    expect(c2.color).toBe('magenta');
    expect(c2.currentTrackId).toBe('TR_J1_J3');
    expect(c2.isSplitChild).toBe(true);

    // Total active packets in network should now be 2
    expect(pm.getPacketCount()).toBe(2);
  });

  it('should evaluate matching terminal arrival as success', () => {
    const cyanTerminal = graph.getNode('TERM_CYAN')!;
    const testPacket = pm.spawnPacket({ color: 'cyan' })!;

    const result = pm.evaluateArrival(testPacket, cyanTerminal);
    expect(result.isSuccess).toBe(true);
    expect(result.isMalwareQuarantined).toBe(false);
    expect(result.isMalwareLeaked).toBe(false);
  });

  it('should evaluate mismatched terminal arrival as failure', () => {
    const magentaTerminal = graph.getNode('TERM_MAGENTA')!;
    const testPacket = pm.spawnPacket({ color: 'cyan' })!;

    const result = pm.evaluateArrival(testPacket, magentaTerminal);
    expect(result.isSuccess).toBe(false);
    expect(result.isMalwareLeaked).toBe(false);
  });

  it('should properly isolate malware in quarantine terminal', () => {
    const quarantineTerminal = graph.getNode('TERM_QUARANTINE')!;
    const malwarePacket = pm.spawnPacket({ color: 'cyan', type: 'malware' })!;

    const result = pm.evaluateArrival(malwarePacket, quarantineTerminal);
    expect(result.isSuccess).toBe(true);
    expect(result.isMalwareQuarantined).toBe(true);
    expect(result.isMalwareLeaked).toBe(false);
  });

  it('should detect malware leaking into a standard terminal as leak failure', () => {
    const standardTerminal = graph.getNode('TERM_CYAN')!;
    const malwarePacket = pm.spawnPacket({ color: 'cyan', type: 'malware' })!;

    const result = pm.evaluateArrival(malwarePacket, standardTerminal);
    expect(result.isSuccess).toBe(false);
    expect(result.isMalwareLeaked).toBe(true);
  });

  it('should allow quantum wildcard packet to succeed on any colored terminal', () => {
    const emeraldTerminal = graph.getNode('TERM_EMERALD')!;
    const quantumPacket = pm.spawnPacket({ color: 'cyan', type: 'quantum' })!;

    const result = pm.evaluateArrival(quantumPacket, emeraldTerminal);
    expect(result.isSuccess).toBe(true);
  });
});
