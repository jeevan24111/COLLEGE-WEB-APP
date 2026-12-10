# Deployment Guide

## 1. Backend (Supabase Project)
1. Link CLI to your hosted Supabase project:
   ```bash
   supabase link --project-ref <your-project-ref>
   ```
2. Push PostgreSQL migrations and seed data:
   ```bash
   supabase db push
   ```
3. Deploy Edge Functions (`provision-user` and `update-user-status`):
   ```bash
   supabase functions deploy provision-user
   supabase functions deploy update-user-status
   ```

## 2. Frontend (Vite Static SPA Build)
The Vite build outputs purely static assets to `dist/` with zero Node.js server runtime requirements:
```bash
npm run build
```
Deploy `dist/` to any static host or CDN (Cloudflare Pages, Vercel Static, Netlify, Nginx) with SPA fallback rewrite `/* -> /index.html` and environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_ENABLE_DEMO_MODE=false`
