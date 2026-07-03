# VoiceIQ — AI Call Analytics Dashboard

Unified dashboard for monitoring AI voice call analytics from **VAPI** and **Retell AI** in real time.

## Features

- Real-time KPI cards & charts (Recharts)
- Call history with search, filter & sort
- Provider-specific log viewers (VAPI / Retell)
- Client management with PIN-based access
- Calendar & CRM integrations
- CSV / JSON data export
- Role-based UI (Admin / Client)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev
```

Open [http://localhost:3006](http://localhost:3006) in your browser.

### Production build

```bash
npm run build
npm run preview   # preview the build locally
```

## Configuration

### Admin login

Default password: `admin123`

> **Change the password** before deploying publicly — edit `src/context/RoleContext.jsx` line 5.

### API credentials

After logging in as Admin, go to **Settings** to add VAPI and/or Retell AI API keys. Credentials are stored in your browser's `localStorage` — they never leave your machine.

### Client access

Admins can create clients (with PIN codes) from the **Clients** page. Clients log in with their email and PIN.

## Tech Stack

| Layer | Library |
|-------|---------|
| Framework | React 18 |
| Routing | React Router v7 |
| Charts | Recharts |
| Build | Vite 5 |
| Data | Browser localStorage + direct API calls |

## Security Notes

- API keys are stored in `localStorage` — do not use this on shared computers
- The admin password is visible in the client-side bundle; this is a local-first tool
- For production, add a backend proxy to keep API keys server-side

## License

MIT
