const express = require('express');
const router = express.Router();
const db = require('./database');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-super-secret-key-change-this';

// ===== MIDDLEWARE: Check if user is logged in =====
async function isAuthenticated(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// ===== GET ALL USERS =====
router.get('/users', isAuthenticated, async (req, res) => {
  try {
    const result = await db.query('SELECT id, username, email, created_at FROM users ORDER BY id DESC');
    res.json({ users: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ===== DELETE A USER =====
router.delete('/users/:id', isAuthenticated, async (req, res) => {
  const userId = req.params.id;
  try {
    await db.query('DELETE FROM users WHERE id = $1', [userId]);
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Could not delete user' });
  }
});

module.exports = router;
