# 733.uz — Amir Shukhratov portfolio

Three.js asosidagi 3D portfolio sayt. Tillar: English (asosiy), Русский, O'zbek — matnlar `src/i18n.js` da.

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
