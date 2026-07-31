process.env.NODE_NO_WARNINGS = '1';

require('dotenv').config();

const express = require('express');
const app = express();
const cors = require('cors');
const path = require('path');
const PORT = process.env.PORT || 5000;
const db = require('./database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const adminRoutes = require('./admin');
const productRoutes = require('./products');
const orderRoutes = require('./orders');
const statsRoutes = require('./admin-stats');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const JWT_SECRET = 'your-super-secret-key-change-this';

// ===== CORS =====
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// ===== SERVE FRONTEND FILES (YOUR WEBSITE FOLDER) =====
app.use(express.static(path.join(__dirname, '../website')));

// ===== TEST ROUTE =====
app.get('/api/test', (req, res) => {
  res.json({ message: 'Aquamarine API is running!' });
});

// ===== SIGNUP ROUTE =====
app.post('/api/signup', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.query(
      'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id',
      [username, email, hashedPassword]
    );

    res.json({ message: 'User created successfully!', userId: result.rows[0].id });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Username or email already exists' });
    }
    res.status(500).json({ error: 'Server error' });
  }
});

// ===== LOGIN ROUTE =====
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful!',
      token: token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ===== GET PROFILE =====
app.get('/api/profile', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ user: decoded });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// ===== UPDATE PROFILE =====
app.put('/api/profile', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.id;
    const { username, email, password } = req.body;

    if (!username || !email) {
      return res.status(400).json({ error: 'Username and email are required' });
    }

    let query = 'UPDATE users SET username = $1, email = $2';
    let params = [username, email];

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      query += ', password = $3';
      params.push(hashedPassword);
    }

    query += ' WHERE id = $' + (params.length + 1);
    params.push(userId);

    await db.query(query, params);
    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Could not update profile' });
  }
});

// ===== ADMIN ROUTES =====
app.use('/api/admin', adminRoutes);

// ===== PRODUCT ROUTES =====
app.use('/api/products', productRoutes);

// ===== ORDER ROUTES =====
app.use('/api/orders', orderRoutes);

// ===== STATS ROUTES =====
app.use('/api/admin/stats', statsRoutes);

// ===== CREATE CHECKOUT SESSION (STRIPE) =====
app.post('/api/create-checkout-session', async (req, res) => {
  try {
    const { items } = req.body;

    const lineItems = items.map(item => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.name,
        },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
      line_items: lineItems,
      mode: 'payment',
      managed_payments: { enabled: false },
      success_url: 'http://localhost:5000/success.html',
      cancel_url: 'http://localhost:5000/cart.html',
    });

    res.json({ url: session.url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== FRONTEND ROUTES (Catch-all for your website) =====
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../website/index.html'));
});

// ===== SUPPRESS WARNINGS =====
const originalEmit = process.emit;
process.emit = function(name, data, ...args) {
  if (name === 'warning') {
    return false;
  }
  return originalEmit.apply(this, arguments);
};

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
