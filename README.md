# MediQuick

Production-grade full-stack medicine delivery platform (Blinkit/Zepto-style) with:

- **Web**: Next.js 15 + React + TypeScript + Tailwind + shadcn/ui + Zustand + Framer Motion
- **API**: Node.js + Express + TypeScript + PostgreSQL + Prisma + JWT/Google/OTP
- **OCR**: Dedicated microservice (OpenCV preprocessing + Tesseract + parsing)
- **Realtime**: Socket.io for live delivery tracking
- **Infra**: Docker Compose + Nginx + Postgres + Redis (BullMQ-ready)

## Repo layout

- `apps/web` — customer web app + distributor/admin dashboards
- `services/api` — main REST API + Socket.io gateway
- `services/ocr` — OCR + prescription parsing microservice
- `packages/shared` — shared types/utils (DTOs, zod schemas)
- `infra/nginx` — reverse proxy config for production-like local setup

## Quickstart (local)

1. Copy env templates and fill values
2. Start infra
3. Run migrations + seed
4. Start dev servers

Commands:

```bash
docker compose up -d --build
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

## Services

- API: `http://localhost:8080`
- Web: `http://localhost:3000`
- OCR: `http://localhost:8090`

