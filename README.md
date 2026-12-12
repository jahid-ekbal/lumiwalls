# lumiwalls

Light up your screen.

## Deploying to Render

1. Connect the repository using `render.yaml` (`New > Blueprint` in the Render Dashboard).
2. Populate all `sync: false` environment variables before the first build (`next.config.ts` validates server and client env vars at build time):
   - `DATABASE_URL`: Neon pooled Postgres connection string (`-pooler`)
   - `DIRECT_URL`: Neon direct Postgres connection string (used by `prisma migrate deploy`)
   - `BETTER_AUTH_SECRET`: 32+ character random secret (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL` and `BETTER_AUTH_ALLOWED_ORIGINS`: your Render URL (e.g. `https://lumiwalls.onrender.com`)
   - `SEED_ADMIN_EMAIL`: primary administrator email address
   - `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET_NAME`: S3-compatible bucket configuration
   - Note: if you change `S3_ENDPOINT` later, trigger a manual rebuild so `Content-Security-Policy` `connect-src` picks up the new origin.
3. Run the initial database seed once against the production database using the same `BETTER_AUTH_SECRET` and `SEED_ADMIN_EMAIL`, plus `SEED_ADMIN_PASSWORD` (16+ characters, never commit):

```bash
bun run seed
```

4. Verify live readiness with `/api/health` (liveness) and `/api/health?db=1` (database connectivity).
