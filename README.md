# Üfle cam atölye

Beykoz'da kurgusal bir cam atölyesinin kaydırma animasyonlu sitesi. Sayfa aşağı indikçe kum erir, balon olur, kalıba girer ve koleksiyondaki cam parçalara dönüşür.

## Çalıştırma

Kurulum yok. `index.html` dosyasına çift tıkla.

## İçinde ne var

| Dosya | İşi |
|---|---|
| `js/vessels.js` | Cam formlarının profil eğrileri ve koleksiyon |
| `js/gl.js` | WebGL2 motoru: cam, erime, kum parçacıkları, su dalgası, ASCII |
| `js/view.js` | Yivli camın arkasındaki Boğaz manzarası |
| `js/main.js` | GSAP ile kaydırma hikâyesi ve etkileşimler |
| `css/style.css` | Görünüm |

Kullanılan kütüphaneler: [GSAP](https://gsap.com) ve [Lenis](https://lenis.darkroom.engineering). Fontlar: Anybody, Instrument Sans ve Martian Mono (SIL OFL, lisansları `fonts/` içinde). Anybody'nin Türkçe "i" ve "İ" noktaları bu site için onarıldı.

Atölye, adres ve parçalar kurgusaldır.
