

const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/orders.json');

let ordersDatabase = {};

function loadOrders() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      ordersDatabase = JSON.parse(raw);
    } else {
      ordersDatabase = {};
    }
  } catch (err) {
    console.error('Error loading orders from disk:', err.message);
    ordersDatabase = {};
  }
}


function saveOrders() {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(ordersDatabase, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving orders to disk:', err.message);
  }
}


loadOrders();


function extractTrackingId(text) {
  if (!text) return null;
  const match = text.match(/TRK-?\s*(\d{5})/i);
  if (match) {
    return `TRK-${match[1]}`;
  }
  return null;
}


function getOrder(trackingId) {
  if (!trackingId) return null;
  const normalized = trackingId.toUpperCase().trim();
  return ordersDatabase[normalized] || null;
}


function getAllOrders() {
  return Object.values(ordersDatabase);
}


function createOrder({
  item,
  carrier = 'BlueDart Air Express',
  origin = 'Mumbai Central Hub',
  destination = 'Connaught Place, New Delhi',
  status = 'In Transit - Dispatched',
  statusCode = 'IN_TRANSIT',
  eta = 'In 2 Days, by 5:00 PM',
  driverName = null,
  driverPhone = null,
  vehicle = null,
  specialInstructions = 'Standard doorstep delivery'
}) {
  
  let randomNum = Math.floor(10000 + Math.random() * 90000);
  let trackingId = `TRK-${randomNum}`;
  while (ordersDatabase[trackingId]) {
    randomNum = Math.floor(10000 + Math.random() * 90000);
    trackingId = `TRK-${randomNum}`;
  }


  let driver = null;
  if (driverName) {
    driver = {
      name: driverName,
      phone: driverPhone || '+91 98200-' + Math.floor(10000 + Math.random() * 90000),
      vehicle: vehicle || 'Express Delivery Van #DL-01-EV-3319',
      rating: '4.9 ★ (Verified Agent)'
    };
  } else if (statusCode === 'OUT_FOR_DELIVERY' || status.toLowerCase().includes('out for delivery')) {
    driver = {
      name: 'Rohan Sharma',
      phone: '+91 98450-' + Math.floor(10000 + Math.random() * 90000),
      vehicle: 'Eco Delivery Van #MH-02-EV-7821',
      rating: '4.8 ★ (620 deliveries)'
    };
  }

  const nowStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' +
                 new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const newOrder = {
    trackingId,
    item: item || 'E-Commerce Package',
    status: status || 'In Transit - Dispatched',
    statusCode: statusCode || (status.toLowerCase().includes('out for delivery') ? 'OUT_FOR_DELIVERY' : 'IN_TRANSIT'),
    carrier: carrier || 'BlueDart Air Express',
    origin: origin || 'Central Distribution Depot',
    destination: destination || 'Customer Delivery Address',
    currentLocation: origin || 'En Route to Local Delivery Hub',
    eta: eta || 'Within 48 Hours',
    driver: driver,
    deliverySlot: 'Standard Slot (10 AM - 6 PM)',
    safeDropOptions: ['Front Porch', 'Security Gate', 'Parcel Locker #02', 'Direct Handover'],
    specialInstructions: specialInstructions,
    timeline: [
      { time: nowStr, event: 'Shipment Created and Manifested in SwiftTrack Logistics Network' }
    ]
  };

  ordersDatabase[trackingId] = newOrder;
  saveOrders();

  return newOrder;
}

function rescheduleOrder(trackingId, newDate, newSlot) {
  const order = getOrder(trackingId);
  if (!order) {
    return { success: false, message: `Order ${trackingId} not found.` };
  }
  order.status = `Rescheduled to ${newDate} (${newSlot})`;
  order.statusCode = 'RESCHEDULED';
  order.eta = `${newDate}, ${newSlot}`;
  order.deliverySlot = newSlot;
  order.timeline.unshift({
    time: 'Just now',
    event: `Delivery slot updated to ${newDate} (${newSlot}) via Support Assistant`
  });
  saveOrders();
  return {
    success: true,
    message: `Shipment ${trackingId} successfully rescheduled to ${newDate} during ${newSlot}.`,
    order
  };
}


function updateDeliveryInstructions(trackingId, instructions) {
  const order = getOrder(trackingId);
  if (!order) {
    return { success: false, message: `Order ${trackingId} not found.` };
  }
  order.specialInstructions = instructions;
  order.timeline.unshift({
    time: 'Just now',
    event: `Delivery instruction updated: "${instructions}"`
  });
  saveOrders();
  return {
    success: true,
    message: `Delivery instructions for ${trackingId} updated to: "${instructions}". The courier driver has been alerted.`,
    order
  };
}


function calculateShippingRates({ weightKg = 1, deliverySpeed = 'express', originPin = '560001', destPin = '110001' }) {
  const parsedWeight = parseFloat(weightKg) || 1;
  const isIntercity = originPin.slice(0, 2) !== destPin.slice(0, 2);

  const rates = {
    standard: {
      name: 'Economy Ground (Surface)',
      cost: Math.round((isIntercity ? 80 : 40) + parsedWeight * 35),
      transitDays: isIntercity ? '4 - 6 Business Days' : '2 - 3 Days',
      carrier: 'Delhivery Surface / Ecom Express'
    },
    express: {
      name: 'Air Express Priority',
      cost: Math.round((isIntercity ? 160 : 90) + parsedWeight * 65),
      transitDays: isIntercity ? '1 - 2 Business Days' : 'Next Day Delivery',
      carrier: 'BlueDart Air / FedEx Priority'
    },
    sameday: {
      name: 'Hyperlocal Last-Mile Express',
      cost: isIntercity ? null : Math.round(120 + parsedWeight * 50),
      transitDays: isIntercity ? 'Not available for intercity' : 'Same-Day (Within 4 Hours)',
      carrier: 'Shadowfax / Dunzo Enterprise / Porter'
    }
  };

  return {
    originPin,
    destPin,
    weightKg: parsedWeight,
    selectedOption: rates[deliverySpeed.toLowerCase()] || rates.express,
    allOptions: rates
  };
}

module.exports = {
  extractTrackingId,
  getOrder,
  getAllOrders,
  createOrder,
  rescheduleOrder,
  updateDeliveryInstructions,
  calculateShippingRates
};
