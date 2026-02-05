import { Router } from 'express';
import { Template } from '../db/models/Template.js';
import { isDbConnected } from '../db/connect.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import type { AuthPayload } from '../middleware/auth.js';

interface ReqWithAuth { auth?: AuthPayload }

const DB_UNAVAILABLE_MSG = 'Database not available. Set MONGODB_URI in .env and ensure MongoDB is running.';

export const templatesRouter = Router();

templatesRouter.get('/', optionalAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_UNAVAILABLE_MSG });
    return;
  }
  try {
    const auth = (req as ReqWithAuth).auth;
    const mine = req.query.mine === 'true';
    if (mine && auth?.userId) {
      const list = await Template.find({ userId: auth.userId })
        .sort({ updatedAt: -1 })
        .lean();
      res.json(list);
      return;
    }
    const list = await Template.find({ visibility: 'public' })
      .sort({ updatedAt: -1 })
      .lean();
    res.json(list);
  } catch (err) {
    console.error('Templates list error:', err);
    res.status(500).json({ error: 'Failed to list templates' });
  }
});

templatesRouter.get('/:id', optionalAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_UNAVAILABLE_MSG });
    return;
  }
  try {
    const template = await Template.findById(req.params.id).lean();
    if (!template) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }
    const auth = (req as ReqWithAuth).auth;
    if (template.visibility === 'private' && template.userId.toString() !== auth?.userId) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }
    res.json(template);
  } catch (err) {
    console.error('Template get error:', err);
    res.status(500).json({ error: 'Failed to get template' });
  }
});

templatesRouter.post('/', requireAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_UNAVAILABLE_MSG });
    return;
  }
  try {
    const auth = (req as ReqWithAuth).auth!;
    const { name, description, visibility, pages, globalVariables } = req.body;
    const doc = await Template.create({
      name: name ?? 'Untitled',
      description: description ?? '',
      userId: auth.userId,
      visibility: visibility ?? 'private',
      pages: pages ?? [],
      globalVariables: globalVariables ?? {},
    });
    res.status(201).json(doc);
  } catch (err) {
    console.error('Template create error:', err);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

templatesRouter.put('/:id', requireAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_UNAVAILABLE_MSG });
    return;
  }
  try {
    const auth = (req as ReqWithAuth).auth!;
    const template = await Template.findById(req.params.id);
    if (!template) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }
    if (template.userId.toString() !== auth.userId) {
      res.status(403).json({ error: 'Not allowed to edit this template' });
      return;
    }
    const { name, description, visibility, pages, globalVariables } = req.body;
    if (name != null) template.name = name;
    if (description != null) template.description = description;
    if (visibility != null) template.visibility = visibility;
    if (pages != null) template.pages = pages;
    if (globalVariables != null) template.globalVariables = globalVariables;
    await template.save();
    res.json(template);
  } catch (err) {
    console.error('Template update error:', err);
    res.status(500).json({ error: 'Failed to update template' });
  }
});

templatesRouter.post('/:id/clone', requireAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_UNAVAILABLE_MSG });
    return;
  }
  try {
    const auth = (req as ReqWithAuth).auth!;
    const original = await Template.findById(req.params.id).lean();
    if (!original) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }
    if (original.visibility !== 'public' && original.userId.toString() !== auth.userId) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }
    const doc = await Template.create({
      name: `${original.name} (copy)`,
      description: original.description,
      userId: auth.userId,
      visibility: 'private',
      pages: original.pages,
      globalVariables: original.globalVariables ?? {},
    });
    res.status(201).json(doc);
  } catch (err) {
    console.error('Template clone error:', err);
    res.status(500).json({ error: 'Failed to clone template' });
  }
});

templatesRouter.delete('/:id', requireAuth, async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_UNAVAILABLE_MSG });
    return;
  }
  try {
    const auth = (req as ReqWithAuth).auth!;
    const template = await Template.findById(req.params.id);
    if (!template) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }
    if (template.userId.toString() !== auth.userId) {
      res.status(403).json({ error: 'Not allowed to delete this template' });
      return;
    }
    await Template.findByIdAndDelete(req.params.id);
    res.status(204).send();
  } catch (err) {
    console.error('Template delete error:', err);
    res.status(500).json({ error: 'Failed to delete template' });
  }
});
