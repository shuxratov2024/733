# 733.uz — Amir Shukhratov portfolio

Bitta ekran, bitta shrift, bitta rang. Markazda ignalardan iborat 3D devor (three.js):
ignalar joyidan siljimaydi, faqat oldinga chiqib, har bo'limning rasmini hosil qiladi.

- `src/pins.js` — devor va rasmlar (`RELIEFS`, `WORDS`)
- `src/i18n.js` — matnlar: English (asosiy), Русский, O'zbek
- `src/main.js` — bo'limlar, klaviatura, so'z terish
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
