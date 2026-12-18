import { GameStats, Packet } from './types.ts';

export class ScoreEngine {
  private stats: GameStats;

  constructor(initialLives: number = 5) {
    this.stats = this.createInitialStats(initialLives);
    this.loadHighScore();
  }

  private createInitialStats(initialLives: number = 5): GameStats {
    return {
      score: 0,
      highScore: 0,
      level: 1,
      lives: initialLives,
      maxLives: initialLives,
      combo: 0,
      maxCombo: 0,
      multiplier: 1.0,
      totalPackets: 0,
      successPackets: 0,
      failedPackets: 0,
      malwareQuarantined: 0,
      malwareLeaked: 0,
      dualSplitsProcessed: 0,
      accuracy: 100,
      avgReactionTimeMs: 0,
      reactionSamples: [],
      grade: 'C'
    };
  }

  public reset(initialLives: number = 5): void {
    const prevHighScore = this.stats.highScore;
    this.stats = this.createInitialStats(initialLives);
    this.stats.highScore = prevHighScore;
  }

  public getStats(): Readonly<GameStats> {
    return this.stats;
  }

  public setLevel(level: number): void {
    this.stats.level = level;
  }

  public calculateMultiplier(combo: number): number {
    if (combo >= 30) return 4.0;
    if (combo >= 20) return 3.0;
    if (combo >= 10) return 2.0;
    if (combo >= 5) return 1.5;
    return 1.0;
  }

  public recordReactionTime(timeMs: number): void {
    if (timeMs <= 0 || timeMs > 10000) return;
    this.stats.reactionSamples.push(timeMs);
    // Keep last 50 samples
    if (this.stats.reactionSamples.length > 50) {
      this.stats.reactionSamples.shift();
    }
    const sum = this.stats.reactionSamples.reduce((a, b) => a + b, 0);
    this.stats.avgReactionTimeMs = Math.round(sum / this.stats.reactionSamples.length);
  }

  public handleSuccess(packet: Packet, isQuarantine: boolean = false): { pointsAdded: number; lifeAwarded: boolean } {
    this.stats.totalPackets++;
    this.stats.successPackets++;
    this.stats.combo++;
    if (this.stats.combo > this.stats.maxCombo) {
      this.stats.maxCombo = this.stats.combo;
    }

    if (isQuarantine) {
      this.stats.malwareQuarantined++;
    }

    this.stats.multiplier = this.calculateMultiplier(this.stats.combo);

    let basePoints = packet.pointsValue;
    if (packet.type === 'malware') {
      basePoints = 250;
    } else if (packet.type === 'quantum') {
      basePoints = 150;
    } else if (packet.type === 'speed_boost') {
      basePoints = 200;
    }

    const pointsAdded = Math.round(basePoints * this.stats.multiplier * (1 + (this.stats.level - 1) * 0.15));
    this.stats.score += pointsAdded;

    if (this.stats.score > this.stats.highScore) {
      this.stats.highScore = this.stats.score;
      this.saveHighScore();
    }

    // Reward extra life on every 10 consecutive combos if below maxLives
    let lifeAwarded = false;
    if (this.stats.combo > 0 && this.stats.combo % 10 === 0 && this.stats.lives < this.stats.maxLives) {
      this.stats.lives++;
      lifeAwarded = true;
    }

    this.updateAccuracyAndGrade();
    return { pointsAdded, lifeAwarded };
  }

  public handleFailure(_packet: Packet, isMalwareLeaked: boolean = false): { livesRemaining: number; isGameOver: boolean } {
    this.stats.totalPackets++;
    this.stats.failedPackets++;
    this.stats.combo = 0;
    this.stats.multiplier = 1.0;

    if (isMalwareLeaked) {
      this.stats.malwareLeaked++;
    }

    // Malware leak loses 2 lives, standard mismatch loses 1
    const penalty = isMalwareLeaked ? 2 : 1;
    this.stats.lives = Math.max(0, this.stats.lives - penalty);

    this.updateAccuracyAndGrade();

    return {
      livesRemaining: this.stats.lives,
      isGameOver: this.stats.lives <= 0
    };
  }

  private updateAccuracyAndGrade(): void {
    if (this.stats.totalPackets === 0) {
      this.stats.accuracy = 100;
      this.stats.grade = 'C';
      return;
    }

    this.stats.accuracy = Math.round((this.stats.successPackets / this.stats.totalPackets) * 100);

    const { score, accuracy } = this.stats;
    if (score >= 6000 && accuracy >= 95) {
      this.stats.grade = 'S+';
    } else if (score >= 4000 && accuracy >= 90) {
      this.stats.grade = 'S';
    } else if (score >= 2800 && accuracy >= 80) {
      this.stats.grade = 'A';
    } else if (score >= 1800 && accuracy >= 70) {
      this.stats.grade = 'B';
    } else if (score >= 900 && accuracy >= 60) {
      this.stats.grade = 'C';
    } else if (score >= 350) {
      this.stats.grade = 'D';
    } else {
      this.stats.grade = 'F';
    }
  }

  private loadHighScore(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('cyber_router_high_score');
        if (stored) {
          this.stats.highScore = parseInt(stored, 10) || 0;
        }
      }
    } catch {
      // Ignore in non-browser environments
    }
  }

  private saveHighScore(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('cyber_router_high_score', this.stats.highScore.toString());
      }
    } catch {
      // Ignore in non-browser environments
    }
  }
}
