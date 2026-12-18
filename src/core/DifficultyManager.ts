import { GameDifficultyConfig, PacketColor, PacketType } from './types.ts';

export class DifficultyManager {
  private currentLevel: number = 1;
  private packetsSpawnedInCurrentLevel: number = 0;

  constructor(startingLevel: number = 1) {
    this.currentLevel = startingLevel;
  }

  public getLevel(): number {
    return this.currentLevel;
  }

  public setLevel(level: number): void {
    this.currentLevel = Math.max(1, level);
    this.packetsSpawnedInCurrentLevel = 0;
  }

  public reset(): void {
    this.currentLevel = 1;
    this.packetsSpawnedInCurrentLevel = 0;
  }

  public getCurrentConfig(): GameDifficultyConfig {
    return this.getConfigForLevel(this.currentLevel);
  }

  public getConfigForLevel(level: number): GameDifficultyConfig {
    if (level === 1) {
      return {
        level: 1,
        packetSpeed: 0.22,
        spawnIntervalMs: 3400,
        activeColors: ['cyan', 'magenta'],
        malwareSpawnChance: 0.0,
        quantumSpawnChance: 0.08,
        speedBoostSpawnChance: 0.0,
        splitSpawnChance: 0.15, // Introduce split early for fun!
        packetsToNextLevel: 8
      };
    } else if (level === 2) {
      return {
        level: 2,
        packetSpeed: 0.25,
        spawnIntervalMs: 2900,
        activeColors: ['cyan', 'magenta', 'emerald'],
        malwareSpawnChance: 0.0,
        quantumSpawnChance: 0.1,
        speedBoostSpawnChance: 0.08,
        splitSpawnChance: 0.18,
        packetsToNextLevel: 12
      };
    } else if (level === 3) {
      return {
        level: 3,
        packetSpeed: 0.28,
        spawnIntervalMs: 2500,
        activeColors: ['cyan', 'magenta', 'emerald', 'violet'],
        malwareSpawnChance: 0.15,
        quantumSpawnChance: 0.1,
        speedBoostSpawnChance: 0.1,
        splitSpawnChance: 0.2,
        packetsToNextLevel: 15
      };
    } else if (level === 4) {
      return {
        level: 4,
        packetSpeed: 0.32,
        spawnIntervalMs: 2200,
        activeColors: ['cyan', 'magenta', 'emerald', 'violet'],
        malwareSpawnChance: 0.20,
        quantumSpawnChance: 0.12,
        speedBoostSpawnChance: 0.12,
        splitSpawnChance: 0.22,
        packetsToNextLevel: 20
      };
    } else {
      const scaleFactor = Math.min(10, level);
      return {
        level,
        packetSpeed: Math.min(0.48, 0.32 + (scaleFactor - 4) * 0.025),
        spawnIntervalMs: Math.max(1200, 2200 - (scaleFactor - 4) * 150),
        activeColors: ['cyan', 'magenta', 'emerald', 'violet'],
        malwareSpawnChance: Math.min(0.30, 0.20 + (scaleFactor - 4) * 0.02),
        quantumSpawnChance: 0.12,
        speedBoostSpawnChance: 0.15,
        splitSpawnChance: 0.25,
        packetsToNextLevel: 20 + (scaleFactor - 4) * 5
      };
    }
  }

  public registerPacketSpawn(): { isLevelUp: boolean; newLevel: number } {
    this.packetsSpawnedInCurrentLevel++;
    const config = this.getCurrentConfig();

    if (this.packetsSpawnedInCurrentLevel >= config.packetsToNextLevel) {
      this.currentLevel++;
      this.packetsSpawnedInCurrentLevel = 0;
      return { isLevelUp: true, newLevel: this.currentLevel };
    }

    return { isLevelUp: false, newLevel: this.currentLevel };
  }

  public pickNextColor(config?: GameDifficultyConfig, rng: () => number = Math.random): PacketColor {
    const activeConfig = config ?? this.getCurrentConfig();
    const colors = activeConfig.activeColors;
    const index = Math.floor(rng() * colors.length);
    return colors[index] ?? 'cyan';
  }

  public pickSecondaryColor(primaryColor: PacketColor, config?: GameDifficultyConfig, rng: () => number = Math.random): PacketColor {
    const activeConfig = config ?? this.getCurrentConfig();
    const otherColors = activeConfig.activeColors.filter(c => c !== primaryColor);
    if (otherColors.length === 0) return 'magenta';
    const index = Math.floor(rng() * otherColors.length);
    return otherColors[index] ?? 'magenta';
  }

  public pickNextType(config?: GameDifficultyConfig, rng: () => number = Math.random): PacketType {
    const activeConfig = config ?? this.getCurrentConfig();
    const roll = rng();

    let threshold = 0;
    threshold += activeConfig.malwareSpawnChance;
    if (roll < threshold) return 'malware';

    threshold += activeConfig.quantumSpawnChance;
    if (roll < threshold) return 'quantum';

    threshold += activeConfig.speedBoostSpawnChance;
    if (roll < threshold) return 'speed_boost';

    threshold += activeConfig.splitSpawnChance;
    if (roll < threshold) return 'split';

    return 'standard';
  }
}
