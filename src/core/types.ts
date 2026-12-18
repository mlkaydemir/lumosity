export type PacketColor = 'cyan' | 'magenta' | 'amber' | 'emerald' | 'violet';

export type PacketType = 'standard' | 'malware' | 'quantum' | 'speed_boost' | 'split';

export interface Point {
  x: number;
  y: number;
}

export interface TrackSegment {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  controlPoints?: Point[]; // Bezier curve control points
  length?: number;
}

export type NodeType = 'spawn' | 'junction' | 'terminal' | 'quarantine';

export interface NetworkNode {
  id: string;
  label: string;
  x: number; // 0..100 percentage coordinates
  y: number; // 0..100 percentage coordinates
  type: NodeType;
  colorTarget?: PacketColor; // For terminals
  outgoingTrackIds: string[]; // List of tracks leaving this node
  activeTrackIndex: number; // Index in outgoingTrackIds currently selected (for junctions)
}

export interface Packet {
  id: string;
  color: PacketColor;
  secondaryColor?: PacketColor; // For dual-color split packets
  type: PacketType;
  currentTrackId: string;
  progress: number; // 0.0 to 1.0 along current track
  speed: number; // progress units per second
  createdAt: number;
  lastNodeId?: string;
  pointsValue: number;
  isSplitChild?: boolean;
}

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface GameStats {
  score: number;
  highScore: number;
  level: number;
  lives: number;
  maxLives: number;
  combo: number;
  maxCombo: number;
  multiplier: number;
  totalPackets: number;
  successPackets: number;
  failedPackets: number;
  malwareQuarantined: number;
  malwareLeaked: number;
  dualSplitsProcessed: number;
  accuracy: number; // 0..100
  avgReactionTimeMs: number;
  reactionSamples: number[];
  grade: 'S+' | 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
}

export interface GameDifficultyConfig {
  level: number;
  packetSpeed: number;
  spawnIntervalMs: number;
  activeColors: PacketColor[];
  malwareSpawnChance: number;
  quantumSpawnChance: number;
  speedBoostSpawnChance: number;
  splitSpawnChance: number;
  packetsToNextLevel: number;
}

export type GameEventType =
  | 'GAME_START'
  | 'GAME_PAUSE'
  | 'GAME_RESUME'
  | 'GAME_OVER'
  | 'PACKET_SPAWN'
  | 'PACKET_ROUTE_SWITCH'
  | 'PACKET_SUCCESS'
  | 'PACKET_FAIL'
  | 'PACKET_MALWARE_QUARANTINED'
  | 'PACKET_MALWARE_LEAKED'
  | 'PACKET_SPLIT_FISSION'
  | 'LEVEL_UP'
  | 'COMBO_STREAK'
  | 'COMBO_LOST';

export interface GameEvent {
  type: GameEventType;
  payload?: any;
  timestamp: number;
}

export type GameEventListener = (event: GameEvent) => void;
