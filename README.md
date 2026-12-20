# 733.uz — Amir Shukhratov portfolio

O'rmon yashili va oq, yirik yozuv, bitta 3D lenta (three.js). Sahifa aylantirilganda
lenta silliq buriladi va egiladi.

- `src/stage.js` — lenta, har bo'limdagi holati (`POSES`), scroll harakati
- `src/i18n.js` — matnlar: English (asosiy), Русский, O'zbek
- `server.js` — `dist/` ni beradi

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
