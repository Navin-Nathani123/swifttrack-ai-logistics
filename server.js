/**
 * Server.js - Main Application Entry Point
 * E-Commerce Logistics & Last-Mile Delivery Assistant
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./src/config/config');
const chatRoutes = require('./src/routes/chatRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Static Frontend Assets (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api', chatRoutes);

// Fallback to index.html for single-page routing (Express 4 & 5 compatible)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start HTTP Server when executed directly
if (require.main === module) {
  const PORT = config.port;
  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 SwiftTrack AI - Logistics & Last-Mile Assistant`);
    console.log(`📦 Server running at: http://localhost:${PORT}`);
    console.log(`🌐 Mode: ${config.environment}`);
    console.log(`🔑 Gemini Key Configured: ${Boolean(config.geminiApiKey && config.geminiApiKey !== 'your_gemini_api_key_here')}`);
    console.log(`====================================================`);
  });
}

module.exports = app;
