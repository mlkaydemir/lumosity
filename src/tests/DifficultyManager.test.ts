import { describe, it, expect, beforeEach } from 'vitest';
import { DifficultyManager } from '../core/DifficultyManager.ts';

describe('DifficultyManager (Levels & Dynamic Scaling)', () => {
  let dm: DifficultyManager;

  beforeEach(() => {
    dm = new DifficultyManager(1);
  });

  it('should initialize at level 1 with baseline parameters', () => {
    expect(dm.getLevel()).toBe(1);
    const config = dm.getCurrentConfig();
    expect(config.level).toBe(1);
    expect(config.activeColors).toEqual(['cyan', 'magenta']);
    expect(config.malwareSpawnChance).toBe(0.0);
    expect(config.packetSpeed).toBe(0.22);
  });

  it('should progress to level 2 after designated packet spawns', () => {
    const l1Config = dm.getCurrentConfig();
    const needed = l1Config.packetsToNextLevel;

    for (let i = 0; i < needed - 1; i++) {
      const res = dm.registerPacketSpawn();
      expect(res.isLevelUp).toBe(false);
      expect(res.newLevel).toBe(1);
    }

    // Last spawn triggers level-up
    const lastRes = dm.registerPacketSpawn();
    expect(lastRes.isLevelUp).toBe(true);
    expect(lastRes.newLevel).toBe(2);
    expect(dm.getLevel()).toBe(2);
  });

  it('should introduce malware and more colors at level 3+', () => {
    dm.setLevel(3);
    const l3Config = dm.getCurrentConfig();
    expect(l3Config.activeColors.length).toBe(4);
    expect(l3Config.malwareSpawnChance).toBeGreaterThan(0);
    expect(l3Config.packetSpeed).toBeGreaterThan(0.25);
  });

  it('should deterministically sample colors and packet types using mock RNG', () => {
    const config = dm.getConfigForLevel(1); // active: ['cyan', 'magenta']

    // RNG returning 0 -> index 0 (cyan)
    expect(dm.pickNextColor(config, () => 0.1)).toBe('cyan');

    // RNG returning 0.99 -> index 1 (magenta)
    expect(dm.pickNextColor(config, () => 0.99)).toBe('magenta');

    // Level 3 with malware
    const l3Config = dm.getConfigForLevel(3);
    // RNG < malware chance (0.15) -> malware
    expect(dm.pickNextType(l3Config, () => 0.05)).toBe('malware');
    // Higher RNG -> standard
    expect(dm.pickNextType(l3Config, () => 0.8)).toBe('standard');
  });
});
