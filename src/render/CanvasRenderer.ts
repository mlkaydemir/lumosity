import { GraphNetwork } from '../core/GraphNetwork.ts';
import { PacketManager } from '../core/PacketManager.ts';
import { Packet, PacketColor, NetworkNode } from '../core/types.ts';

interface VisualParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface CyberFogParticle {
  x: number;
  y: number;
  vx: number;
  radius: number;
  alpha: number;
}

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private graph: GraphNetwork;
  private packetManager: PacketManager;

  private particles: VisualParticle[] = [];
  private floatingTexts: FloatingText[] = [];
  private fogParticles: CyberFogParticle[] = [];

  private pulsePhase: number = 0;
  private trackFlowOffset: number = 0;
  private vortexAngle: number = 0;
  private reactorAngle: number = 0;

  private nodeHitboxes: Map<string, { x: number; y: number; radius: number }> = new Map();

  private colorMap: Record<PacketColor, { primary: string; glow: string; dark: string; deep: string }> = {
    cyan: { primary: '#00f0ff', glow: 'rgba(0, 240, 255, 0.75)', dark: '#004754', deep: '#001a20' },
    magenta: { primary: '#ff007f', glow: 'rgba(255, 0, 127, 0.75)', dark: '#5c002e', deep: '#240012' },
    amber: { primary: '#ffb703', glow: 'rgba(255, 183, 3, 0.75)', dark: '#5c4200', deep: '#261b00' },
    emerald: { primary: '#00f59b', glow: 'rgba(0, 245, 155, 0.75)', dark: '#005933', deep: '#002414' },
    violet: { primary: '#a855f7', glow: 'rgba(168, 85, 247, 0.75)', dark: '#481970', deep: '#1c072e' }
  };

  constructor(canvas: HTMLCanvasElement, graph: GraphNetwork, packetManager: PacketManager) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context not supported');
    }
    this.ctx = ctx;
    this.graph = graph;
    this.packetManager = packetManager;
    this.initCyberFog();
    this.setupResizeHandler();
  }

  private initCyberFog(): void {
    this.fogParticles = [];
    for (let i = 0; i < 30; i++) {
      this.fogParticles.push({
        x: Math.random() * 1200,
        y: Math.random() * 800,
        vx: (Math.random() - 0.5) * 0.4,
        radius: Math.random() * 120 + 80,
        alpha: Math.random() * 0.04 + 0.015
      });
    }
  }

  private setupResizeHandler(): void {
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.resetTransform?.();
    this.ctx.scale(dpr, dpr);
  }

  public getCanvasWidth(): number {
    return this.canvas.getBoundingClientRect().width;
  }

  public getCanvasHeight(): number {
    return this.canvas.getBoundingClientRect().height;
  }

  public getNodeAtPoint(clientX: number, clientY: number): string | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    for (const [nodeId, box] of this.nodeHitboxes.entries()) {
      const dist = Math.hypot(x - box.x, y - box.y);
      if (dist <= box.radius * 1.35) {
        return nodeId;
      }
    }
    return null;
  }

  public spawnSparks(xPercent: number, yPercent: number, colorHex: string, count: number = 24): void {
    const w = this.getCanvasWidth();
    const h = this.getCanvasHeight();
    const px = (xPercent / 100) * w;
    const py = (yPercent / 100) * h;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5 + 2;
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colorHex,
        size: Math.random() * 4 + 1.5,
        alpha: 1.0,
        life: 0,
        maxLife: Math.random() * 30 + 20
      });
    }
  }

  public addFloatingText(xPercent: number, yPercent: number, text: string, color: string): void {
    const w = this.getCanvasWidth();
    const h = this.getCanvasHeight();
    this.floatingTexts.push({
      x: (xPercent / 100) * w,
      y: (yPercent / 100) * h,
      text,
      color,
      alpha: 1.0,
      life: 0,
      maxLife: 45
    });
  }

  public render(): void {
    const w = this.getCanvasWidth();
    const h = this.getCanvasHeight();
    if (w <= 0 || h <= 0) return;

    this.pulsePhase += 0.04;
    this.trackFlowOffset = (this.trackFlowOffset + 2.2) % 40;
    this.vortexAngle += 0.005;
    this.reactorAngle += 0.025;

    this.ctx.clearRect(0, 0, w, h);

    // 1. Render Deep Background (Composite Panel + Vortex + Circular Grid + Cyber-Fog)
    this.renderDeepAtmosphere(w, h);

    // 2. Render Fiber Optic Conduit Tracks
    this.renderTracks(w, h);

    // 3. Render Nodes (Reactor Spawn, Glass-Dome Junctions, Industrial Terminals)
    this.renderNodes(w, h);

    // 4. Render Active Data Packets (Including Dual Split & Children)
    this.renderPackets(w, h);

    // 5. Render Particles & Floating Popups
    this.renderParticlesAndTexts();
  }

  private renderDeepAtmosphere(w: number, h: number): void {
    const cx = w * 0.5;
    const cy = h * 0.45;

    this.ctx.save();

    this.ctx.fillStyle = '#05070d';
    this.ctx.fillRect(0, 0, w, h);

    // Vortex
    this.ctx.save();
    this.ctx.translate(cx, cy);
    this.ctx.rotate(this.vortexAngle);

    const vortexGrad = this.ctx.createRadialGradient(0, 0, 10, 0, 0, Math.min(w, h) * 0.55);
    vortexGrad.addColorStop(0, 'rgba(255, 0, 127, 0.07)');
    vortexGrad.addColorStop(0.4, 'rgba(0, 240, 255, 0.05)');
    vortexGrad.addColorStop(0.8, 'rgba(168, 85, 247, 0.03)');
    vortexGrad.addColorStop(1, 'transparent');

    this.ctx.fillStyle = vortexGrad;
    this.ctx.beginPath();
    this.ctx.arc(0, 0, Math.min(w, h) * 0.55, 0, Math.PI * 2);
    this.ctx.fill();

    for (let arm = 0; arm < 3; arm++) {
      const armAngle = (arm * Math.PI * 2) / 3;
      this.ctx.beginPath();
      for (let r = 20; r < Math.min(w, h) * 0.45; r += 10) {
        const theta = armAngle + r * 0.02;
        const x = Math.cos(theta) * r;
        const y = Math.sin(theta) * r;
        if (r === 20) this.ctx.moveTo(x, y);
        else this.ctx.lineTo(x, y);
      }
      this.ctx.strokeStyle = arm % 2 === 0 ? 'rgba(0, 240, 255, 0.04)' : 'rgba(255, 0, 127, 0.04)';
      this.ctx.lineWidth = 3;
      this.ctx.stroke();
    }
    this.ctx.restore();

    // Circular Grid
    this.ctx.save();
    this.ctx.translate(cx, cy);
    const maxR = Math.min(w, h) * 0.52;

    for (let r = 80; r < maxR; r += 70) {
      this.ctx.beginPath();
      this.ctx.arc(0, 0, r, 0, Math.PI * 2);
      this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.04)';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([4, 12]);
      this.ctx.stroke();
    }

    this.ctx.setLineDash([2, 8]);
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.03)';
    this.ctx.beginPath();
    this.ctx.moveTo(-maxR, 0);
    this.ctx.lineTo(maxR, 0);
    this.ctx.moveTo(0, -maxR);
    this.ctx.lineTo(0, maxR);
    this.ctx.stroke();

    this.ctx.restore();

    // Cyber-Fog
    for (const fog of this.fogParticles) {
      fog.x += fog.vx;
      if (fog.x < -100) fog.x = w + 100;
      if (fog.x > w + 100) fog.x = -100;

      const fogGrad = this.ctx.createRadialGradient(fog.x, fog.y, 0, fog.x, fog.y, fog.radius);
      fogGrad.addColorStop(0, `rgba(0, 240, 255, ${fog.alpha})`);
      fogGrad.addColorStop(1, 'transparent');

      this.ctx.fillStyle = fogGrad;
      this.ctx.beginPath();
      this.ctx.arc(fog.x, fog.y, fog.radius, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();
  }

  private renderTracks(w: number, h: number): void {
    const tracks = this.graph.getAllTracks();

    for (const track of tracks) {
      const fromNode = this.graph.getNode(track.fromNodeId);
      const toNode = this.graph.getNode(track.toNodeId);
      if (!fromNode || !toNode) continue;

      const isActiveTrack =
        fromNode.type === 'spawn' ||
        (fromNode.type === 'junction' &&
          fromNode.outgoingTrackIds[fromNode.activeTrackIndex] === track.id);

      const startX = (fromNode.x / 100) * w;
      const startY = (fromNode.y / 100) * h;
      const endX = (toNode.x / 100) * w;
      const endY = (toNode.y / 100) * h;

      const cp1x = startX;
      const cp1y = startY + (endY - startY) * 0.5;
      const cp2x = endX;
      const cp2y = startY + (endY - startY) * 0.5;

      this.ctx.save();

      // Outer Casing
      this.ctx.beginPath();
      this.ctx.moveTo(startX, startY);
      this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
      this.ctx.strokeStyle = '#0e1626';
      this.ctx.lineWidth = 10;
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(startX, startY);
      this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      this.ctx.lineWidth = 7;
      this.ctx.stroke();

      if (isActiveTrack) {
        // Glowing Active Optical Core
        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
        this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
        this.ctx.lineWidth = 8;
        this.ctx.stroke();

        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
        this.ctx.strokeStyle = '#00f0ff';
        this.ctx.lineWidth = 3.5;
        this.ctx.shadowColor = '#00f0ff';
        this.ctx.shadowBlur = 14;
        this.ctx.stroke();

        // Inner Laser Filament
        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 1.2;
        this.ctx.shadowBlur = 0;
        this.ctx.stroke();

        // Traveling Light Dots
        this.ctx.beginPath();
        this.ctx.setLineDash([4, 28]);
        this.ctx.lineDashOffset = -this.trackFlowOffset;
        this.ctx.moveTo(startX, startY);
        this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 3;
        this.ctx.shadowColor = '#00f0ff';
        this.ctx.shadowBlur = 8;
        this.ctx.stroke();
      } else {
        this.ctx.beginPath();
        this.ctx.moveTo(startX, startY);
        this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([4, 8]);
        this.ctx.stroke();
      }

      this.ctx.restore();
    }
  }

  private renderNodes(w: number, h: number): void {
    this.nodeHitboxes.clear();
    const nodes = this.graph.getAllNodes();

    for (const node of nodes) {
      const px = (node.x / 100) * w;
      const py = (node.y / 100) * h;

      if (node.type === 'spawn') {
        this.renderReactorSpawnNode(node, px, py);
      } else if (node.type === 'junction') {
        this.renderGlassDomeJunctionNode(node, px, py, w, h);
      } else if (node.type === 'terminal' || node.type === 'quarantine') {
        this.renderIndustrialTerminalNode(node, px, py);
      }
    }
  }

  private renderReactorSpawnNode(node: NetworkNode, px: number, py: number): void {
    this.ctx.save();
    const baseRadius = 30;

    // Ring 1
    this.ctx.save();
    this.ctx.translate(px, py);
    this.ctx.rotate(this.reactorAngle);
    this.ctx.beginPath();
    this.ctx.arc(0, 0, baseRadius + 10, 0, Math.PI * 2);
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([12, 8]);
    this.ctx.stroke();
    this.ctx.fillStyle = '#00f0ff';
    this.ctx.beginPath();
    this.ctx.arc(baseRadius + 10, 0, 3, 0, Math.PI * 2);
    this.ctx.arc(-(baseRadius + 10), 0, 3, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();

    // Ring 2
    this.ctx.save();
    this.ctx.translate(px, py);
    this.ctx.rotate(-this.reactorAngle * 1.4);
    this.ctx.beginPath();
    this.ctx.arc(0, 0, baseRadius + 5, 0, Math.PI * 2);
    this.ctx.strokeStyle = 'rgba(255, 0, 127, 0.4)';
    this.ctx.lineWidth = 1.5;
    this.ctx.setLineDash([8, 12]);
    this.ctx.stroke();
    this.ctx.restore();

    // Reactor Housing
    this.ctx.beginPath();
    this.ctx.arc(px, py, baseRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = '#0a101d';
    this.ctx.fill();
    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.lineWidth = 3;
    this.ctx.shadowColor = '#00f0ff';
    this.ctx.shadowBlur = 25;
    this.ctx.stroke();

    // Plasma Core
    const plasmaRadius = baseRadius * 0.65 + Math.sin(this.pulsePhase * 2) * 2;
    const plasmaGrad = this.ctx.createRadialGradient(px, py, 2, px, py, plasmaRadius);
    plasmaGrad.addColorStop(0, '#ffffff');
    plasmaGrad.addColorStop(0.35, '#ff007f');
    plasmaGrad.addColorStop(0.8, '#00f0ff');
    plasmaGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');

    this.ctx.beginPath();
    this.ctx.arc(px, py, plasmaRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = plasmaGrad;
    this.ctx.shadowColor = '#ff007f';
    this.ctx.shadowBlur = 20;
    this.ctx.fill();

    this.ctx.font = 'bold 11px "Orbitron", monospace';
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.textAlign = 'center';
    this.ctx.shadowBlur = 0;
    this.ctx.fillText(node.label, px, py - baseRadius - 16);

    this.ctx.restore();
  }

  private renderGlassDomeJunctionNode(node: NetworkNode, px: number, py: number, w: number, h: number): void {
    const radius = 24;
    this.nodeHitboxes.set(node.id, { x: px, y: py, radius });

    this.ctx.save();

    // Gyro ring
    this.ctx.save();
    this.ctx.translate(px, py);
    this.ctx.rotate(this.reactorAngle * 0.5);
    this.ctx.beginPath();
    this.ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
    this.ctx.lineWidth = 2;
    this.ctx.setLineDash([6, 6]);
    this.ctx.stroke();
    this.ctx.restore();

    // Housing
    this.ctx.beginPath();
    this.ctx.arc(px, py, radius, 0, Math.PI * 2);
    this.ctx.fillStyle = '#090f1d';
    this.ctx.fill();
    this.ctx.strokeStyle = '#00f0ff';
    this.ctx.lineWidth = 2.5;
    this.ctx.shadowColor = '#00f0ff';
    this.ctx.shadowBlur = 15;
    this.ctx.stroke();

    // Glass Dome Highlight
    const domeGrad = this.ctx.createLinearGradient(px - radius, py - radius, px + radius, py + radius);
    domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    domeGrad.addColorStop(0.5, 'rgba(0, 240, 255, 0.1)');
    domeGrad.addColorStop(1, 'rgba(0, 0, 0, 0.4)');

    this.ctx.beginPath();
    this.ctx.arc(px, py, radius - 2, 0, Math.PI * 2);
    this.ctx.fillStyle = domeGrad;
    this.ctx.fill();

    // Directional Laser
    const activeTrack = this.graph.getActiveOutgoingTrack(node.id);
    if (activeTrack) {
      const targetNode = this.graph.getNode(activeTrack.toNodeId);
      if (targetNode) {
        const tx = (targetNode.x / 100) * w;
        const ty = (targetNode.y / 100) * h;
        const angle = Math.atan2(ty - py, tx - px);

        this.ctx.save();
        this.ctx.translate(px, py);
        this.ctx.rotate(angle);

        this.ctx.beginPath();
        this.ctx.moveTo(12, 0);
        this.ctx.lineTo(-5, -7);
        this.ctx.lineTo(-2, 0);
        this.ctx.lineTo(-5, 7);
        this.ctx.closePath();
        this.ctx.fillStyle = '#ffffff';
        this.ctx.shadowColor = '#00f0ff';
        this.ctx.shadowBlur = 12;
        this.ctx.fill();

        this.ctx.beginPath();
        this.ctx.arc(0, 0, 5, 0, Math.PI * 2);
        this.ctx.fillStyle = '#00f0ff';
        this.ctx.fill();

        this.ctx.restore();
      }
    }

    this.ctx.font = 'bold 12px "Orbitron", monospace';
    this.ctx.fillStyle = '#ffffff';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.shadowBlur = 0;
    this.ctx.fillText(node.label, px, py + radius + 15);

    this.ctx.restore();
  }

  private renderIndustrialTerminalNode(node: NetworkNode, px: number, py: number): void {
    const isQuarantine = node.type === 'quarantine';
    const colorInfo = node.colorTarget ? this.colorMap[node.colorTarget] : null;
    const themeColor = isQuarantine ? '#ff1e42' : colorInfo?.primary || '#00f0ff';
    const themeGlow = isQuarantine ? 'rgba(255, 30, 66, 0.8)' : colorInfo?.glow || 'rgba(0, 240, 255, 0.8)';
    const deepColor = isQuarantine ? '#300008' : colorInfo?.deep || '#001a20';

    this.ctx.save();
    const boxW = 68;
    const boxH = 40;

    // Metal Bezel
    this.ctx.beginPath();
    this.ctx.roundRect(px - boxW / 2, py - boxH / 2, boxW, boxH, 8);
    const metalGrad = this.ctx.createLinearGradient(px - boxW / 2, py - boxH / 2, px + boxW / 2, py + boxH / 2);
    metalGrad.addColorStop(0, '#334155');
    metalGrad.addColorStop(0.5, '#0f172a');
    metalGrad.addColorStop(1, '#1e293b');
    this.ctx.fillStyle = metalGrad;
    this.ctx.fill();
    this.ctx.strokeStyle = themeColor;
    this.ctx.lineWidth = 2.5;
    this.ctx.shadowColor = themeGlow;
    this.ctx.shadowBlur = 18;
    this.ctx.stroke();

    // 3D Glowing Plasma Pool
    const innerW = boxW - 12;
    const innerH = boxH - 12;
    this.ctx.beginPath();
    this.ctx.roundRect(px - innerW / 2, py - innerH / 2, innerW, innerH, 4);
    this.ctx.fillStyle = deepColor;
    this.ctx.fill();

    const poolGrad = this.ctx.createRadialGradient(px, py, 2, px, py, innerW * 0.5);
    poolGrad.addColorStop(0, '#ffffff');
    poolGrad.addColorStop(0.4, themeColor);
    poolGrad.addColorStop(1, deepColor);

    this.ctx.beginPath();
    this.ctx.arc(px, py, 11 + Math.sin(this.pulsePhase * 2) * 1.5, 0, Math.PI * 2);
    this.ctx.fillStyle = poolGrad;
    this.ctx.shadowColor = themeColor;
    this.ctx.shadowBlur = 14;
    this.ctx.fill();

    if (isQuarantine) {
      this.ctx.font = '16px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText('🛡️', px, py);
    }

    this.ctx.font = 'bold 10px "Orbitron", monospace';
    this.ctx.fillStyle = themeColor;
    this.ctx.textAlign = 'center';
    this.ctx.shadowBlur = 0;
    const textLabel = isQuarantine ? 'FIREWALL' : (node.colorTarget?.toUpperCase() || 'SINK');
    this.ctx.fillText(textLabel, px, py + boxH / 2 + 15);

    this.ctx.restore();
  }

  private renderPackets(w: number, h: number): void {
    const packets = this.packetManager.getPackets();

    for (const packet of packets) {
      const pos = this.graph.calculatePositionOnTrack(packet.currentTrackId, packet.progress);
      if (!pos) continue;

      const px = (pos.x / 100) * w;
      const py = (pos.y / 100) * h;

      this.ctx.save();

      if (packet.type === 'split') {
        // DUAL-COLOR SPLIT / FISSION PACKET (Half Color A, Half Color B)
        const colorAInfo = this.colorMap[packet.color] || this.colorMap.cyan;
        const colorBInfo = this.colorMap[packet.secondaryColor || 'magenta'] || this.colorMap.magenta;
        const radius = 13;

        // Left Hemisphere (Color A)
        this.ctx.beginPath();
        this.ctx.arc(px, py, radius, Math.PI * 0.5, Math.PI * 1.5);
        this.ctx.closePath();
        this.ctx.fillStyle = colorAInfo.primary;
        this.ctx.shadowColor = colorAInfo.glow;
        this.ctx.shadowBlur = 18;
        this.ctx.fill();

        // Right Hemisphere (Color B)
        this.ctx.beginPath();
        this.ctx.arc(px, py, radius, -Math.PI * 0.5, Math.PI * 0.5);
        this.ctx.closePath();
        this.ctx.fillStyle = colorBInfo.primary;
        this.ctx.shadowColor = colorBInfo.glow;
        this.ctx.shadowBlur = 18;
        this.ctx.fill();

        // High Energy Central Dividing Seam
        this.ctx.beginPath();
        this.ctx.moveTo(px, py - radius);
        this.ctx.lineTo(px, py + radius);
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2.5;
        this.ctx.shadowColor = '#ffffff';
        this.ctx.shadowBlur = 10;
        this.ctx.stroke();

        // Central Fission Symbol
        this.ctx.font = 'bold 10px monospace';
        this.ctx.fillStyle = '#ffffff';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.shadowBlur = 0;
        this.ctx.fillText('⚛', px, py);
      } else if (packet.type === 'malware') {
        const jitterX = (Math.random() - 0.5) * 3;
        const jitterY = (Math.random() - 0.5) * 3;
        const radius = 14 + Math.sin(this.pulsePhase * 3) * 2;

        this.ctx.beginPath();
        this.ctx.arc(px + jitterX, py + jitterY, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = '#ff0033';
        this.ctx.shadowColor = '#ff0033';
        this.ctx.shadowBlur = 22;
        this.ctx.fill();

        this.ctx.font = '11px monospace';
        this.ctx.fillStyle = '#ffffff';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('⚠', px + jitterX, py + jitterY);
      } else if (packet.type === 'quantum') {
        const hue = (Date.now() / 6) % 360;
        const rainbowColor = `hsl(${hue}, 100%, 65%)`;

        this.ctx.beginPath();
        this.ctx.arc(px, py, 13, 0, Math.PI * 2);
        this.ctx.fillStyle = rainbowColor;
        this.ctx.shadowColor = rainbowColor;
        this.ctx.shadowBlur = 24;
        this.ctx.fill();

        this.ctx.font = 'bold 10px monospace';
        this.ctx.fillStyle = '#000000';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('Q', px, py);
      } else {
        // Standard colored packet or Child packet
        const colorInfo = this.colorMap[packet.color] || this.colorMap.cyan;
        const radius = packet.isSplitChild ? 9 : (packet.type === 'speed_boost' ? 13 : 11);

        // Outer Aura
        this.ctx.beginPath();
        this.ctx.arc(px, py, radius * 1.5, 0, Math.PI * 2);
        this.ctx.fillStyle = colorInfo.glow;
        this.ctx.fill();

        // Core Orb
        this.ctx.beginPath();
        this.ctx.arc(px, py, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = colorInfo.primary;
        this.ctx.shadowColor = colorInfo.glow;
        this.ctx.shadowBlur = 20;
        this.ctx.fill();

        // Highlight
        this.ctx.beginPath();
        this.ctx.arc(px - 2, py - 2, radius * 0.4, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        this.ctx.fill();

        if (packet.type === 'speed_boost') {
          this.ctx.font = 'bold 9px monospace';
          this.ctx.fillStyle = '#000000';
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText('⚡', px, py);
        }
      }

      this.ctx.restore();
    }
  }

  private renderParticlesAndTexts(): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life++;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.alpha;
      this.ctx.shadowColor = p.color;
      this.ctx.shadowBlur = 10;
      this.ctx.fill();
      this.ctx.restore();
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 1.4;
      ft.life++;
      ft.alpha = Math.max(0, 1 - ft.life / ft.maxLife);

      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.font = 'bold 17px "Orbitron", monospace, sans-serif';
      this.ctx.fillStyle = ft.color;
      this.ctx.globalAlpha = ft.alpha;
      this.ctx.shadowColor = ft.color;
      this.ctx.shadowBlur = 14;
      this.ctx.textAlign = 'center';
      this.ctx.fillText(ft.text, ft.x, ft.y);
      this.ctx.restore();
    }
  }
}
