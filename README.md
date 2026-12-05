# scanova-gui

Next.js web app for Scanova: the admin console and the public viewer (phone and desktop).

Suggested location: `C:\Users\Enggis\Mantix\scanova-gui`

## Stack
Next.js (App Router) · React 19 · TypeScript · Ant Design 6 · lucide-react · qrcode.react · html5-qrcode

## Run locally
```bash
cp .env.example .env.local     # points at the API on http://localhost:8080
npm install
npm run dev                    # http://localhost:3000
```
Start `scanova-service` first, then sign in at `/login` with the admin account from its README.

## Pages
| Route | Screen |
|---|---|
| `/login` | Admin sign-in |
| `/projects` | Projects list, counts, filters, new project |
| `/projects/[id]` | Project files, upload, details, encrypt |
| `/projects/[id]/scanner` | QR code, PNG/SVG/print export, share link, style, recent scans, pause, regenerate, change password |
| `/scanners` | All scanners |
| `/s/[slug]` | What a scanned code opens: project info, then password (works on phone and desktop) |
| `/s/[slug]/files` | Unlocked files: search, filters, download, download all |
| `/s/[slug]/files/[fileId]` | Preview (PDF, images, video, audio, text) and download |
| `/open` | Desktop: upload a QR image, use the webcam, or paste the link |

## Folder structure
```
src/
  app/                 routes (App Router)
    (admin)/           admin pages, wrapped in AdminShell (sidebar + header + login check)
    s/[slug]/          public viewer pages
    open/  login/
  components/
    admin/             AdminShell, modals (new project, encrypt, password)
    viewer/            project info panel, viewer session hook, messages
    common/            Logo, StatusPill, StatCard, FileTypeBadge, Providers
  services/            API calls (auth, projects, scanners, viewer)
  lib/                 fetch client, session storage, formatting, QR export, password tools
  hooks/               useAdminGuard
  theme/               Ant Design theme (graphite + lime)
  types/               shared TypeScript types
```
