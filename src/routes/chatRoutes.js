

const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');


router.post('/chat', chatController.handleChat);


router.get('/track/:id', chatController.trackOrder);
router.get('/orders', chatController.getSampleOrders);
router.post('/orders', chatController.createOrder);
router.post('/reschedule', chatController.rescheduleOrder);
router.post('/rates', chatController.calculateRates);


router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'SwiftTrack AI Logistics Assistant API',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
