const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// In-memory products storage
let products = [
    { id: 1, name: "Laptop", price: 999.99, description: "High-performance laptop" },
    { id: 2, name: "Smartphone", price: 699.99, description: "Latest smartphone model" },
    { id: 3, name: "Headphones", price: 149.99, description: "Wireless noise-canceling headphones" }
];

let nextId = 4;

// GET all products
app.get("/products", (req, res) => {
    res.json(products);
});

// GET single product by ID
app.get("/products/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const product = products.find((p) => p.id === id);

    if (!product) {
        return res.status(404).json({ error: "Product not found" });
    }

    res.json(product);
});

// POST create new product
app.post("/products", (req, res) => {
    const { name, price, description } = req.body;

    if (!name || price === undefined) {
        return res.status(400).json({ error: "Name and price are required" });
    }

    const newProduct = {
        id: nextId++,
        name,
        price: parseFloat(price),
        description: description || ""
    };

    products.push(newProduct);
    res.status(201).json(newProduct);
});

// PUT update product
app.put("/products/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const index = products.findIndex((p) => p.id === id);

    if (index === -1) {
        return res.status(404).json({ error: "Product not found" });
    }

    const { name, price, description } = req.body;

    products[index] = {
        ...products[index],
        name: name || products[index].name,
        price: price !== undefined ? parseFloat(price) : products[index].price,
        description: description !== undefined ? description : products[index].description
    };

    res.json(products[index]);
});

// DELETE product
app.delete("/products/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const index = products.findIndex((p) => p.id === id);

    if (index === -1) {
        return res.status(404).json({ error: "Product not found" });
    }

    const deleted = products.splice(index, 1);
    res.json({ message: "Product deleted", product: deleted[0] });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
