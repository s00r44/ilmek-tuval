# İlmek · Türkçe AI-native tuval

**[Canlı uygulama](https://s00r44.github.io/ilmek-tuval/)** · **[YouTube demosu (1 dk 27 sn)](https://youtu.be/G9Rwb5OghXA)** · [Boş tuval](images/bos-tuval.png) · [Altı kutulu tuval](images/dolu-tuval.png)

Bir kullanıcı adı ve ilk girişte 4–8 rakamlı bir PIN belirle. Geri döndüğünde aynı tarayıcı, ad ve PIN ile tuvalini aç. Bir isteği yaz veya desteklenen tarayıcıda mikrofonu kullan. **Saklayayım mı?** sorusunda **Evet, sabitle** ile kaydet. **Hayır** önizlemeyi atar.

![Altı etkileşimli kutu](images/dolu-tuval.png)

## Hemen dene

| İstek | Sonuç |
| --- | --- |
| Final sınavıma geri sayım koy | Hedefi önizlemede seç. “Geri sayıma ilerleme çubuğu ekle” ile güncelle. |
| Bugünkü işlerim: Sunum, Alışveriş, Test yaz | Tamamlanan işleri işaretle ve yenilerini ekle. |
| Not: Kütüphane saat 15.00 | Metni doğrudan değiştir. |
| Londra saati | Dijital saat ve analog kadran birlikte güncellenir. |
| İstanbul hava durumu | Open-Meteo üzerinden sıcaklık ve rüzgârı getir. |
| 25 dakika odaklan | Başlat, duraklat ve devam et. |
| 8 bardak su takibi | Günlük bardak sayısını değiştir. |
| Grafik: 4, 2, 7, 3, 9 | Sayıları sütunlarla karşılaştır. |

Başlıktan sürükle, sağ alt köşeden boyutlandır. Dar ekranda tek sütuna geçilir, sürükleyerek sıra değiştirilir ve yükseklik ayarlanır. Kalem simgesi düzenlenecek kutuyu seçer. “Başlık: Projem”, “Rengi mor yap”, “Büyüt”, “Sağa taşı” gibi istekler yaz. Çöp kutusuyla sil. Üstteki oklarla oturum içindeki son değişiklikleri geri al veya yinele.

![İlk girişte boş tuval](images/bos-tuval.png)

## Mimari ve sınırlar

- **Arayüz** — HTML, CSS, JavaScript ve SVG. Derleme, sunucu veya kurulum gerektirmez. app.js içindeki bileşenler yalnızca doğrulanmış alanları kullanır. Model metni DOM'a textContent veya value ile geçer. HTML ve JS çıktısı çalıştırılmaz.
- **Yerel model** — engine.js örnek Türkçe cümlelerden kelime ve karakter üçlüleri çıkarır. Ters belge sıklığı ile ağırlıklandırılmış vektörleri kosinüs benzerliğiyle karşılaştırır. Tarih, şehir ve sayı ayrıştırıcıları seçilen türün alanlarını doldurur. Bazı açık kalıplar önceliklidir. Yerel model bir LLM değildir. Sekiz türle sınırlıdır, belirsiz istekleri yanlış yorumlayabilir. Tarihi olmayan geri sayım kullanıcıdan tamamlamasını ister. Desteklenmeyen saat konumlarında cihaz saati kullanılır.
- **İsteğe bağlı LLM** — Ayarlarda kişisel Gemini anahtarı girilirse yeni kutu istekleri Google Gemini 3.1 Flash-Lite modeline gider. Model kimliği, sistem talimatı ve JSON şeması sabit, temperature 0. Geçerli tarih isteğe eklenir. Bu ayarlar her yanıtta birebir eşitliği garanti etmez. composer.js çıktıyı denetler, yerel şemaya dönüştürür ve tekrar doğrular. Düzenlemeler yereldir. Anahtar sadece sayfa belleğinde kalır. Yenileme ile yerel moda dönülür.
- **Maliyet** — Varsayılan yerel çıkarımda sorgu başına 0 USD. İsteğe bağlı Gemini kullanımında varsa ücretsiz kota içinde 0 USD, kotanın dışında [Google tarifesi](https://ai.google.dev/gemini-api/docs/pricing) geçerlidir.
- **Veri** — 12 sütunlu yerleşim ve içerik kullanıcıya göre localStorage'a, açık oturum sessionStorage'a yazılır. PIN denetimi tarayıcıda PBKDF2 ile yapılır. Bu bir yerel profil demosudur. Kutu verileri şifrelenmez, cihaz erişimine karşı koruma veya hesap kurtarma sunmaz. Depolama temizlenince veriler kaybolur. Gerçek parolanı veya hassas bilgi kullanma.
- **Dış servisler** — Hava durumu için şehir ve koordinatlar [Open-Meteo](https://open-meteo.com/) servislerine gider. Web Speech API tarayıcıya göre çevrimiçi çalışabilir. Ağ çağrıları 12 saniye sonra iptal edilir. Hata olduğunda mevcut kutular korunur.

## Çalıştırma ve test

Depoyu indirip index.html dosyasını güncel Chrome veya Edge ile aç. Alternatif olarak proje kökünde `python -m http.server 8000` çalıştırıp [localhost](http://localhost:8000) adresine git. Yayın GitHub Pages üzerinden main dalının kök dizininden yapılır.

```sh
npm test
npm install
npx playwright install chromium
npm run browser
npm run snapshot
```

Node.js 22+ gerekir. Birim testleri bağımlılıksızdır. Playwright varsayılan olarak Chromium kullanır. CHROME ortam değişkeni ile kurulu Chrome'un yolu verilebilir. Referans görüntü Windows, Chrome, 1440 × 900, tr-TR ve Europe/Istanbul ortamında alındı. Piksel karşılaştırması font veya platform değişiminden etkilenebilir. Aynı ortamda yeniden üretmek için UPDATE=1 ortam değişkeniyle tarayıcı testini çalıştır.

| 24 Aralık 2026 – yerel doğrulama | Sonuç |
| --- | --- |
| golden.json, sabit saat, tür ve tüm JSON alanları | 10/10 geçti |
| Hatalı şema, tarih, sınırlar, düzenleme ve Türkçe ekler | 6/6 geçti |
| Playwright ile oturum, ret, altı kutu, taşıma, boyutlandırma, silme, geri alma, yenileme, mobil genişlik | Geçti |
| Altı kutulu sabit ekran, ikinci çalıştırmada birebir PNG karşılaştırması | Geçti |
| Sahte servis yanıtlarıyla şehir bulunamadı, bozuk model yanıtı, HTTP 503 ve zaman aşımı | Geçti |

Testler yerel sınıflandırıcıyı çalıştırır. Gerçek Gemini anahtarı kullanılmadı. Yayın sonrası Opera özel penceresinde canlı siteye giriş, İstanbul için gerçek Open-Meteo verisi, sabitleme ve yenileme sonrası kalıcılık ayrıca doğrulandı. Harici servislerin kullanılabilirliği tarayıcı ve ağ koşullarına bağlıdır.

YZM301 bireysel bonus projesi · Tuna Kara · Geliştirme ve testlerde OpenAI Codex desteği kullanıldı.

