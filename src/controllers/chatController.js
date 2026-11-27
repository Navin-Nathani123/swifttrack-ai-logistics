/**
 * Chat Controller
 * Manages HTTP requests and business logic for Chatbot API endpoints
 */

const geminiService = require('../services/geminiService');
const logisticsService = require('../services/logisticsService');

/**
 * Handle incoming user chat messages
 * POST /api/chat
 */
async function handleChat(req, res) {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string' || message.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Message text is required.'
      });
    }

    const response = await geminiService.generateChatResponse(message.trim(), history || []);

    return res.status(200).json({
      success: true,
      data: {
        reply: response.reply,
        orderData: response.orderData || null,
        source: response.source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    });
  } catch (error) {
    console.error('Error in chat controller:', error);
    return res.status(500).json({
      success: false,
      error: 'An internal server error occurred while processing the chat request.'
    });
  }
}

/**
 * Direct Tracking Lookup
 * GET /api/track/:id
 */
function trackOrder(req, res) {
  try {
    const { id } = req.params;
    const order = logisticsService.getOrder(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: `Order with Tracking ID "${id}" was not found.`
      });
    }

    return res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error tracking order:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to look up tracking details.'
    });
  }
}

/**
 * Get all orders for the demo panel
 * GET /api/orders
 */
function getSampleOrders(req, res) {
  try {
    const orders = logisticsService.getAllOrders();
    return res.status(200).json({
      success: true,
      data: orders
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve orders.'
    });
  }
}

/**
 * Create a new order
 * POST /api/orders
 */
function createOrder(req, res) {
  try {
    const { item, carrier, destination, status, eta, driverName, driverPhone, vehicle, specialInstructions } = req.body;

    if (!item || item.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Item / Product name is required.'
      });
    }

    const newOrder = logisticsService.createOrder({
      item: item.trim(),
      carrier,
      destination,
      status,
      eta,
      driverName,
      driverPhone,
      vehicle,
      specialInstructions
    });

    return res.status(201).json({
      success: true,
      message: `Shipment ${newOrder.trackingId} created successfully!`,
      data: newOrder
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create new order.'
    });
  }
}

/**
 * Reschedule Delivery Slot
 * POST /api/reschedule
 */
function rescheduleOrder(req, res) {
  try {
    const { trackingId, newDate, newSlot } = req.body;
    if (!trackingId || !newDate || !newSlot) {
      return res.status(400).json({
        success: false,
        error: 'trackingId, newDate, and newSlot are required.'
      });
    }

    const result = logisticsService.rescheduleOrder(trackingId, newDate, newSlot);
    if (!result.success) {
      return res.status(404).json({ success: false, error: result.message });
    }

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result.order
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to reschedule order.'
    });
  }
}

/**
 * Calculate Shipping Rates
 * POST /api/rates
 */
function calculateRates(req, res) {
  try {
    const { weightKg, deliverySpeed, originPin, destPin } = req.body;
    const rates = logisticsService.calculateShippingRates({
      weightKg,
      deliverySpeed,
      originPin,
      destPin
    });
    return res.status(200).json({
      success: true,
      data: rates
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to calculate rates.'
    });
  }
}

module.exports = {
  handleChat,
  trackOrder,
  getSampleOrders,
  createOrder,
  rescheduleOrder,
  calculateRates
};
