# Shine Group

A modern MERN cleaning business management dashboard for daily cleaning records and expenses.

## Requirements

- Node.js 18+
- MongoDB local instance or MongoDB Atlas

## Setup

1. Install dependencies:

```bash
npm install
npm run install:all
```

2. Create `server/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/cleanledger_business
PORT=5000
CLIENT_URL=http://localhost:5173
```

For MongoDB Atlas, set `MONGODB_URI` to your Atlas connection string.

3. Optionally create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

4. Start MongoDB locally, then run:

```bash
npm run dev
```

Open `http://localhost:5173`.

## Production build

```bash
npm run build
npm start
```

The API is available at `http://localhost:5000/api`.
