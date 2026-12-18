import './style.css';
import { GameEngine } from './core/GameEngine.ts';
import { CanvasRenderer } from './render/CanvasRenderer.ts';
import { UIManager } from './render/UIManager.ts';
import { GameEvent } from './core/types.ts';

function bootstrap() {
  const appContainer = document.getElementById('app');
  if (!appContainer) {
    throw new Error('Root #app container not found');
  }

  // 1. Initialize Engine
  const engine = new GameEngine();

  // 2. Initialize UI Manager
  new UIManager(engine, appContainer);

  // 3. Initialize Canvas Renderer
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  if (!canvas) {
    throw new Error('Canvas element #game-canvas not found');
  }

  const renderer = new CanvasRenderer(canvas, engine.getGraph(), engine.getPacketManager());

  // 4. Track click reaction timing
  let lastSpawnTime = Date.now();

  // 5. Canvas Click / Tap Interaction
  const handleCanvasInteraction = (clientX: number, clientY: number) => {
    const clickedNodeId = renderer.getNodeAtPoint(clientX, clientY);
    if (clickedNodeId) {
      const reactionTimeMs = Date.now() - lastSpawnTime;
      const toggled = engine.toggleJunctionSwitch(clickedNodeId, reactionTimeMs);
      if (toggled) {
        const node = engine.getGraph().getNode(clickedNodeId);
        if (node) {
          renderer.spawnSparks(node.x, node.y, '#00f0ff', 14);
        }
      }
    }
  };

  canvas.addEventListener('pointerdown', (e) => {
    handleCanvasInteraction(e.clientX, e.clientY);
  });

  // 6. Subscribe to Engine Events for Visual Effects
  engine.subscribe((event: GameEvent) => {
    if (event.type === 'PACKET_SPAWN') {
      lastSpawnTime = Date.now();
    } else if (event.type === 'PACKET_SPLIT_FISSION') {
      const { junctionNode, childPackets } = event.payload;
      renderer.spawnSparks(junctionNode.x, junctionNode.y, '#00f0ff', 20);
      renderer.spawnSparks(junctionNode.x, junctionNode.y, '#ff007f', 20);
      renderer.addFloatingText(junctionNode.x, junctionNode.y - 6, 'DUAL SPLIT! ⚛️', '#ffffff');
    } else if (event.type === 'PACKET_SUCCESS') {
      const { packet, terminalNode, pointsAdded, lifeAwarded } = event.payload;
      const colorHex = packet.color === 'cyan' ? '#00f0ff' :
                       packet.color === 'magenta' ? '#ff007f' :
                       packet.color === 'emerald' ? '#00f59b' :
                       packet.color === 'violet' ? '#a855f7' : '#ffb703';

      renderer.spawnSparks(terminalNode.x, terminalNode.y, colorHex, 28);
      renderer.addFloatingText(terminalNode.x, terminalNode.y - 4, `+${pointsAdded}`, colorHex);

      if (lifeAwarded) {
        renderer.addFloatingText(terminalNode.x, terminalNode.y - 12, `+1 CAN! ⚡`, '#ffb703');
      }
    } else if (event.type === 'PACKET_MALWARE_QUARANTINED') {
      const { terminalNode, pointsAdded } = event.payload;
      renderer.spawnSparks(terminalNode.x, terminalNode.y, '#00f0ff', 35);
      renderer.addFloatingText(terminalNode.x, terminalNode.y - 4, `MALWARE BLOCKED! +${pointsAdded}`, '#00f0ff');
    } else if (event.type === 'PACKET_MALWARE_LEAKED') {
      const { terminalNode } = event.payload;
      renderer.spawnSparks(terminalNode.x, terminalNode.y, '#ff0033', 35);
      renderer.addFloatingText(terminalNode.x, terminalNode.y - 4, `CRITICAL BREACH! -2`, '#ff0033');
    } else if (event.type === 'PACKET_FAIL') {
      const { terminalNode } = event.payload;
      renderer.spawnSparks(terminalNode.x, terminalNode.y, '#ff334b', 20);
      renderer.addFloatingText(terminalNode.x, terminalNode.y - 4, `YANLIŞ ROTA! -1`, '#ff334b');
    } else if (event.type === 'COMBO_STREAK') {
      const { combo, multiplier } = event.payload;
      renderer.addFloatingText(50, 40, `${combo}x KOMBO! (${multiplier.toFixed(1)}x)`, '#ff007f');
    } else if (event.type === 'LEVEL_UP') {
      const { level } = event.payload;
      renderer.addFloatingText(50, 30, `SEVİYE ${level}! HIZ ARTTI ⚡`, '#00f59b');
      renderer.spawnSparks(50, 30, '#00f59b', 40);
    }
  });

  // 7. Continuous Render Loop
  const renderLoop = () => {
    renderer.render();
    requestAnimationFrame(renderLoop);
  };
  requestAnimationFrame(renderLoop);
}

// Start application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
