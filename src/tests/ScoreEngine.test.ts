import { describe, it, expect, beforeEach } from 'vitest';
import { ScoreEngine } from '../core/ScoreEngine.ts';
import { Packet } from '../core/types.ts';

describe('ScoreEngine (Scoring, Multipliers, Health & Grades)', () => {
  let scoreEngine: ScoreEngine;

  const mockPacket: Packet = {
    id: 'MOCK_1',
    color: 'cyan',
    type: 'standard',
    currentTrackId: 'TR_1',
    progress: 0,
    speed: 0.25,
    createdAt: Date.now(),
    pointsValue: 100
  };

  beforeEach(() => {
    scoreEngine = new ScoreEngine(5);
  });

  it('should initialize with correct default stats', () => {
    const stats = scoreEngine.getStats();
    expect(stats.score).toBe(0);
    expect(stats.lives).toBe(5);
    expect(stats.maxLives).toBe(5);
    expect(stats.combo).toBe(0);
    expect(stats.multiplier).toBe(1.0);
    expect(stats.accuracy).toBe(100);
  });

  it('should scale multipliers based on combo milestones', () => {
    expect(scoreEngine.calculateMultiplier(0)).toBe(1.0);
    expect(scoreEngine.calculateMultiplier(4)).toBe(1.0);
    expect(scoreEngine.calculateMultiplier(5)).toBe(1.5);
    expect(scoreEngine.calculateMultiplier(9)).toBe(1.5);
    expect(scoreEngine.calculateMultiplier(10)).toBe(2.0);
    expect(scoreEngine.calculateMultiplier(20)).toBe(3.0);
    expect(scoreEngine.calculateMultiplier(30)).toBe(4.0);
  });

  it('should increment score and combo upon success', () => {
    const res = scoreEngine.handleSuccess(mockPacket);
    const stats = scoreEngine.getStats();

    expect(res.pointsAdded).toBe(100);
    expect(stats.score).toBe(100);
    expect(stats.combo).toBe(1);
    expect(stats.successPackets).toBe(1);
    expect(stats.totalPackets).toBe(1);
    expect(stats.accuracy).toBe(100);
  });

  it('should award extra life every 10 consecutive combos if damaged', () => {
    // Drop 1 life first
    scoreEngine.handleFailure(mockPacket);
    expect(scoreEngine.getStats().lives).toBe(4);

    // Score 10 consecutive successes
    let lifeAwarded = false;
    for (let i = 0; i < 10; i++) {
      const res = scoreEngine.handleSuccess(mockPacket);
      if (res.lifeAwarded) lifeAwarded = true;
    }

    expect(lifeAwarded).toBe(true);
    expect(scoreEngine.getStats().lives).toBe(5);
  });

  it('should reset combo and reduce lives upon failure', () => {
    // Get 3 combos
    scoreEngine.handleSuccess(mockPacket);
    scoreEngine.handleSuccess(mockPacket);
    scoreEngine.handleSuccess(mockPacket);
    expect(scoreEngine.getStats().combo).toBe(3);

    // Fail
    const failRes = scoreEngine.handleFailure(mockPacket);
    const stats = scoreEngine.getStats();

    expect(stats.combo).toBe(0);
    expect(stats.lives).toBe(4);
    expect(failRes.isGameOver).toBe(false);
  });

  it('should apply 2-life penalty for malware leak', () => {
    const failRes = scoreEngine.handleFailure(mockPacket, true);
    expect(scoreEngine.getStats().lives).toBe(3); // 5 - 2 = 3
    expect(failRes.livesRemaining).toBe(3);
  });

  it('should trigger game over when lives reach 0', () => {
    // 5 failures
    for (let i = 0; i < 4; i++) {
      scoreEngine.handleFailure(mockPacket);
    }
    const finalFail = scoreEngine.handleFailure(mockPacket);
    expect(scoreEngine.getStats().lives).toBe(0);
    expect(finalFail.isGameOver).toBe(true);
  });

  it('should calculate accurate reaction time averages', () => {
    scoreEngine.recordReactionTime(300);
    scoreEngine.recordReactionTime(500);
    scoreEngine.recordReactionTime(400);

    expect(scoreEngine.getStats().avgReactionTimeMs).toBe(400);
  });
});
