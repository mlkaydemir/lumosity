import { describe, it, expect } from 'vitest';
import { GameEngine } from '../core/GameEngine.ts';

describe('End-to-End Simulation Integration Test', () => {
  it('should route a cyan packet through multiple junction switches to cyan terminal', () => {
    const engine = new GameEngine();
    engine.start();

    // 1. Manually configure junction switches to guide packet toward TERM_CYAN:
    // Route: SPAWN_1 -> J1 (switch to TR_J1_J2, idx 0) -> J2 (switch to TR_J2_J4, idx 0) -> J4 (switch to TR_J4_TCYAN, idx 0) -> TERM_CYAN
    const graph = engine.getGraph();
    graph.setSwitch('J1', 0);
    graph.setSwitch('J2', 0);
    graph.setSwitch('J4', 0);

    // 2. Spawn a CYAN packet
    const pm = engine.getPacketManager();
    const packet = pm.spawnPacket({ color: 'cyan', speed: 1.0 })!; // 1.0 progress/sec
    expect(packet.currentTrackId).toBe('TR_SPAWN_J1');

    // 3. Step 1: Traverse TR_SPAWN_J1 -> Reaches J1
    engine.tick(1.05);
    expect(packet.currentTrackId).toBe('TR_J1_J2');

    // 4. Step 2: Traverse TR_J1_J2 -> Reaches J2
    engine.tick(1.05);
    expect(packet.currentTrackId).toBe('TR_J2_J4');

    // 5. Step 3: Traverse TR_J2_J4 -> Reaches J4
    engine.tick(1.05);
    expect(packet.currentTrackId).toBe('TR_J4_TCYAN');

    // 6. Step 4: Traverse TR_J4_TCYAN -> Lands in TERM_CYAN!
    engine.tick(1.05);

    // 7. Verify result
    const stats = engine.getStats();
    expect(stats.successPackets).toBe(1);
    expect(stats.failedPackets).toBe(0);
    expect(stats.score).toBeGreaterThan(0);
    expect(stats.combo).toBe(1);
  });
});
