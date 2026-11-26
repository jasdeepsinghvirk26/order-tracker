const express = require('express');
const cors = require('cors');
require('dotenv').config();
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Test route: is the server alive?
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Get all orders, with the assigned employee's name
app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.id, o.customer_name, o.status, o.pickup_time,
             o.assigned_to, e.name AS assigned_name
      FROM orders o
      LEFT JOIN employees e ON o.assigned_to = e.id
      ORDER BY o.pickup_time ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});