import {
  GameStatus,
  GameStats,
  GameEvent,
  GameEventListener,
  NetworkNode,
  TrackSegment,
  Packet
} from './types.ts';
import { GraphNetwork } from './GraphNetwork.ts';
import { PacketManager, PacketArrivalResult } from './PacketManager.ts';
import { ScoreEngine } from './ScoreEngine.ts';
import { DifficultyManager } from './DifficultyManager.ts';
import { AudioManager } from './AudioManager.ts';

export class GameEngine {
  private graph: GraphNetwork;
  private packetManager: PacketManager;
  private scoreEngine: ScoreEngine;
  private difficultyManager: DifficultyManager;
  private audioManager: AudioManager;

  private status: GameStatus = 'IDLE';
  private listeners: Set<GameEventListener> = new Set();

  private spawnTimerMs: number = 0;
  private lastTickTimestamp: number = 0;
  private animationFrameId: number | null = null;

  constructor() {
    this.graph = new GraphNetwork();
    this.packetManager = new PacketManager(this.graph);
    this.scoreEngine = new ScoreEngine(5);
    this.difficultyManager = new DifficultyManager(1);
    this.audioManager = new AudioManager();
  }

  public getStatus(): GameStatus {
    return this.status;
  }

  public getGraph(): GraphNetwork {
    return this.graph;
  }

  public getPacketManager(): PacketManager {
    return this.packetManager;
  }

  public getScoreEngine(): ScoreEngine {
    return this.scoreEngine;
  }

  public getDifficultyManager(): DifficultyManager {
    return this.difficultyManager;
  }

  public getAudioManager(): AudioManager {
    return this.audioManager;
  }

  public getStats(): Readonly<GameStats> {
    return this.scoreEngine.getStats();
  }

  public subscribe(listener: GameEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public emit(type: GameEvent['type'], payload?: any): void {
    const event: GameEvent = {
      type,
      payload,
      timestamp: Date.now()
    };
    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (err) {
        console.error('Error in game event listener:', err);
      }
    });
  }

  public start(): void {
    if (this.status === 'PLAYING') return;

    this.scoreEngine.reset(5);
    this.difficultyManager.reset();
    this.packetManager.clear();
    this.graph.loadDefaultTopology();
    this.spawnTimerMs = 800;
    this.status = 'PLAYING';
    this.lastTickTimestamp = (typeof performance !== 'undefined') ? performance.now() : Date.now();

    this.emit('GAME_START');
    this.startLoop();
  }

  public pause(): void {
    if (this.status !== 'PLAYING') return;
    this.status = 'PAUSED';
    if (this.animationFrameId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.emit('GAME_PAUSE');
  }

  public resume(): void {
    if (this.status !== 'PAUSED') return;
    this.status = 'PLAYING';
    this.lastTickTimestamp = (typeof performance !== 'undefined') ? performance.now() : Date.now();
    this.emit('GAME_RESUME');
    this.startLoop();
  }

  public restart(): void {
    this.pause();
    this.start();
  }

  public toggleJunctionSwitch(nodeId: string, userActionTimeMs?: number): boolean {
    if (this.status !== 'PLAYING') return false;

    const newIndex = this.graph.toggleSwitch(nodeId);
    if (newIndex >= 0) {
      this.audioManager.playSwitchClick();
      this.emit('PACKET_ROUTE_SWITCH', { nodeId, newIndex });

      if (userActionTimeMs !== undefined) {
        this.scoreEngine.recordReactionTime(userActionTimeMs);
      }
      return true;
    }
    return false;
  }

  public tick(deltaTimeSec: number): void {
    if (this.status !== 'PLAYING') return;

    // 1. Handle packet spawning
    const currentConfig = this.difficultyManager.getCurrentConfig();
    this.spawnTimerMs += deltaTimeSec * 1000;

    if (this.spawnTimerMs >= currentConfig.spawnIntervalMs) {
      this.spawnTimerMs = 0;
      this.triggerSpawn();
    }

    // 2. Update packet positions and process arrivals / fissions
    const { arrivals, fissions } = this.packetManager.update(deltaTimeSec);

    for (const fission of fissions) {
      this.audioManager.playFissionSplit();
      this.emit('PACKET_SPLIT_FISSION', fission);
    }

    for (const arrival of arrivals) {
      this.processArrival(arrival);
    }
  }

  public triggerSpawn(): Packet | null {
    const config = this.difficultyManager.getCurrentConfig();
    const color = this.difficultyManager.pickNextColor(config);
    const type = this.difficultyManager.pickNextType(config);
    const secondaryColor = type === 'split' ? this.difficultyManager.pickSecondaryColor(color, config) : undefined;

    const packet = this.packetManager.spawnPacket({
      color,
      secondaryColor,
      type,
      speed: config.packetSpeed
    });

    if (packet) {
      const { isLevelUp, newLevel } = this.difficultyManager.registerPacketSpawn();
      if (isLevelUp) {
        this.scoreEngine.setLevel(newLevel);
        this.audioManager.playLevelUp();
        this.emit('LEVEL_UP', { level: newLevel });
      }

      this.emit('PACKET_SPAWN', { packet });
    }

    return packet;
  }

  private processArrival(arrival: PacketArrivalResult): void {
    const { packet, terminalNode, isSuccess, isMalwareQuarantined, isMalwareLeaked } = arrival;

    if (isSuccess) {
      const { pointsAdded, lifeAwarded } = this.scoreEngine.handleSuccess(packet, isMalwareQuarantined);
      
      if (isMalwareQuarantined) {
        this.audioManager.playQuarantineSuccess();
        this.emit('PACKET_MALWARE_QUARANTINED', { packet, terminalNode, pointsAdded });
      } else {
        this.audioManager.playSuccessChime(this.scoreEngine.getStats().multiplier);
        this.emit('PACKET_SUCCESS', { packet, terminalNode, pointsAdded, lifeAwarded });
      }

      const combo = this.scoreEngine.getStats().combo;
      if (combo > 1 && combo % 5 === 0) {
        this.emit('COMBO_STREAK', { combo, multiplier: this.scoreEngine.getStats().multiplier });
      }
    } else {
      const { livesRemaining, isGameOver } = this.scoreEngine.handleFailure(packet, isMalwareLeaked);
      this.audioManager.playErrorBuzz();

      if (isMalwareLeaked) {
        this.emit('PACKET_MALWARE_LEAKED', { packet, terminalNode, livesRemaining });
      } else {
        this.emit('PACKET_FAIL', { packet, terminalNode, livesRemaining });
      }

      this.emit('COMBO_LOST');

      if (isGameOver) {
        this.triggerGameOver();
      }
    }
  }

  public triggerGameOver(): void {
    this.status = 'GAME_OVER';
    if (this.animationFrameId !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.audioManager.playGameOver();
    this.emit('GAME_OVER', { stats: this.scoreEngine.getStats() });
  }

  private startLoop(): void {
    if (typeof requestAnimationFrame === 'undefined') {
      return;
    }

    const loop = (timestamp: number) => {
      if (this.status !== 'PLAYING') return;

      const deltaMs = timestamp - this.lastTickTimestamp;
      this.lastTickTimestamp = timestamp;

      const deltaTimeSec = Math.min(0.1, Math.max(0.001, deltaMs / 1000));
      this.tick(deltaTimeSec);

      this.animationFrameId = requestAnimationFrame(loop);
    };

    this.animationFrameId = requestAnimationFrame(loop);
  }
}
