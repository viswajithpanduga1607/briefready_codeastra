import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Brief, connectDB, User } from './_db.js';
import { buildTesterSeedBriefs } from './_seedBriefs.js';

/**
 * Unified Authentication & Auto-Seeded Demo Tester Endpoint (`POST /api/auth`).
 * Supports:
 *   - action === "signup"
 *   - action === "login"
 *   - action === "tester"
 */

const DEMO_TESTER_EMAIL = 'tester@briefready.demo';
const DEMO_TESTER_PASSWORD = 'BriefReady@2026';
const DEMO_TESTER_USERNAME = 'CodeAstra Tester';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'briefready-codeastra-2026-secret';
}

function signAuthToken(user) {
  return jwt.sign(
    {
      userId: String(user._id),
      email: user.email,
      isDemoTester: Boolean(user.isDemoTester),
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function serializeUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    email: user.email,
    isDemoTester: Boolean(user.isDemoTester),
  };
}

/**
 * Finds or creates the Demo Tester account and seeds 3 realistic sample briefs
 * if the tester currently has 0 briefs in MongoDB.
 */
async function ensureDemoTesterAndSeeds() {
  let testerUser = await User.findOne({ email: DEMO_TESTER_EMAIL });

  if (!testerUser) {
    const passwordHash = await bcrypt.hash(DEMO_TESTER_PASSWORD, 10);
    testerUser = await User.create({
      username: DEMO_TESTER_USERNAME,
      email: DEMO_TESTER_EMAIL,
      passwordHash,
      isDemoTester: true,
    });
  }

  const existingCount = await Brief.countDocuments({ userId: testerUser._id });
  if (existingCount === 0) {
    await Brief.insertMany(buildTesterSeedBriefs(testerUser._id));
  }

  return testerUser;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: `Method ${req.method || 'UNKNOWN'} not allowed. Use POST.` });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Request body must be valid JSON.' });
      }
    }

    const action = typeof body?.action === 'string' ? body.action.trim().toLowerCase() : '';
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!['signup', 'login', 'tester'].includes(action)) {
      return res.status(400).json({ error: 'Invalid auth action. Expected "signup", "login", or "tester".' });
    }

    await connectDB();

    // 1. DEMO TESTER FLOW
    if (action === 'tester') {
      const testerUser = await ensureDemoTesterAndSeeds();
      const token = signAuthToken(testerUser);
      return res.status(200).json({ token, user: serializeUser(testerUser) });
    }

    // 2. SIGN UP FLOW
    if (action === 'signup') {
      if (!username || !email || password.length < 6) {
        return res.status(400).json({
          error: 'Username, valid email, and password (minimum 6 characters) are required.',
        });
      }

      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({
          error: 'An account with this email already exists. Please Sign In instead.',
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const createdUser = await User.create({
        username,
        email,
        passwordHash,
        isDemoTester: false,
      });

      const token = signAuthToken(createdUser);
      return res.status(201).json({ token, user: serializeUser(createdUser) });
    }

    // 3. LOGIN FLOW
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required to sign in.' });
    }

    // Route manual entry of Demo Tester credentials through auto-creation/seeding
    if (email === DEMO_TESTER_EMAIL) {
      if (password !== DEMO_TESTER_PASSWORD) {
        return res.status(401).json({ error: 'Invalid credentials for demo tester account.' });
      }
      const testerUser = await ensureDemoTesterAndSeeds();
      const token = signAuthToken(testerUser);
      return res.status(200).json({ token, user: serializeUser(testerUser) });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);
    return res.status(200).json({ token, user: serializeUser(user) });
  } catch (err) {
    return res.status(500).json({
      error: err?.message || 'Authentication failed due to a server error.',
    });
  }
}
