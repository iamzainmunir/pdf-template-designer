# PDF Template Designer

A visual editor for designing PDF templates. Create multi-page documents, place elements (text, headings, images, tables, shapes), use Handlebars variables for dynamic data, and export to PDF with pixel-accurate layout.

## Features

- **Visual canvas** – Drag-and-drop elements onto a page. Canvas uses the same layout and CSS as the generated PDF so what you see matches the output.
- **Multi-page** – Add/remove pages, switch page size (A4, Letter) and orientation (portrait/landscape).
- **Elements** – Heading, text, button, image, divider, spacer, shape, table, page number. Elements can be resized and repositioned.
- **Dynamic data** – Mark text or images as dynamic and bind Handlebars variables (e.g. `{{customer_name}}`). Preview with sample values in the Variables panel.
- **Loops & conditionals** – Repeater and conditional blocks for list/conditional content in templates.
- **PDF preview** – Generate and download PDF from the current design. Uses Puppeteer (Chromium) on the backend for accurate rendering.
- **Templates** – Save and load designs (requires MongoDB and auth).

## Tech stack

| Layer   | Stack |
|--------|--------|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, Zustand, @dnd-kit |
| Backend  | Node.js, Express, MongoDB (Mongoose), JWT auth |
| PDF      | Handlebars (templates), Puppeteer (render) |

## Prerequisites

- **Node.js** 18+ and npm
- **MongoDB** – local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free tier is enough)

## Setup

### 1. Clone and install

```bash
git clone https://github.com/iamzainmunir/pdf-template-designer.git
cd pdf-template-designer
npm install
```

### 2. Environment

**Backend** – copy the example env and set your values:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

- **MONGODB_URI** – Connection string. For Atlas: replace `USER`, `PASSWORD`, and `CLUSTER` with your cluster hostname (e.g. `cluster0.xxxxx.mongodb.net` from Atlas → Clusters → Connect → Drivers).
- **JWT_SECRET** – Any long random string for signing tokens.
- **PORT** – Optional; default is `3001`.

**Frontend** (optional):

- Create `frontend/.env` and set `VITE_API_URL=http://localhost:3001` if you need requests to hit the backend directly (e.g. to avoid proxy issues with PDF binary responses).

### 3. Run

```bash
npm run dev
```

- Frontend: **http://localhost:5173**
- Backend: **http://localhost:3001**

## How to use

### Designer

1. **Open the designer** – From the app home, go to the designer (e.g. “New template” or open an existing one).
2. **Canvas** – The white area is the page. Use **Fit to view** in the toolbar to see the full page; zoom (50% / 75% / 100% / Fit) as needed.
3. **Add elements** – From the left sidebar, drag **Heading**, **Text**, **Button**, **Image**, etc. onto the canvas. Drop where you want; you can move and resize afterward.
4. **Select & edit** – Click an element to select it. Use the right **Properties** panel to change content, font, size, colors, and (for text/button/image) to turn on **Dynamic** and set a variable name (e.g. `customer_name`).
5. **Variables** – In **Preview variables**, set sample values for `{{variableName}}` so you can see them on the canvas and in PDF preview.
6. **PDF preview** – Use **Preview** / **Generate PDF** to render the current design with variable substitution. You can **Download PDF** or **Save HTML** / **Save payload** for debugging.
7. **Save** – If you’re signed in and the backend is configured, save the template so you can load it later.

### Tips

- **Positioning** – The canvas uses the same HTML/CSS as the PDF. Place elements where you want them; the exported PDF matches.
- **Margins** – Set page margins (e.g. 0 or 40px) in the **PAGE** section of the properties panel. The dashed rectangle on the canvas shows the content area when margins are set.
- **PDF not generating** – Ensure a browser is available for Puppeteer (see [PDF generation](#pdf-generation) below).

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | Yes | MongoDB connection string (Atlas or local). |
| `JWT_SECRET` | Yes | Secret used to sign JWT tokens. |
| `PORT` | No | Server port (default `3001`). |
| `PUPPETEER_EXECUTABLE_PATH` | No | Path to Chrome/Chromium if not using Puppeteer’s bundled browser. |
| `UPLOAD_PATH` | No | Directory for uploaded assets (default `backend/uploads`). |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | No | Backend base URL (e.g. `http://localhost:3001`). Use if the Vite proxy causes issues with PDF download. |

## Scripts

From the **project root**:

| Command | Description |
|--------|-------------|
| `npm run dev` | Start frontend (Vite) and backend (Express) in development. |
| `npm run build` | Build frontend and backend. |
| `npm run lint` | Lint all workspaces. |
| `npm run lint:fix` | Lint and auto-fix. |
| `npm run format` | Format code with Prettier. |
| `npm run format:check` | Check formatting. |

**Frontend only** (from `frontend/` or `npm run … --workspace=frontend`):

- `npm run dev` – Vite dev server
- `npm run build` – TypeScript + Vite build
- `npm run preview` – Preview production build
- `npm run test` – Run Vitest

**Backend only** (from `backend/` or `npm run … --workspace=backend`):

- `npm run dev` – Run with tsx watch
- `npm run build` – Compile TypeScript to `dist/`
- `npm start` – Run `node dist/index.js`

## PDF generation

PDFs are rendered by the backend using **Puppeteer** (Chromium).

1. **Recommended** – From the `backend/` folder run once:
   ```bash
   npx puppeteer browsers install chrome
   ```
   Puppeteer will use this browser automatically.

2. **Fallback** – If you don’t run the command above, the backend will try to use Chrome or Edge from the default install location. For a custom path, set `PUPPETEER_EXECUTABLE_PATH` in `backend/.env`.

If no browser is available, the app still runs; only the PDF preview/download will fail until one of the above is done.

## Project structure

```
pdf-designer/
├── frontend/           # React app
│   ├── src/
│   │   ├── components/ # Designer UI (Canvas, sidebars, modals)
│   │   ├── lib/        # Handlebars generator, defaults, validation
│   │   ├── pages/      # Routes (designer, template list, assets)
│   │   ├── store/      # Zustand (designer, auth)
│   │   └── types/      # TypeScript types
│   └── ...
├── backend/            # Express API
│   ├── src/
│   │   ├── routes/     # auth, templates, assets
│   │   ├── db/         # Mongoose models, connect
│   │   ├── middleware/ # JWT auth
│   │   └── lib/        # Chrome path for Puppeteer
│   └── ...
├── package.json        # Workspaces (frontend, backend)
└── README.md
```

## Deployment

- **Frontend** – Build with `npm run build --workspace=frontend` and deploy the `frontend/dist` folder to Vercel, Netlify, or Cloudflare Pages. Set `VITE_API_URL` to your backend URL if needed.
- **Backend** – Deploy to Railway, Render, Fly.io, or a VPS. Set `CORS` (or equivalent) to your frontend origin. Use env vars for `MONGODB_URI`, `JWT_SECRET`, and optional asset storage. PDF generation needs Puppeteer/Chromium; avoid serverless for the PDF route unless you use an external browser service (e.g. Browserless).

## License

MIT (or your chosen license).
