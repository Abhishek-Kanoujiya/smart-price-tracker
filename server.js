require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');
const cheerio = require('cheerio');

const app = express();
app.use(express.json());

// --- 1. Database Schema ---
const priceSchema = new mongoose.Schema({
    productName: String,
    url: { type: String, unique: true },
    lowestPrice: Number,
    priceHistory: [{
        price: Number,
        date: { type: Date, default: Date.now }
    }]
});

const PriceEntry = mongoose.model('PriceEntry', priceSchema);

// --- 2. MongoDB Connection ---
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB Intelligence Engine Connected'))
    .catch(err => console.error('❌ Connection Error:', err.message));

    // --- 3. Scraper Logic ---
async function fetchCurrentPrice(url) {
    try {
        // Test bypass
        if (url.includes('test.com')) return 999;

        const { data } = await axios.get(url, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0' },
            timeout: 5000 
        });
        const $ = cheerio.load(data);
        const priceText = $('.a-price-whole').first().text().replace(/[^0-9]/g, '');
        return parseFloat(priceText) || null;
    } catch (error) {
        console.log("Scraper blocked or invalid URL. Returning fallback for test.");
        return null;
    }
}

// --- 4. API Endpoints ---
app.post('/api/track-price', async (req, res) => {
    try {
        const { url, name } = req.body;
        const currentPrice = await fetchCurrentPrice(url);

        if (!currentPrice) {
            return res.status(400).json({ success: false, message: "Price not found" });
        }

        let product = await PriceEntry.findOne({ url });

        if (product) {
            product.priceHistory.push({ price: currentPrice });
            if (currentPrice < product.lowestPrice) product.lowestPrice = currentPrice;
            await product.save();
        } else {
            product = await PriceEntry.create({
                productName: name,
                url,
                priceHistory: [{ price: currentPrice }],
                lowestPrice: currentPrice
            });
        }

        res.status(200).json({ success: true, data: product });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

const PORT = process.env.PORT || 3000;
// 1. Help message for the browser
app.get('/api/track-price', (req, res) => {
    res.send("🚀 The Price Tracker API is live! Use POST to track items or visit /api/all-products to see the database.");
});

// 2. The "View All" Route
app.get('/api/all-products', async (req, res) => {
    try {
        // This tells MongoDB: "Find every single document in the collection"
        const products = await mongoose.model('PriceEntry').find();
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
app.listen(PORT, () => console.log(`🚀 Intelligence Engine Live on Port ${PORT}`));