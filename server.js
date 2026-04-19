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