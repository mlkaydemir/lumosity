# CyberRouter: Neural Stream (Lumosity Esinli Bilişsel Yönlendirme Oyunu)

Lumosity *Train of Thought* esinli, Yazılım Gerçekleştirme ve Test dersi kapsamında geliştirilmiş sibernetik veri yönlendirme ve bilişsel planlama oyunu.

🔗 **Canlı Demo:** https://lumosity.vercel.app

📦 **GitHub Deposu:** https://github.com/mlkaydemir/lumosity

---

## 🎯 Proje Özeti

Sibernetik bir ağ üzerinde akan farklı renklerdeki veri paketlerini (`Cyan`, `Magenta`, `Emerald`, `Violet`) ve zararlı yazılımları (`Malware` / `Firewall`), kavşak anahtarlarını dinamik olarak değiştirerek doğru hedef terminallere yönlendirmeye dayalı bir bilişsel esneklik ve dikkat oyunudur.

- **Kazanılan Bilişsel Beceriler:** Uzamsal planlama, çoklu görev yönetimi (multi-tasking), görsel dikkat ve tepki hızı.
- **Paket Tipleri:** Standard, Malware, Quantum Wildcard, Speed Boost, Dual-Color Split/Fission.

---

## 🏗️ Yazılım Mimarisi

- **`src/core/GraphNetwork.ts`:** Düğüm (Node) ve hat (Track) topolojisi, kavşak yön anahtarları ve Bezier eğrisi enterpolasyonları.
- **`src/core/PacketManager.ts`:** Veri paketlerinin yaşam döngüsü (Spawn → Hareket → Kavşak Geçişi → Terminal Varışı) ve karantina ayrımı.
- **`src/core/ScoreEngine.ts`:** Skorlama, kombo çarpanları (`1.0x` – `4.0x`), can yönetimi, isabet oranı ve karne derecelendirmesi (`S+` – `F`).
- **`src/core/DifficultyManager.ts`:** Dinamik zorluk eğrisi, seviye atlama, akış hızı ve spawn aralığı yönetimi.
- **`src/core/GameEngine.ts`:** Oyun döngüsü, durum geçişleri (`IDLE`, `PLAYING`, `PAUSED`, `GAME_OVER`) ve olay yayınlayıcı (Event Bus).
- **`src/render/CanvasRenderer.ts` & `src/render/UIManager.ts`:** 60 FPS neon Canvas görselleştirmesi, parçacık efektleri ve HUD arayüzü.

---

## 🛠️ Teknolojiler

- **TypeScript**
- **Vite**
- **HTML5 Canvas**
- **Vitest**

---

## 🚀 Kurulum ve Çalıştırma

```bash
git clone https://github.com/mlkaydemir/lumosity.git
cd lumosity
npm install
npm run dev
```

Uygulama varsayılan olarak `http://localhost:5173` adresinde çalışır.

### Build ve Test

```bash
npm run build
npm test
npm run test:coverage
```

---

## 📄 Dokümantasyon

- [Yazılım Gerçekleştirme ve Test Raporu](./docs/YAZILIM_GERCEKLESTIRME_VE_TEST_RAPORU.md)
