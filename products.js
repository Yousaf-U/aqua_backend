const express = require('express');
const router = express.Router();
const db = require('./database');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-super-secret-key-change-this';

// ===== MIDDLEWARE: Check if user is admin =====
function isAdmin(req, res, next) {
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

// ===== GET ALL PRODUCTS (Public) =====
router.get('/', (req, res) => {
  db.all('SELECT * FROM products ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ products: rows });
  });
});

// ===== ADD A PRODUCT (Admin only) =====
router.post('/', isAdmin, (req, res) => {
  const { name, description, price, image_url } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: 'Name and price are required' });
  }
  db.run(
    'INSERT INTO products (name, description, price, image_url) VALUES (?, ?, ?, ?)',
    [name, description, price, image_url || ''],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Could not add product' });
      }
      res.json({ message: 'Product added successfully!', productId: this.lastID });
    }
  );
});

// ===== DELETE A PRODUCT (Admin only) =====
router.delete('/:id', isAdmin, (req, res) => {
  const id = req.params.id;
  db.run('DELETE FROM products WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Could not delete product' });
    }
    res.json({ message: 'Product deleted successfully' });
  });
});

module.exports = router;
