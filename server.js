const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

/* =========================
   AUTH MIDDLEWARE
========================= */
const requireAuth = (req, res, next) => {
    const token = req.headers['authorization'];

    if (!token) {
        return res.status(401).json({ message: "No token provided" });
    }

    if (token !== "Bearer secret123") {
        return res.status(403).json({ message: "Invalid token" });
    }

    next();
};

/* =========================
   ROOT ROUTE
========================= */
app.get('/', (req, res) => {
    res.send("E-commerce Backend is running ");
});

/* =========================
   LOGIN ROUTE
========================= */
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (username === "admin" && password === "1234") {
        return res.json({
            token: "secret123",
            message: "Login successful"
        });
    }

    return res.status(401).json({ message: "Invalid credentials" });
});

/* =========================
   CREATE PRODUCT
========================= */
app.post('/products', requireAuth, (req, res) => {

    const { name, description, price, category, stock } = req.body;

    if (!name || !description || !price || !category || !stock) {
        return res.status(400).json({ error: "All fields are required" });
    }

    const sql = `
        INSERT INTO products (name, description, price, category, stock)
        VALUES (?, ?, ?, ?, ?)
    `;

    db.run(sql, [name, description, price, category, stock], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.status(201).json({
            id: this.lastID,
            name,
            description,
            price,
            category,
            stock
        });
    });
});

/* =========================
   GET ALL PRODUCTS + FILTERS
========================= */
app.get('/products', requireAuth, (req, res) => {

    const { category, minPrice, maxPrice, search } = req.query;

    let sql = "SELECT * FROM products WHERE 1=1";
    let params = [];

    if (category) {
        sql += " AND category = ?";
        params.push(category);
    }

    if (minPrice) {
        sql += " AND price >= ?";
        params.push(minPrice);
    }

    if (maxPrice) {
        sql += " AND price <= ?";
        params.push(maxPrice);
    }

    if (search) {
        sql += " AND name LIKE ?";
        params.push(`%${search}%`);
    }

    db.all(sql, params, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.json(rows);
    });
});

/* =========================
   GET PRODUCT BY ID
========================= */
app.get('/products/:id', requireAuth, (req, res) => {
    const id = req.params.id;

    db.get("SELECT * FROM products WHERE id = ?", [id], (err, row) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (!row) {
            return res.status(404).json({ message: "Product not found" });
        }

        res.json(row);
    });
});

/* =========================
   UPDATE PRODUCT
========================= */
app.put('/products/:id', requireAuth, (req, res) => {

    const id = req.params.id;
    const { name, description, price, category, stock } = req.body;

    const sql = `
        UPDATE products
        SET name = ?, description = ?, price = ?, category = ?, stock = ?
        WHERE id = ?
    `;

    db.run(sql, [name, description, price, category, stock, id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (this.changes === 0) {
            return res.status(404).json({ message: "Product not found" });
        }

        res.json({ message: "Product updated successfully" });
    });
});

/* =========================
   DELETE PRODUCT
========================= */
app.delete('/products/:id', requireAuth, (req, res) => {

    const id = req.params.id;

    db.run("DELETE FROM products WHERE id = ?", [id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (this.changes === 0) {
            return res.status(404).json({ message: "Product not found" });
        }

        res.json({ message: "Product deleted successfully" });
    });
});

/* =========================
   START SERVER
========================= */
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
