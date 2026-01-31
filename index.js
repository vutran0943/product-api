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

// In-memory payments storage (Cash on Delivery - pay after receiving product)
let payments = [];
let nextPaymentId = 1;

// Payment status constants
const PAYMENT_STATUS = {
    PENDING: "pending",       // Order placed, awaiting delivery
    DELIVERED: "delivered",   // Product delivered, awaiting payment
    PAID: "paid",            // Payment received
    CANCELLED: "cancelled"   // Payment cancelled
};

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

// ==================== PAYMENT ENDPOINTS (Cash on Delivery) ====================

// Payment validation middleware
const validatePayment = (req, res, next) => {
    const { productId, quantity, customerName, shippingAddress } = req.body;

    if (!productId) {
        return res.status(400).json({ error: "Product ID is required" });
    }
    if (!quantity || quantity < 1) {
        return res.status(400).json({ error: "Valid quantity is required" });
    }
    if (!customerName) {
        return res.status(400).json({ error: "Customer name is required" });
    }
    if (!shippingAddress) {
        return res.status(400).json({ error: "Shipping address is required" });
    }

    const product = products.find((p) => p.id === parseInt(productId));
    if (!product) {
        return res.status(404).json({ error: "Product not found" });
    }

    req.product = product;
    next();
};

// GET all payments
app.get("/payments", (req, res) => {
    const { status } = req.query;
    
    if (status) {
        const filteredPayments = payments.filter((p) => p.status === status);
        return res.json(filteredPayments);
    }
    
    res.json(payments);
});

// GET single payment by ID
app.get("/payments/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const payment = payments.find((p) => p.id === id);

    if (!payment) {
        return res.status(404).json({ error: "Payment not found" });
    }

    res.json(payment);
});

// POST create new payment (pending - awaiting delivery)
app.post("/payments", validatePayment, (req, res) => {
    const { productId, quantity, customerName, shippingAddress } = req.body;
    const product = req.product;

    const totalAmount = product.price * quantity;

    const newPayment = {
        id: nextPaymentId++,
        productId: product.id,
        productName: product.name,
        quantity: parseInt(quantity),
        unitPrice: product.price,
        totalAmount,
        customerName,
        shippingAddress,
        status: PAYMENT_STATUS.PENDING,
        createdAt: new Date().toISOString(),
        deliveredAt: null,
        paidAt: null
    };

    payments.push(newPayment);
    res.status(201).json({
        message: "Order created. Payment will be collected upon delivery.",
        payment: newPayment
    });
});

// PUT mark as delivered (product received by customer)
app.put("/payments/:id/deliver", (req, res) => {
    const id = parseInt(req.params.id);
    const payment = payments.find((p) => p.id === id);

    if (!payment) {
        return res.status(404).json({ error: "Payment not found" });
    }

    if (payment.status !== PAYMENT_STATUS.PENDING) {
        return res.status(400).json({ 
            error: `Cannot mark as delivered. Current status: ${payment.status}` 
        });
    }

    payment.status = PAYMENT_STATUS.DELIVERED;
    payment.deliveredAt = new Date().toISOString();

    res.json({
        message: "Product marked as delivered. Awaiting payment from customer.",
        payment
    });
});

// PUT confirm payment (customer paid after receiving product)
app.put("/payments/:id/confirm", (req, res) => {
    const id = parseInt(req.params.id);
    const payment = payments.find((p) => p.id === id);

    if (!payment) {
        return res.status(404).json({ error: "Payment not found" });
    }

    if (payment.status !== PAYMENT_STATUS.DELIVERED) {
        return res.status(400).json({ 
            error: `Cannot confirm payment. Product must be delivered first. Current status: ${payment.status}` 
        });
    }

    payment.status = PAYMENT_STATUS.PAID;
    payment.paidAt = new Date().toISOString();

    res.json({
        message: "Payment confirmed. Transaction complete.",
        payment
    });
});

// PUT cancel payment
app.put("/payments/:id/cancel", (req, res) => {
    const id = parseInt(req.params.id);
    const payment = payments.find((p) => p.id === id);

    if (!payment) {
        return res.status(404).json({ error: "Payment not found" });
    }

    if (payment.status === PAYMENT_STATUS.PAID) {
        return res.status(400).json({ 
            error: "Cannot cancel a completed payment" 
        });
    }

    payment.status = PAYMENT_STATUS.CANCELLED;

    res.json({
        message: "Payment cancelled.",
        payment
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
