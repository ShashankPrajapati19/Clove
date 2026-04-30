# Frontend (Next.js) — did-identity-project

Local development:

1. Copy env example and set your preferred IPFS provider and credentials:

```bash
cp frontend/.env.example frontend/.env.local
# edit frontend/.env.local and set NEXT_PUBLIC_IPFS_PROVIDER to one of: local, web3, pinata, mock
# if using web3.storage, set NEXT_PUBLIC_WEB3STORAGE_TOKEN
# if using pinata, set NEXT_PUBLIC_PINATA_API_KEY and NEXT_PUBLIC_PINATA_SECRET_API_KEY
```

2. Install deps and run dev server from the `frontend` folder:

```bash
cd frontend
npm install
npm run dev
```

Notes:
- The frontend expects `NEXT_PUBLIC_PINATA_API_KEY` and `NEXT_PUBLIC_PINATA_SECRET_API_KEY` for client-side uploads to Pinata. For production, prefer a server-side pinning proxy to avoid exposing secrets.
- Connect MetaMask to send transactions (the contract address in `lib/contract.js` is the local Hardhat default).
- Authentication is DB-backed and secure:
  - Users must exist in the embedded database (`frontend/data/users.db`) and provide correct password.
  - Login methods: `email` + password, `phone` (`+91` + 10 digits) + password, and real Google OAuth for Gmail.
  - Google OAuth requires both `GOOGLE_CLIENT_ID` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
  - Set `ADMIN_SETUP_KEY` in `frontend/.env.local` for admin user provisioning.
  - Create users using `POST /api/auth/admin/create-user` with header `x-admin-key: <ADMIN_SETUP_KEY>`.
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
