import { GameEngine } from '../core/GameEngine.ts';
import { GameEvent, GameStats } from '../core/types.ts';

export class UIManager {
  private engine: GameEngine;
  private container: HTMLElement;

  // DOM Elements
  private scoreVal!: HTMLElement;
  private highScoreVal!: HTMLElement;
  private comboVal!: HTMLElement;
  private multiplierVal!: HTMLElement;
  private levelVal!: HTMLElement;
  private accuracyVal!: HTMLElement;
  private livesContainer!: HTMLElement;
  private comboProgressBar!: HTMLElement;
  private startOverlay!: HTMLElement;
  private gameOverModal!: HTMLElement;
  private pauseOverlay!: HTMLElement;
  private muteBtn!: HTMLElement;

  private displayedScore: number = 0;
  private scoreAnimId: number | null = null;

  constructor(engine: GameEngine, container: HTMLElement) {
    this.engine = engine;
    this.container = container;
    this.mount();
    this.attachEventListeners();
    this.subscribeToEngineEvents();
  }

  private mount(): void {
    this.container.innerHTML = `
      <div class="cyber-hud-top">
        <div class="hud-card hud-title-box">
          <div class="hud-label">NEURAL NETWORK</div>
          <div class="hud-brand">CYBER ROUTER <span class="neon-badge">PRO</span></div>
        </div>

        <div class="hud-card">
          <div class="hud-label">SCORE</div>
          <div class="hud-value neon-cyan" id="hud-score">0</div>
        </div>

        <div class="hud-card">
          <div class="hud-label">HIGH SCORE</div>
          <div class="hud-value neon-gold" id="hud-high-score">0</div>
        </div>

        <div class="hud-card">
          <div class="hud-label">LEVEL / SPEED</div>
          <div class="hud-value neon-emerald" id="hud-level">LVL 1</div>
        </div>

        <div class="hud-card hud-combo-card">
          <div class="hud-label">COMBO / MULTIPLIER</div>
          <div class="hud-value-row">
            <span class="neon-magenta" id="hud-combo">0x</span>
            <span class="hud-multiplier-pill" id="hud-multiplier">1.0x</span>
          </div>
          <div class="combo-bar-track">
            <div class="combo-bar-fill" id="hud-combo-fill"></div>
          </div>
        </div>

        <div class="hud-card">
          <div class="hud-label">ACCURACY</div>
          <div class="hud-value neon-cyan" id="hud-accuracy">100%</div>
        </div>

        <div class="hud-card">
          <div class="hud-label">STREAM INTEGRITY</div>
          <div class="lives-grid" id="hud-lives"></div>
        </div>

        <div class="hud-actions">
          <button class="cyber-btn icon-btn" id="btn-sound" title="Toggle Sound">🔊</button>
          <button class="cyber-btn icon-btn" id="btn-pause" title="Pause Game">⏸</button>
          <button class="cyber-btn icon-btn" id="btn-help" title="Rules / How To Play">❓</button>
        </div>
      </div>

      <!-- Main Canvas Area -->
      <div class="game-viewport">
        <canvas id="game-canvas"></canvas>
        <div class="junction-key-hints">
          <span class="cyber-spinner"></span>
          <span class="key-hint">⌨️ TUŞLAR: <b>[1] - [6]</b> VEYA <b>KAVŞAKLARA TIKLA</b></span>
        </div>
      </div>

      <!-- Start / Menu Overlay -->
      <div class="cyber-modal-overlay" id="start-overlay">
        <div class="cyber-modal">
          <div class="modal-tag">YAZILIM GERÇEKLEŞTİRME VE TEST PROJESİ</div>
          <h1 class="modal-title">CYBER ROUTER <span class="neon-cyan">NEURAL STREAM</span></h1>
          <p class="modal-desc">
            Lumosity'nin ünlü <b>Train of Thought</b> oyunundan esinlenen, bilişsel planlama, dikkat ve refleks odaklı sibernetik yönlendirme oyunu.
          </p>

          <div class="rules-grid">
            <div class="rule-card">
              <div class="rule-icon">🔀</div>
              <div class="rule-text">
                <b>Kavşakları Değiştir:</b> Üstten gelen veri paketlerinin rengini gör, kavşaklara tıklayarak doğru renkli terminale giden yolu aç!
              </div>
            </div>
            <div class="rule-card">
              <div class="rule-icon">🛡️</div>
              <div class="rule-text">
                <b>Zararlı Yazılım (Malware):</b> Kırmızı uyarı paketlerini alt merkezdeki <b>FIREWALL / ISOLATION</b> terminaline yönlendir!
              </div>
            </div>
            <div class="rule-card">
              <div class="rule-icon">⚡</div>
              <div class="rule-text">
                <b>Kombo ve Çarpanlar:</b> Aralıksız doğru yönlendirmeler yaparak 4.0x kombo çarpanına ulaş ve can yenile!
              </div>
            </div>
            <div class="rule-card">
              <div class="rule-icon">⌨️</div>
              <div class="rule-text">
                <b>Hızlı Kontrol:</b> Mouse ile kavşaklara tıklayabilir veya klavyeden <b>[1] [2] [3] [4] [5] [6]</b> tuşlarını kullanabilirsin.
              </div>
            </div>
          </div>

          <div class="modal-buttons">
            <button class="cyber-btn start-btn" id="btn-start-game">
              <span class="btn-text">SİSTEMİ BAŞLAT (START STREAM)</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Pause Overlay -->
      <div class="cyber-modal-overlay hidden" id="pause-overlay">
        <div class="cyber-modal sm-modal">
          <h2 class="modal-title">AKIŞ DURAKLATILDI</h2>
          <div class="modal-buttons vertical">
            <button class="cyber-btn" id="btn-resume-game">DEVAM ET</button>
            <button class="cyber-btn secondary" id="btn-restart-paused">YENİDEN BAŞLAT</button>
          </div>
        </div>
      </div>

      <!-- Game Over Analytics Modal -->
      <div class="cyber-modal-overlay hidden" id="game-over-modal">
        <div class="cyber-modal">
          <div class="modal-tag danger-tag">SİSTEM ENTEGRASYONU KESİLDİ (GAME OVER)</div>
          <h2 class="modal-title">PERFORMANS VE TEST RAPORU</h2>

          <div class="grade-container">
            <div class="grade-badge" id="report-grade">A</div>
            <div class="grade-info">
              <div class="report-score-label">NİHAİ SKOR</div>
              <div class="report-score-val neon-gold" id="report-final-score">0</div>
            </div>
          </div>

          <div class="stats-metrics-grid">
            <div class="metric-box">
              <div class="metric-label">İsabet Oranı</div>
              <div class="metric-val neon-cyan" id="report-accuracy">0%</div>
            </div>
            <div class="metric-label-box metric-box">
              <div class="metric-label">Maksimum Kombo</div>
              <div class="metric-val neon-magenta" id="report-max-combo">0x</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Ulaşılan Seviye</div>
              <div class="metric-val neon-emerald" id="report-level">LVL 1</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">İzole Edilen Malware</div>
              <div class="metric-val neon-gold" id="report-malware">0</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Ort. Tepki Süresi</div>
              <div class="metric-val neon-cyan" id="report-reaction">0 ms</div>
            </div>
            <div class="metric-box">
              <div class="metric-label">Toplam Paket</div>
              <div class="metric-val" id="report-total-pkts">0</div>
            </div>
          </div>

          <div class="modal-buttons">
            <button class="cyber-btn start-btn" id="btn-retry-game">
              <span class="btn-text">TEKRAR DENE (RETRY)</span>
            </button>
          </div>
        </div>
      </div>
    `;

    // Cache elements
    this.scoreVal = document.getElementById('hud-score')!;
    this.highScoreVal = document.getElementById('hud-high-score')!;
    this.comboVal = document.getElementById('hud-combo')!;
    this.multiplierVal = document.getElementById('hud-multiplier')!;
    this.levelVal = document.getElementById('hud-level')!;
    this.accuracyVal = document.getElementById('hud-accuracy')!;
    this.livesContainer = document.getElementById('hud-lives')!;
    this.comboProgressBar = document.getElementById('hud-combo-fill')!;
    this.startOverlay = document.getElementById('start-overlay')!;
    this.gameOverModal = document.getElementById('game-over-modal')!;
    this.pauseOverlay = document.getElementById('pause-overlay')!;
    this.muteBtn = document.getElementById('btn-sound')!;

    this.updateHUD(this.engine.getStats());
  }

  private attachEventListeners(): void {
    document.getElementById('btn-start-game')?.addEventListener('click', () => {
      this.startOverlay.classList.add('hidden');
      this.engine.start();
    });

    document.getElementById('btn-resume-game')?.addEventListener('click', () => {
      this.pauseOverlay.classList.add('hidden');
      this.engine.resume();
    });

    document.getElementById('btn-restart-paused')?.addEventListener('click', () => {
      this.pauseOverlay.classList.add('hidden');
      this.engine.restart();
    });

    document.getElementById('btn-retry-game')?.addEventListener('click', () => {
      this.gameOverModal.classList.add('hidden');
      this.engine.start();
    });

    document.getElementById('btn-pause')?.addEventListener('click', () => {
      if (this.engine.getStatus() === 'PLAYING') {
        this.engine.pause();
        this.pauseOverlay.classList.remove('hidden');
      } else if (this.engine.getStatus() === 'PAUSED') {
        this.pauseOverlay.classList.add('hidden');
        this.engine.resume();
      }
    });

    document.getElementById('btn-help')?.addEventListener('click', () => {
      if (this.engine.getStatus() === 'PLAYING') {
        this.engine.pause();
      }
      this.startOverlay.classList.remove('hidden');
    });

    this.muteBtn?.addEventListener('click', () => {
      const isMuted = this.engine.getAudioManager().toggleMute();
      this.muteBtn.textContent = isMuted ? '🔇' : '🔊';
    });

    // Keyboard controls (1..6 for junctions)
    const junctionKeyMapping: Record<string, string> = {
      '1': 'J1',
      '2': 'J2',
      '3': 'J3',
      '4': 'J4',
      '5': 'J5',
      '6': 'J6'
    };

    window.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Escape') {
        if (this.engine.getStatus() === 'PLAYING') {
          this.engine.pause();
          this.pauseOverlay.classList.remove('hidden');
        } else if (this.engine.getStatus() === 'PAUSED') {
          this.pauseOverlay.classList.add('hidden');
          this.engine.resume();
        }
        return;
      }

      const mappedNodeId = junctionKeyMapping[e.key];
      if (mappedNodeId && this.engine.getStatus() === 'PLAYING') {
        this.engine.toggleJunctionSwitch(mappedNodeId);
      }
    });
  }

  private subscribeToEngineEvents(): void {
    this.engine.subscribe((event: GameEvent) => {
      const stats = this.engine.getStats();
      this.updateHUD(stats);

      if (event.type === 'GAME_OVER') {
        this.showGameOverModal(event.payload.stats);
      }
    });
  }

  private animateScoreCounter(targetScore: number): void {
    if (this.scoreAnimId !== null) {
      cancelAnimationFrame(this.scoreAnimId);
    }

    const step = () => {
      if (this.displayedScore === targetScore) return;
      const diff = targetScore - this.displayedScore;
      const increment = Math.ceil(diff * 0.25) || (diff > 0 ? 1 : -1);
      this.displayedScore += increment;
      this.scoreVal.textContent = this.displayedScore.toLocaleString();

      if (this.displayedScore !== targetScore) {
        this.scoreAnimId = requestAnimationFrame(step);
      }
    };
    this.scoreAnimId = requestAnimationFrame(step);
  }

  public updateHUD(stats: GameStats): void {
    this.animateScoreCounter(stats.score);
    this.highScoreVal.textContent = stats.highScore.toLocaleString();
    this.comboVal.textContent = `${stats.combo}x`;
    this.multiplierVal.textContent = `${stats.multiplier.toFixed(1)}x`;
    this.levelVal.textContent = `LVL ${stats.level}`;
    this.accuracyVal.textContent = `${stats.accuracy}%`;

    // Combo progress fill
    const comboMod = (stats.combo % 5) / 5;
    this.comboProgressBar.style.width = `${Math.min(100, comboMod * 100)}%`;

    // Render lives shields with flickering reddish energy leak for lost lives
    let livesHtml = '';
    for (let i = 0; i < stats.maxLives; i++) {
      if (i < stats.lives) {
        livesHtml += '<span class="life-orb active" title="Aktif Can">⚡</span>';
      } else {
        livesHtml += '<span class="life-orb leaking" title="Hasar / Sızıntı">⚡</span>';
      }
    }
    this.livesContainer.innerHTML = livesHtml;
  }

  public showGameOverModal(stats: GameStats): void {
    document.getElementById('report-grade')!.textContent = stats.grade;
    document.getElementById('report-final-score')!.textContent = stats.score.toLocaleString();
    document.getElementById('report-accuracy')!.textContent = `${stats.accuracy}%`;
    document.getElementById('report-max-combo')!.textContent = `${stats.maxCombo}x`;
    document.getElementById('report-level')!.textContent = `LVL ${stats.level}`;
    document.getElementById('report-malware')!.textContent = `${stats.malwareQuarantined}`;
    document.getElementById('report-reaction')!.textContent = `${stats.avgReactionTimeMs || 320} ms`;
    document.getElementById('report-total-pkts')!.textContent = `${stats.totalPackets}`;

    this.gameOverModal.classList.remove('hidden');
  }
}
