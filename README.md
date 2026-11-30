# SOW Central

Password-protected dashboard for storing and managing Statement of Work documents by project.

## Features

- Password login (session cookie, 7 days)
- Project folders with SOW counts
- Create, rename, update, and delete projects
- SOWs with description, client, status, version, value, dates, notes
- Custom fields you can add/edit/remove per SOW
- Upload / download / replace SOW document files
- Rename SOW names independently of files

## Setup

1. Copy env values (already created as `.env` for local use):

```bash
DATABASE_URL="file:./dev.db"
APP_PASSWORD="your-secure-password"
SESSION_SECRET="generate-a-long-random-secret-at-least-32-chars"
```

2. Install and migrate:

```bash
npm install
npx prisma migrate dev
```

3. Run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with `APP_PASSWORD`.

Default local password: `sow-central` (change this in `.env`).
