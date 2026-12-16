# 733.uz — Amir Shukhratov portfolio

Three.js asosidagi 3D portfolio sayt va kontakt formasi.

## Ishga tushirish

```bash
npm install
npm run dev      # lokal ishlab chiqish (Vite)
npm run build    # dist/ ga yig'ish
npm start        # server.js: dist/ ni beradi + /api/contact
```

## Kontakt formasi

`.env.example` dan `.env` yarating. `TG_BOT_TOKEN` va `TG_CHAT_ID` to'ldirilsa, xabarlar Telegramga keladi.
Har bir xabar `data/messages.jsonl` ga ham yoziladi.

## Deploy (server)

```bash
git pull && npm ci && npm run build && pm2 restart 733-portfolio
```
Nginx `733.uz` → `127.0.0.1:3005` ga proxy qiladi.
