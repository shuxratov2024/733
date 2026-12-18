# 733.uz — Amir Shukhratov portfolio

Three.js'da yasalgan kichik Xorazm shahri: har bir bino bitta loyiha, mehmon taksini haydab loyihalarni ochadi.

- `src/city.js` — 3D shahar, taksi, kun va tun
- `src/i18n.js` — barcha matnlar: English (asosiy), Русский, O'zbek
- `src/main.js` — panel, haydash, Telegram xabarini yig'ish, Swaply holati
- `server.js` — `dist/` ni beradi, `/api/status` Swaply ishlayotganini tekshiradi

## Ishga tushirish

```bash
npm install
npm run dev      # lokal ishlab chiqish (Vite)
npm run build    # dist/ ga yig'ish
npm start        # server.js: dist/ ni beradi
```

## Deploy (server)

```bash
git pull && npm ci && npm run build && pm2 restart 733-portfolio
```
Nginx `733.uz` → `127.0.0.1:3005` ga proxy qiladi.
