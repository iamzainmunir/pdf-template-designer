import { Router } from 'express';
import { isDbConnected } from '../db/connect.js';
import { User, hashPassword, verifyPassword } from '../db/models/User.js';
import { signToken } from '../middleware/auth.js';

const DB_MSG = 'Database not available. Set MONGODB_URI in .env and ensure MongoDB is running.';

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_MSG });
    return;
  }
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password required' });
      return;
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }
    const passwordHash = await hashPassword(password);
    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash,
    });
    const token = signToken({ userId: user._id.toString(), email: user.email });
    res.json({ token, user: { id: user._id, email: user.email } });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

authRouter.post('/login', async (req, res) => {
  if (!isDbConnected()) {
    res.status(503).json({ error: DB_MSG });
    return;
  }
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password required' });
      return;
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const token = signToken({ userId: user._id.toString(), email: user.email });
    res.json({ token, user: { id: user._id, email: user.email } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});
