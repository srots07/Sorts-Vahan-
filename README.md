This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Deploying

Vercel (website + backend, Singapore) with Neon, Supabase Storage, Upstash Redis and Resend. What to connect, which
settings go into Vercel, and how to check them: [docs/DEPLOY.md](docs/DEPLOY.md). `npm run check:services` tests every
connection before you deploy.

## Database

Neon Postgres via Prisma. Full guide, including backups, restore and rebuild: [docs/DATABASE.md](docs/DATABASE.md).

- **Local `.env` points at the Neon `dev` branch, never at `production`.** Use the dev-only role `sv_dev`, and keep `PROTECTED_DATABASE_ENDPOINTS` set to the production endpoint id. The seed, the drift check, the anonymiser and `npm run ci` then refuse production.
- `npm run db:anonymize-dev` replaces personal data on the `dev` branch (and only there) with fake values. Run it after every refresh of `dev` from production.
- **Never run `prisma db push` against production.** Every schema change goes through a migration: `npx prisma migrate dev --name <change>` against a dev database, then `npm run db:deploy`.
- `npm run db:check` fails if `prisma/migrations` no longer produce `prisma/schema.prisma`. It needs `SHADOW_DATABASE_URL`, an empty, disposable database. CI runs it on every pull request.
- `npm run db:seed` only creates the role and permission records. All other data lives in the database (Admin, import scripts). It refuses production and only runs against local databases or ones named in `SEED_ALLOW_REMOTE`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
