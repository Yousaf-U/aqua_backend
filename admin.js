const express = require('express');
const router = express.Router();
const db = require('./database');
const jwt = require('jsonwebtoken');

// Secret key (must match server.js)
const JWT_SECRET = 'your-super-secret-key-change-this';

// ===== MIDDLEWARE: Check if user is logged in =====
function isAuthenticated(req, res, next) {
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
router.get('/users', isAuthenticated, (req, res) => {
  db.all('SELECT id, username, email, created_at FROM users', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ users: rows });
  });
});

// ===== DELETE A USER =====
router.delete('/users/:id', isAuthenticated, (req, res) => {
  const userId = req.params.id;
  db.run('DELETE FROM users WHERE id = ?', [userId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Could not delete user' });
    }
    res.json({ message: 'User deleted successfully' });
  });
});

module.exports = router;
