# SkillProof AI — Vercel & Android Deployment Guide

## 1. Deploy Backend on Vercel (`backend/`)
1. Push your repo to GitHub (`https://github.com/AMGURU2007/skillproof.git`).
2. On [Vercel](https://vercel.com), click **Add New → Project** and select the repo.
3. Set **Root Directory** to `backend`.
4. Add environment variables:
   - `DATABASE_URL` — PostgreSQL URL (`postgres://...` or `postgresql://...`, e.g. Neon, Supabase, or Vercel Postgres)
   - `SECRET_KEY` — strong random secret string
   - `USE_SQLITE_FALLBACK` — `false` (recommended with Postgres; automatically falls back to `/tmp` if omitted)
   - `SEED_DEMO_DATA` — `true` (seeds demo Student, Mentor, Admin, challenges & opportunities once)
   - `AI_API_KEY` — *(optional)* OpenAI-compatible key for LLM-assisted preliminary feedback
5. Deploy! Note your backend URL: `https://<your-backend>.vercel.app`.
   Verify at `https://<your-backend>.vercel.app/api/health` and `/docs`.

## 2. Deploy Web Frontend on Vercel (`frontend/`)
1. Create a second Vercel project pointing to the same GitHub repo.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `VITE_API_URL` = `https://<your-backend>.vercel.app/api`
   - `VITE_EXPLAINER_VIDEO_URL` = *(optional CDN override; defaults to `/videos/skillproof-explainer.mp4`)*
4. Deploy! `frontend/vercel.json` handles React Router SPA rewrites, `/videos/*` byte-range streaming, and `/explainers/*` preview assets.

## 3. Build Android App (Expo / EAS APK)
1. Install mobile deps & EAS CLI:
   ```bash
   cd mobile
   npm install
   npm install -g eas-cli
   ```
2. Update `EXPO_PUBLIC_API_URL` inside `mobile/eas.json` (`preview` and `production` profiles) to your deployed Vercel backend URL (`https://<your-backend>.vercel.app/api`).
3. Login and build an installable Android APK:
   ```bash
   eas login
   eas build -p android --profile preview
   ```
4. Download and install the generated `.apk` on any Android phone — or run `npx expo start` to preview instantly in **Expo Go**.
