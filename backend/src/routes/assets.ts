import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { isDbConnected } from '../db/connect.js';
import { Asset } from '../db/models/Asset.js';
import { requireAuth } from '../middleware/auth.js';
import type { AuthPayload } from '../middleware/auth.js';

const DB_MSG = 'Database not available. Set MONGODB_URI in .env and ensure MongoDB is running.';

const UPLOAD_DIR = process.env.UPLOAD_PATH ?? path.join(process.cwd(), 'uploads');
const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_FONT = 2 * 1024 * 1024;

try {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
} catch {
  // ignore
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || path.extname(file.mimetype);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: Math.max(MAX_IMAGE, MAX_FONT) },
  fileFilter: (_req, file, cb) => {
    const allowed =
      file.mimetype.startsWith('image/') ||
      file.mimetype === 'font/woff2' ||
      file.mimetype === 'font/woff' ||
      file.mimetype === 'font/ttf' ||
      file.mimetype === 'application/font-woff2' ||
      file.mimetype === 'application/font-woff' ||
      file.mimetype === 'application/x-font-ttf';
    if (allowed) cb(null, true);
    else cb(new Error('Invalid file type'));
  },
});

export const assetsRouter = Router();

assetsRouter.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_MSG });
    return;
  }
  try {
    const auth = (req as unknown as { auth: AuthPayload }).auth!;
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const isImage = file.mimetype.startsWith('image/');
    const assetType = isImage ? 'image' : 'font';
    if (isImage && file.size > MAX_IMAGE) {
      fs.unlinkSync(file.path);
      res.status(400).json({ error: 'Image too large (max 5MB)' });
      return;
    }
    if (!isImage && file.size > MAX_FONT) {
      fs.unlinkSync(file.path);
      res.status(400).json({ error: 'Font too large (max 2MB)' });
      return;
    }
    const doc = await Asset.create({
      userId: auth.userId,
      name: req.body.name ?? file.originalname ?? file.filename,
      type: assetType,
      mimeType: file.mimetype,
      path: file.filename,
    });
    res.status(201).json({
      id: doc._id,
      name: doc.name,
      type: doc.type,
      mimeType: doc.mimeType,
      url: `/assets/${doc._id}`,
    });
  } catch (err) {
    console.error('Asset upload error:', err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

assetsRouter.get('/', requireAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_MSG });
    return;
  }
  try {
    const auth = (req as unknown as { auth: AuthPayload }).auth!;
    const list = await Asset.find({ userId: auth.userId }).sort({ createdAt: -1 }).lean();
    res.json(
      list.map((a) => ({
        id: a._id,
        name: a.name,
        type: a.type,
        mimeType: a.mimeType,
        url: `/assets/${a._id}`,
      }))
    );
  } catch (err) {
    console.error('Assets list error:', err);
    res.status(500).json({ error: 'Failed to list assets' });
  }
});

assetsRouter.get('/:id', requireAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_MSG });
    return;
  }
  try {
    const auth = (req as unknown as { auth: AuthPayload }).auth!;
    const asset = await Asset.findById(req.params.id);
    if (!asset) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }
    if (asset.userId.toString() !== auth.userId) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }
    const filePath = path.join(UPLOAD_DIR, asset.path);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.setHeader('Content-Type', asset.mimeType);
    res.sendFile(filePath);
  } catch (err) {
    console.error('Asset get error:', err);
    res.status(500).json({ error: 'Failed to get asset' });
  }
});

assetsRouter.delete('/:id', requireAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_MSG });
    return;
  }
  try {
    const auth = (req as unknown as { auth: AuthPayload }).auth!;
    const asset = await Asset.findById(req.params.id);
    if (!asset) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }
    if (asset.userId.toString() !== auth.userId) {
      res.status(403).json({ error: 'Not allowed' });
      return;
    }
    const filePath = path.join(UPLOAD_DIR, asset.path);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await Asset.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (err) {
    console.error('Asset delete error:', err);
    res.status(500).json({ error: 'Failed to delete asset' });
  }
});
