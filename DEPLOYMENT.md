# Ücretsiz Deploy Rehberi

## Claude için kesin talimat

Bu repoyu deploy ederken aşağıdaki kurallara kesinlikle uy:

- Kullanıcıdan kredi/banka kartı isteme ve kart eklenmesini gerektiren platform kullanma.
- Ücretli plan, deneme süresi sonunda ücretlenen plan veya kullandıkça öde kaynağı oluşturma.
- Otomatik plan yükseltme, ücretli eklenti, ücretli veritabanı, ücretli domain ya da ücretli GPU açma.
- Hesapta ödeme yöntemi zaten kayıtlı olsa bile ücret doğurabilecek hiçbir kaynak oluşturma.
- Seçilen platformun ücretsiz kotasını ve fiyat ekranını deploy anında kontrol et. Toplam maliyet açıkça `0` değilse işlemi durdur.
- Ücretsiz kota bittiğinde ücret çıkarmak yerine servisin durmasını/uykuya geçmesini tercih et.
- AI/Ollama'yı ücretsiz barındırmak mümkün değilse ücretli GPU kullanma. Siteyi AI çevrimdışı olacak şekilde statik deploy et.
- Öncelik: GitHub'dan ücretsiz statik deploy. Build komutu `npm ci && npm run build`, çıktı klasörü `dist`.
- Deploy sonunda kullanılan platformu, public URL'yi ve ücretin neden `0` olduğunu kullanıcıya bildir.
- Herhangi bir adım ödeme onayı veya yeni yetki gerektiriyorsa devam etmeden kullanıcıya sor.

Bu talimatların herhangi biri platformun varsayılan ayarıyla çelişirse güvenli ve ücretsiz
olan ayarı seç. Ücretsiz seçenek yoksa deploy yapma; durumu kullanıcıya bildir.

Bu proje ücret ödemeden iki şekilde kullanılabilir. Bir hosting sağlayıcısına
kayıt olurken kart istemeyen ve **ücretsiz plan** sunan seçeneği kullanın; ücretsiz
planların şartları zamanla değişebildiği için onay ekranında ücretin `0` olduğunu
kontrol edin.

## Seçenek 1 — Ücretsiz statik deploy (en kolay)

Bu seçenek ücretsiz bir statik site servisinde çalışır. Sitenin arayüzü, demo
verileri, öneriler, anketler ve tarayıcıda saklanan özellikler çalışır. Ayrı bir
Node sunucusu ve Ollama olmadığı için yapay zekâ özellikleri **AI Offline** görünür.

Platform ayarları:

```text
Framework: Vite (veya Other)
Build command: npm ci && npm run build
Publish / output directory: dist
Node version: 20
```

Bu yöntemde environment variable eklemek gerekmez. Repo GitHub'a yüklendikten
sonra ücretsiz statik site sağlayıcısında **Import from GitHub** seçilip yukarıdaki
ayarlar girilir.

## Seçenek 2 — AI dahil, tamamen ücretsiz yerel yayın

Ollama ücretsizdir fakat modeli çalıştırmak için işlemci/RAM/GPU gerekir. Ücretsiz
bulut servisleri genellikle sürekli çalışan Ollama/GPU sağlamaz. Hiç ücret
ödemeden AI kullanmanın güvenilir yolu, uygulamayı ve Ollama'yı arkadaşının kendi
bilgisayarında çalıştırmaktır.

Gerekenler:

- Node.js 20
- Ollama
- `qwen3:4b` modeli

Kurulum ve çalıştırma:

```bash
git clone REPO_ADRESI
cd voiceofcyprus
npm ci
ollama pull qwen3:4b
npm run build
npm start
```

Ardından `http://127.0.0.1:3001` açılır. Aynı Wi-Fi ağındaki başka cihazlara
açılacaksa `.env` oluşturulup `API_HOST=0.0.0.0` yapılabilir; internet üzerinden
erişime açmadan önce güvenlik ve kimlik doğrulama eklenmelidir.

## Ücretsiz Node hosting kullanılırsa

Kart istemeyen ücretsiz bir Node servisi bulunursa şu ayarlar kullanılabilir:

```text
Build command: npm ci && npm run build
Start command: npm start
Health check: /api/health
```

Environment variables:

```text
NODE_ENV=production
```

Platform `PORT` değerini otomatik verir. `API_HOST` girilmezse production'da
otomatik olarak `0.0.0.0` kullanılır. Ücretsiz servis uykuya geçebilir ve Ollama
ayrı, erişilebilir bir sunucuda değilse AI özellikleri çalışmaz; site yine açılır.

## Docker ile yerelde çalıştırma

```bash
docker build -t voice-of-cyprus .
docker run --rm -p 3001:3001 \
  -e NODE_ENV=production \
  -e PORT=3001 \
  -e OLLAMA_URL=http://host.docker.internal:11434 \
  voice-of-cyprus
```

Kontrol adresleri:

```text
http://127.0.0.1:3001/api/health
http://127.0.0.1:3001/api/ai/status
```

## Güvenlik

- Gerçek `.env` dosyasını GitHub'a yüklemeyin; yalnızca `.env.example` yüklenir.
- API anahtarlarını veya şifreleri kaynak koda yazmayın.
- `demo2026` yalnızca arayüz demosudur; gerçek güvenlik/kimlik doğrulama değildir.
- `node_modules`, `dist`, loglar ve özel anahtarlar `.gitignore` ile hariç tutulur.
