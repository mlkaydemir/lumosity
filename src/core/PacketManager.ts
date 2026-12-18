import { Packet, PacketColor, PacketType, NetworkNode } from './types.ts';
import { GraphNetwork } from './GraphNetwork.ts';

export interface PacketArrivalResult {
  packet: Packet;
  terminalNode: NetworkNode;
  isSuccess: boolean;
  isMalwareQuarantined: boolean;
  isMalwareLeaked: boolean;
}

export interface FissionSplitResult {
  parentPacket: Packet;
  junctionNode: NetworkNode;
  childPackets: Packet[];
}

export class PacketManager {
  private packets: Packet[] = [];
  private graph: GraphNetwork;
  private idCounter: number = 0;

  constructor(graph: GraphNetwork) {
    this.graph = graph;
  }

  public getPackets(): ReadonlyArray<Packet> {
    return this.packets;
  }

  public getPacketCount(): number {
    return this.packets.length;
  }

  public clear(): void {
    this.packets = [];
  }

  /**
   * Spawns a new packet at the designated spawn node
   */
  public spawnPacket(options: {
    color: PacketColor;
    secondaryColor?: PacketColor;
    type?: PacketType;
    speed?: number;
    spawnNodeId?: string;
    pointsValue?: number;
  }): Packet | null {
    const spawnNodes = this.graph.getSpawnNodes();
    const spawnNode = options.spawnNodeId
      ? this.graph.getNode(options.spawnNodeId)
      : spawnNodes[0];

    if (!spawnNode || spawnNode.type !== 'spawn') {
      return null;
    }

    const initialTrack = this.graph.getActiveOutgoingTrack(spawnNode.id);
    if (!initialTrack) {
      return null;
    }

    this.idCounter++;
    const packetType = options.type || 'standard';
    let baseSpeed = options.speed ?? 0.25;

    if (packetType === 'speed_boost') {
      baseSpeed *= 1.4;
    }

    const packet: Packet = {
      id: `PKT_${this.idCounter}_${Date.now()}`,
      color: options.color,
      secondaryColor: options.secondaryColor,
      type: packetType,
      currentTrackId: initialTrack.id,
      progress: 0,
      speed: baseSpeed,
      createdAt: Date.now(),
      lastNodeId: spawnNode.id,
      pointsValue: options.pointsValue ?? 100
    };

    this.packets.push(packet);
    return packet;
  }

  /**
   * Updates all packets by deltaTime.
   * Returns arrivals at terminals and any fission split events that occurred.
   */
  public update(deltaTimeSec: number): { arrivals: PacketArrivalResult[]; fissions: FissionSplitResult[] } {
    const arrivals: PacketArrivalResult[] = [];
    const fissions: FissionSplitResult[] = [];
    const remainingPackets: Packet[] = [];

    for (const packet of this.packets) {
      packet.progress += packet.speed * deltaTimeSec;

      if (packet.progress >= 1.0) {
        const currentTrack = this.graph.getTrack(packet.currentTrackId);
        if (!currentTrack) continue;

        const targetNode = this.graph.getNode(currentTrack.toNodeId);
        if (!targetNode) continue;

        if (targetNode.type === 'junction') {
          // Check for Dual-Color Split / Fission
          if (packet.type === 'split' && targetNode.outgoingTrackIds.length >= 2) {
            const child1 = this.createChildPacket(packet.color, targetNode.outgoingTrackIds[0], targetNode.id, packet.speed);
            const child2 = this.createChildPacket(packet.secondaryColor || 'magenta', targetNode.outgoingTrackIds[1], targetNode.id, packet.speed);

            remainingPackets.push(child1, child2);
            fissions.push({
              parentPacket: packet,
              junctionNode: targetNode,
              childPackets: [child1, child2]
            });
          } else {
            // Standard single packet route transition
            const nextTrack = this.graph.getActiveOutgoingTrack(targetNode.id);
            if (nextTrack) {
              const excess = packet.progress - 1.0;
              packet.currentTrackId = nextTrack.id;
              packet.progress = excess;
              packet.lastNodeId = targetNode.id;
              remainingPackets.push(packet);
            }
          }
        } else if (targetNode.type === 'terminal' || targetNode.type === 'quarantine') {
          const arrival = this.evaluateArrival(packet, targetNode);
          arrivals.push(arrival);
        }
      } else {
        remainingPackets.push(packet);
      }
    }

    this.packets = remainingPackets;
    return { arrivals, fissions };
  }

  private createChildPacket(color: PacketColor, trackId: string, fromNodeId: string, speed: number): Packet {
    this.idCounter++;
    return {
      id: `CHILD_${this.idCounter}_${Date.now()}`,
      color,
      type: 'standard',
      currentTrackId: trackId,
      progress: 0.02,
      speed: speed * 1.05, // Child packets travel slightly more energetic
      createdAt: Date.now(),
      lastNodeId: fromNodeId,
      pointsValue: 125,
      isSplitChild: true
    };
  }

  /**
   * Evaluates correctness of a packet landing in a given terminal
   */
  public evaluateArrival(packet: Packet, terminal: NetworkNode): PacketArrivalResult {
    // Quarantine sink check
    if (terminal.type === 'quarantine') {
      if (packet.type === 'malware') {
        return {
          packet,
          terminalNode: terminal,
          isSuccess: true,
          isMalwareQuarantined: true,
          isMalwareLeaked: false
        };
      } else {
        return {
          packet,
          terminalNode: terminal,
          isSuccess: false,
          isMalwareQuarantined: false,
          isMalwareLeaked: false
        };
      }
    }

    // Standard Terminal check
    if (packet.type === 'malware') {
      return {
        packet,
        terminalNode: terminal,
        isSuccess: false,
        isMalwareQuarantined: false,
        isMalwareLeaked: true
      };
    }

    if (packet.type === 'quantum') {
      return {
        packet,
        terminalNode: terminal,
        isSuccess: true,
        isMalwareQuarantined: false,
        isMalwareLeaked: false
      };
    }

    // Standard color match
    const isSuccess = packet.color === terminal.colorTarget;
    return {
      packet,
      terminalNode: terminal,
      isSuccess,
      isMalwareQuarantined: false,
      isMalwareLeaked: false
    };
  }
}
