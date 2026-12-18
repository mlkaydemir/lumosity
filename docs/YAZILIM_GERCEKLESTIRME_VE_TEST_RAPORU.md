# CyberRouter: Neural Stream
## Yazılım Gerçekleştirme ve Test Dersi Proje Raporu & Test Dokümantasyonu

---

### 1. Proje Özeti ve Konsept
- **Esinlenilen Oyun:** Lumosity - *Train of Thought* (Tren/Rota Planlama & Bilişsel Esneklik).
- **Geliştirilen Özgün Konsept:** **CyberRouter (Neural Stream)** – Sibernetik bir ağ üzerinde akan farklı renklerdeki veri paketlerini (Cyan, Magenta, Emerald, Violet) ve zararlı yazılımları (Malware/Firewall), kavşak anahtarlarını dinamik olarak değiştirerek doğru hedef terminallere yönlendirme oyunu.
- **Kazanılan Bilişsel Beceriler:** Uzamsal planlama, çoklu görev yönetimi (multi-tasking), görsel dikkat ve tepki hızı.

---

### 2. Yazılım Mimarisi (Architecture)
Proje, test edilebilirlik (*Testability*) ve sorumlulukların ayrılığı (*Separation of Concerns*) prensiplerine uygun olarak modüler mimari ile geliştirilmiştir:

1. **`GraphNetwork` ([GraphNetwork.ts](file:///d:/yaz%C4%B1l%C4%B1m%20ger%C3%A7ekle%C5%9Ftirme/src/core/GraphNetwork.ts)):**
   - Düğüm (Node) ve hat (Track) topolojisini yönetir.
   - Kavşakların yön değiştirme durumlarını (Switch State Machine) ve Bezier eğrisi enterpolasyonlarını hesaplar.
2. **`PacketManager` ([PacketManager.ts](file:///d:/yaz%C4%B1l%C4%B1m%20ger%C3%A7ekle%C5%9Ftirme/src/core/PacketManager.ts)):**
   - Veri paketlerinin yaşam döngüsünü (Spawn -> Hareket -> Kavşak Geçişi -> Terminal Varışı) yönetir.
   - Doğru terminal, yanlış rota ve firewall karantinası ayrımını yapar.
3. **`ScoreEngine` ([ScoreEngine.ts](file:///d:/yaz%C4%B1l%C4%B1m%20ger%C3%A7ekle%C5%9Ftirme/src/core/ScoreEngine.ts)):**
   - Skorlama, kombo çarpanları (1.0x – 4.0x), can/bütünlük yönetimi, isabet oranı (%) ve karne derecelendirmesi (S+, S, A, B, C, D, F) hesaplar.
4. **`DifficultyManager` ([DifficultyManager.ts](file:///d:/yaz%C4%B1l%C4%B1m%20ger%C3%A7ekle%C5%9Ftirme/src/core/DifficultyManager.ts)):**
   - Dinamik zorluk eğrisi; seviye atlama, akış hızı artışı, spawn aralığı daraltma ve malware olasılık dağılımını yönetir.
5. **`GameEngine` ([GameEngine.ts](file:///d:/yaz%C4%B1l%C4%B1m%20ger%C3%A7ekle%C5%9Ftirme/src/core/GameEngine.ts)):**
   - Oyun döngüsü, durum geçişleri (IDLE, PLAYING, PAUSED, GAME_OVER) ve olay yayınlayıcı (Event Bus) merkezidir.
6. **`CanvasRenderer` & `UIManager`:**
   - 60 FPS neon Canvas görselleştirmesi, parçacık efektleri ve modern HUD arayüzü.

---

### 3. Test Tasarımı ve Test Stratejisi (Software Testing)

Testler **Vitest** altyapısı ile birim (Unit) ve entegrasyon (Integration) seviyesinde tasarlanmıştır.

#### Uygulanan Test Teknikleri:
1. **Eşdeğerlik Paylarına Ayırma (Equivalence Partitioning):**
   - Kombo aralıkları (0-4: 1.0x, 5-9: 1.5x, 10-19: 2.0x, 20-29: 3.0x, 30+: 4.0x).
   - Paket tipleri (Standard, Malware, Quantum Wildcard, Speed Boost, Dual-Color Split/Fission).
2. **Sınır Değer Analizi (Boundary Value Analysis):**
   - Can değerinin 0'a düşmesi ve Game Over tetiklenmesi ($Lives = 0$).
   - İlerleme ($Progress \ge 1.0$) anında raydan kavşağa kusursuz geçiş ve Fisyon bölünmesi ($Split \rightarrow 2\times Child$).
   - Kavşak indekslerinin sınırları ($0 \le Index < BranchCount$).
3. **Durum Geçiş Testleri (State Transition Testing):**
   - IDLE $\rightarrow$ PLAYING $\rightarrow$ PAUSED $\rightarrow$ PLAYING $\rightarrow$ GAME OVER durum makinesi doğrulaması.
4. **Uçtan Uca Entegrasyon Testi (End-to-End Simulation):**
   - Bir paketin spawn noktasından çıkıp 3 katmanlı kavşaklardan geçerek hedef terminale ulaşması ve skor üretmesi testi.

---

### 4. Test Koşum Sonuçları

```bash
npm run test
```

- **Toplam Test Dosyası:** 6
- **Toplam Test Sayısı:** 32
- **Başarı Oranı:** %100 Başarılı (32/32 Passed)

| Test Süiti | Test Sayısı | Durum |
| :--- | :---: | :---: |
| `GraphNetwork.test.ts` | 5 | ✅ GEÇTİ |
| `PacketManager.test.ts` | 9 | ✅ GEÇTİ |
| `ScoreEngine.test.ts` | 8 | ✅ GEÇTİ |
| `DifficultyManager.test.ts` | 4 | ✅ GEÇTİ |
| `GameEngine.test.ts` | 5 | ✅ GEÇTİ |
| `Integration.test.ts` | 1 | ✅ GEÇTİ |

---

### 5. Çalıştırma Komutları
- **Geliştirme Sunucusu:** `npm run dev` (Tarayıcıda: `http://localhost:5173`)
- **Testleri Çalıştırma:** `npm run test`
- **Canlı Test İzleme:** `npm run test:watch`
