import { describe, it, expect, beforeEach } from 'vitest';
import { GameEngine } from '../core/GameEngine.ts';

describe('GameEngine (Lifecycle, State Machine & Event Bus)', () => {
  let engine: GameEngine;

  beforeEach(() => {
    engine = new GameEngine();
  });

  it('should start in IDLE state', () => {
    expect(engine.getStatus()).toBe('IDLE');
  });

  it('should transition between PLAYING, PAUSED, and RESUMED states', () => {
    const events: string[] = [];
    engine.subscribe((e) => events.push(e.type));

    engine.start();
    expect(engine.getStatus()).toBe('PLAYING');
    expect(events).toContain('GAME_START');

    engine.pause();
    expect(engine.getStatus()).toBe('PAUSED');
    expect(events).toContain('GAME_PAUSE');

    engine.resume();
    expect(engine.getStatus()).toBe('PLAYING');
    expect(events).toContain('GAME_RESUME');
  });

  it('should allow junction toggling while PLAYING and reject when PAUSED or IDLE', () => {
    expect(engine.toggleJunctionSwitch('J1')).toBe(false); // IDLE

    engine.start();
    expect(engine.toggleJunctionSwitch('J1')).toBe(true);

    engine.pause();
    expect(engine.toggleJunctionSwitch('J1')).toBe(false);
  });

  it('should trigger packet spawning and emit PACKET_SPAWN event', () => {
    let spawnEventReceived = false;
    engine.subscribe((e) => {
      if (e.type === 'PACKET_SPAWN') spawnEventReceived = true;
    });

    engine.start();
    const packet = engine.triggerSpawn();

    expect(packet).not.toBeNull();
    expect(spawnEventReceived).toBe(true);
    expect(engine.getPacketManager().getPacketCount()).toBe(1);
  });

  it('should end the game when lives deplete to 0', () => {
    let gameOverFired = false;
    engine.subscribe((e) => {
      if (e.type === 'GAME_OVER') gameOverFired = true;
    });

    engine.start();

    // Force 5 failures
    for (let i = 0; i < 5; i++) {
      const pkt = engine.triggerSpawn()!;
      // Misroute into wrong terminal
      const wrongTerminal = engine.getGraph().getNode('TERM_MAGENTA')!;
      pkt.color = 'cyan';
      const arrival = engine.getPacketManager().evaluateArrival(pkt, wrongTerminal);
      (engine as any).processArrival(arrival);
    }

    expect(engine.getStatus()).toBe('GAME_OVER');
    expect(gameOverFired).toBe(true);
  });
});
