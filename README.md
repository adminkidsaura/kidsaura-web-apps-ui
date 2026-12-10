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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
# Docker and ECR

Build and run the production app locally with Docker Compose:

1. Copy `.env.example` to `.env` and set your Supabase URL and keys. Set
   `NEXT_PUBLIC_SITE_URL` to the URL users will use in production when deploying.
2. Run `docker compose up --build`.
3. Open `http://localhost:3000`.

The `NEXT_PUBLIC_*` settings are passed as Docker build arguments and are
included in the browser bundle at image build time. For ECR, build the image
with the correct public settings for its target environment, then tag and push
it. Changing these settings requires rebuilding the image. These values are
public by design; never put secret keys in `NEXT_PUBLIC_*` variables.

At deployment, set `SUPABASE_SECRET_KEY`, `RESEND_API_KEY`, and
`KIDSAURA_EMAIL_FROM` in the container's runtime environment. For ECS, provide
secret values through the task definition's Secrets configuration (backed by
AWS Secrets Manager or Systems Manager Parameter Store), rather than baking
them into the image. The public settings can also be supplied at runtime for
server-side code, while the browser bundle continues to use the values from
image build time.
