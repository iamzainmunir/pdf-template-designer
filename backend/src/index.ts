import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import Handlebars from 'handlebars';
import puppeteer from 'puppeteer';
import { getChromeExecutablePath } from './lib/chromePath.js';
import { connectDb } from './db/connect.js';
import { authRouter } from './routes/auth.js';
import { templatesRouter } from './routes/templates.js';
import { assetsRouter } from './routes/assets.js';

const DEBUG_DIR = path.join(process.cwd(), 'debug');
function ensureDebugDir() {
  if (!fs.existsSync(DEBUG_DIR)) fs.mkdirSync(DEBUG_DIR, { recursive: true });
}
function saveDebugFile(name: string, content: string | Buffer) {
  try {
    ensureDebugDir();
    fs.writeFileSync(path.join(DEBUG_DIR, name), content);
    console.log(`[debug] Saved ${name}`);
  } catch (e) {
    console.warn('[debug] Could not save', name, e);
  }
}

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '5mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRouter);
app.use('/templates', templatesRouter);
app.use('/assets', assetsRouter);

interface RenderPdfBody {
  html: string;
  data?: Record<string, unknown>;
  /** Page size in CSS pixels so the viewport matches and layout is 1:1 (pixel-perfect). */
  pageWidth?: number;
  pageHeight?: number;
}

const launchOptions = {
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
};

/** Launch browser: try Puppeteer cache first (no path), then system Chrome/Edge. No PUPPETEER_EXECUTABLE_PATH needed. */
async function launchBrowser(): Promise<Awaited<ReturnType<typeof puppeteer.launch>> | null> {
  if (process.env.PUPPETEER_EXECUTABLE_PATH?.trim()) {
    try {
      return await puppeteer.launch({
        ...launchOptions,
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH.trim(),
      });
    } catch {
      return null;
    }
  }
  try {
    return await puppeteer.launch(launchOptions);
  } catch {
    // Puppeteer cache missing; try system Chrome/Edge
  }
  const execPath = getChromeExecutablePath();
  if (!execPath) return null;
  try {
    return await puppeteer.launch({ ...launchOptions, executablePath: execPath });
  } catch {
    return null;
  }
}

app.post('/render-pdf', async (req, res) => {
  try {
    const { html, data = {}, pageWidth, pageHeight } = req.body as RenderPdfBody;
    if (!html || typeof html !== 'string') {
      res.status(400).json({ error: 'Missing or invalid html' });
      return;
    }
    const template = Handlebars.compile(html);
    const renderedHtml = template(data);

    saveDebugFile('debug-last-payload.html', html);
    saveDebugFile('debug-last-rendered.html', renderedHtml);

    const w = Number(pageWidth) || 595;
    const h = Number(pageHeight) || 842;

    const browser = await launchBrowser();
    if (!browser) {
      res.status(503).json({
        error:
          'PDF needs a browser. From the backend folder run once: npx puppeteer browsers install chrome (no path needed). Or install Chrome/Edge in the default location.',
      });
      return;
    }
    const page = await browser.newPage();
    await page.setViewport({
      width: Math.round(w),
      height: Math.round(h),
      deviceScaleFactor: 1,
    });
    await page.emulateMediaType('screen');
    await page.setContent(renderedHtml, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      width: `${w}px`,
      height: `${h}px`,
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    await browser.close();

    if (!pdfBuffer || pdfBuffer.length < 100) {
      res.status(500).json({
        error: 'PDF generation produced an empty or invalid file. Check that the template HTML is valid.',
      });
      return;
    }

    saveDebugFile('debug-last-preview.pdf', Buffer.from(pdfBuffer));

    const buffer = Buffer.isBuffer(pdfBuffer) ? pdfBuffer : Buffer.from(pdfBuffer);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename=preview.pdf');
    res.setHeader('Content-Length', String(buffer.length));
    res.end(buffer, 'binary');
  } catch (err) {
    console.error('PDF render error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate PDF',
    });
  }
});

async function start() {
  const uri = process.env.MONGODB_URI;
  if (uri && !uri.includes('CLUSTER')) {
    try {
      await connectDb(uri);
    } catch (err) {
      console.warn('MongoDB connection failed (auth/templates will not work):', err);
    }
  } else if (uri?.includes('CLUSTER')) {
    console.warn(
      'MONGODB_URI still contains "CLUSTER". Replace CLUSTER with your Atlas cluster hostname (e.g. cluster0.abc12.mongodb.net). In Atlas: Clusters → Connect → Drivers → copy the host. Auth and templates disabled until then.'
    );
  }
  app.listen(PORT, () => {
    console.log(`Backend listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
