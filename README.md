# GreenNest

A responsive GreenNest marketplace built with Next.js App Router, TypeScript, Tailwind CSS, and Prisma. Local development uses SQLite. The seeded catalog includes 22 demo products across indoor plants, outdoor plants, seeds, pots, and tools. Product photos are bundled locally in `public/images/`, including additional Unsplash images for the expanded catalog.

## Local development

1. Install dependencies with `npm install`.
2. Set `DATABASE_URL="file:./dev.db"` and a private `JWT_SECRET` in `.env`.
3. Run `npx prisma migrate dev --name init` and `npx prisma db seed`.
4. Start the app with `npm run dev`, then visit http://localhost:3000.

The SQLite database is stored at `prisma/dev.db`. The PostgreSQL production schema is maintained separately at `prisma/postgres/schema.prisma` so local development works without a hosted database.

## Deploying to Vercel

Attach a hosted PostgreSQL database and use the separate production schema at `prisma/postgres/schema.prisma`. Set the Vercel Build Command to `npm run build:vercel`; it generates the PostgreSQL client, applies `prisma/postgres/migrations`, seeds the catalog, and builds Next.js.

Configure these Vercel environment variables for Production (and Preview if desired):

- `DATABASE_URL`: PostgreSQL connection string supplied by the database provider.
- `JWT_SECRET`: a private random secret of at least 32 characters.
- `ADMIN_PASSWORD`: a private initial admin password of at least 16 characters. Do not reuse a demo password.
- `ADMIN_EMAIL`: optional; defaults to `admin@greennest.com`.

Production seeding gives demo customer/vendor accounts random inaccessible passwords and hides the public demo-login buttons. The admin is initialized with `ADMIN_EMAIL` and `ADMIN_PASSWORD`; the password is not committed to the repository.

## Local demo accounts

All local demo accounts use `password123`. Do not use these credentials in production.

| Role | Email |
| --- | --- |
| Customer | `customer@greennest.com` |
| Vendor | `vendor@greennest.com` |
| Admin | `admin@greennest.com` |

## Useful commands

- `npm run build` - production build using the local SQLite Prisma client
- `npm run lint` - ESLint
- `npx prisma migrate dev --name init` - apply local schema migrations
- `npx prisma db seed` - create or refresh local demo catalog and accounts
- `npm run build:vercel` - migrate and build for Vercel using PostgreSQL

The API uses HTTP-only JWT session cookies. Use a high-entropy `JWT_SECRET` before deploying.
