

const { GoogleGenAI } = require('@google/genai');
const config = require('../config/config');
const { SYSTEM_PROMPT } = require('../prompts/systemPrompt');
const logisticsService = require('./logisticsService');

let aiClient = null;
const trimmedKey = (config.geminiApiKey || '').trim();
const isKeyValid = trimmedKey !== '' && trimmedKey !== 'your_gemini_api_key_here';

if (isKeyValid) {
  try {
    aiClient = new GoogleGenAI({ apiKey: trimmedKey });
  } catch (err) {
    console.warn('⚠️ Could not initialize Google GenAI SDK:', err.message);
  }
}


function findTrackingIdInHistory(history) {
  if (!Array.isArray(history) || history.length === 0) return null;
  for (let i = history.length - 1; i >= 0; i--) {
    const text = history[i].content || history[i].message || '';
    const found = logisticsService.extractTrackingId(text);
    if (found) return found;
  }
  return null;
}

function isOrderFollowUpQuery(text) {
  if (!text) return false;
  return /\b(order|shipment|package|parcel|track|tracking|deliver|delivery|driver|rider|courier|executive|phone|contact|call|number|vehicle|reschedule|delay|delayed|postpone|slot|morning|afternoon|evening|tomorrow|date|time|address|location|landmark|safe drop|security|guard|gate|porch|locker|instruction|instructions|note|leave|drop|status|eta|arrive|arrival|otp|cancel|return|refund|exchange|replace|hub|where is it|where is my)\b/i.test(text);
}

function generateHumanSupportResponse(userMessage, orderContext) {
  const msg = userMessage.toLowerCase();


  if (orderContext) {
    if (msg.includes('driver') || msg.includes('contact') || msg.includes('call') || msg.includes('rider') || msg.includes('delivery boy') || msg.includes('phone') || msg.includes('number')) {
      if (orderContext.driver) {
        return `Hi there! I just checked our field dispatch system for your **${orderContext.item}** (Tracking ID: **${orderContext.trackingId}**).\n\n` +
          `Your delivery executive is **${orderContext.driver.name}**! He is operating an **${orderContext.driver.vehicle}** and currently holds a high **${orderContext.driver.rating}**.\n\n` +
          `📞 You can reach him directly at **${orderContext.driver.phone}**.\n\n` +
          `*A quick note from me: For your package safety, he will ask for your 4-digit delivery OTP upon arrival.* Would you like me to add any specific doorstep instructions for him?`;
      } else {
        return `Hello! I took a look at the status for **${orderContext.item}** (${orderContext.trackingId}). Right now, the package is at our **${orderContext.currentLocation}**, so a last-mile delivery driver has not been assigned to your route just yet.\n\n` +
          `As soon as it arrives at your local delivery hub, our system will assign a dedicated field driver and I'll have their name and contact number ready for you!`;
      }
    }


    if (msg.includes('reschedule') || msg.includes('delay') || msg.includes('postpone') || msg.includes('tomorrow') || msg.includes('change date') || msg.includes('change time') || msg.includes('evening') || msg.includes('morning')) {
      return `No worries at all! I can certainly help you reschedule the delivery for your **${orderContext.item}** (${orderContext.trackingId}).\n\n` +
        `Right now, the scheduled arrival is: **${orderContext.eta}**.\n\n` +
        `Here are the convenient delivery slots we have open:\n` +
        `• 🌅 **Morning Slot:** 09:00 AM – 01:00 PM\n` +
        `• ☀️ **Afternoon Slot:** 02:00 PM – 06:00 PM\n` +
        `• 🌆 **Evening Slot:** 06:00 PM – 09:00 PM\n\n` +
        `Just let me know which date and slot works best for you (for example: *"Reschedule to tomorrow evening"*), and I'll confirm it with our local hub right away!`;
    }

   
    if (msg.includes('address') || msg.includes('location') || msg.includes('change address') || msg.includes('landmark') || msg.includes('safe drop') || msg.includes('security') || msg.includes('porch') || msg.includes('gate') || msg.includes('guard') || msg.includes('locker')) {
      return `Understood! Let's make sure your delivery reaches you without any hassle. Here are the current drop details for **${orderContext.trackingId}**:\n\n` +
        `📍 **Delivery Destination:** ${orderContext.destination}\n` +
        `📝 **Current Drop Note:** "${orderContext.specialInstructions || 'Standard handover'}"\n` +
        `🛡️ **Supported Safe Drops:** ${orderContext.safeDropOptions.join(', ')}\n\n` +
        `If you'd like me to pass a note to your courier, just tell me: *"Update note to: Leave with security guard"* or *"Drop in Parcel Locker"*, and I'll alert the driver on his handheld device immediately.`;
    }

    return `Hi! I just pulled up the live tracking record for your **${orderContext.item}** (Tracking ID: **${orderContext.trackingId}**).\n\n` +
      `📦 **Current Status:** **${orderContext.status}**\n` +
      `🚚 **Logistics Carrier:** ${orderContext.carrier}\n` +
      `📍 **Current Location:** ${orderContext.currentLocation}\n` +
      `🕒 **Expected Arrival (ETA):** **${orderContext.eta}**\n` +
      (orderContext.driver ? `🛵 **Delivery Executive:** ${orderContext.driver.name} (${orderContext.driver.phone})\n` : '') +
      `🏠 **Delivering To:** ${orderContext.destination}\n\n` +
      `⏱️ **Latest Milestone:** ${orderContext.timeline[0]?.event} (${orderContext.timeline[0]?.time})\n\n` +
      `Is there anything specific I can help you with regarding this shipment, such as rescheduling, contacting the driver, or updating delivery instructions?`;
  }

  if (msg.includes('create order') || msg.includes('add order') || msg.includes('new order') || msg.includes('new shipment') || msg.includes('book shipment')) {
    
    const productMatch = userMessage.match(/(?:for|item:?|shipment:?)\s+([^,.\n]+?)(?:\s+(?:to|via|with|by|$))/i);
    const itemName = productMatch ? productMatch[1].trim() : 'Electronics & Lifestyle Package';

    const destMatch = userMessage.match(/(?:to|destination:?)\s+([^,.\n]+)/i);
    const destination = destMatch ? destMatch[1].trim() : 'Customer Doorstep, Mumbai';

    const newOrder = logisticsService.createOrder({
      item: itemName,
      carrier: 'BlueDart Air Express',
      destination: destination,
      status: 'In Transit - Dispatched',
      statusCode: 'IN_TRANSIT',
      eta: 'In 2 Days, by 4:00 PM'
    });

    return `🎉 **I've successfully created and booked your new shipment!**\n\n` +
      `Here are your official tracking details:\n` +
      `• **Tracking ID:** **${newOrder.trackingId}**\n` +
      `• **Item:** ${newOrder.item}\n` +
      `• **Carrier Fleet:** ${newOrder.carrier}\n` +
      `• **Destination:** ${newOrder.destination}\n` +
      `• **Estimated Delivery:** ${newOrder.eta}\n\n` +
      `I've already added this to your **Active Demo Shipments** on the left sidebar! You can now track it, reschedule it, or ask me about it anytime.`;
  }


  if (msg.includes('track') || msg.includes('order status') || msg.includes('where is my') || msg.includes('shipment') || msg.includes('package')) {
    return `Hello! I would be delighted to track your delivery right now.\n\n` +
      `Could you please share your **5-digit Tracking ID** (like **TRK-98241**, **TRK-55219**, or **TRK-10492**)?\n\n` +
      `*Tip: You can also simply click on any of your active shipments in the left sidebar, and I will pull up all details for you instantly!*`;
  }

 
  if (msg.includes('return') || msg.includes('refund') || msg.includes('exchange') || msg.includes('replace')) {
    return `I completely understand, and I can certainly guide you through our returns process!\n\n` +
      `Here is how our hassle-free return policy works:\n` +
      `1. **Return Window:** You have **7 days** from delivery for fashion/apparel, and **10 days** for electronics.\n` +
      `2. **Item Condition:** Products should be unused with original brand tags and packaging intact.\n` +
      `3. **Doorstep QC & Pickup:** A courier executive from our reverse logistics network (Shadowfax/Delhivery) will visit your address, conduct a quick 30-second quality check, and pick up the parcel.\n` +
      `4. **Instant Refund:** Once the pickup scan is completed, your refund is initiated immediately and reflects in your bank account or original payment method within **3 to 5 business days**.\n\n` +
      `Do you have a specific shipment you'd like to return today? Please share the Tracking ID (e.g. **TRK-33109**)!`;
  }

  
  if (msg.includes('shipping rate') || msg.includes('shipping cost') || msg.includes('charges') || msg.includes('delivery fee') || msg.includes('price') || msg.includes('quote')) {
    const quote = logisticsService.calculateShippingRates({ weightKg: 1.5, deliverySpeed: 'express', originPin: '560001', destPin: '110001' });
    return `I'd be happy to quote our shipping rates for you! Here is our current delivery tier breakdown for a standard 1.5 kg package:\n\n` +
      `• 🚛 **Economy Ground (Surface):** ₹${quote.allOptions.standard.cost} (Transit: ${quote.allOptions.standard.transitDays})\n` +
      `• ✈️ **Air Express Priority:** ₹${quote.allOptions.express.cost} (Transit: ${quote.allOptions.express.transitDays})\n` +
      `• ⚡ **Hyperlocal Same-Day:** ₹${quote.allOptions.sameday.cost} (Within city, under 4 hours)\n\n` +
      `*You can also click the "💰 Calculate Shipping Rates" tool on your sidebar for an exact quote based on custom weight and pincodes!*`;
  }

  if (msg.includes('delay') || msg.includes('late') || msg.includes('exception') || msg.includes('stuck') || msg.includes('not received')) {
    return `I am really sorry to hear your package seems delayed, and I completely understand your concern. Let's look into this right away!\n\n` +
      `Minor transit delays can occasionally happen due to weather conditions or festive sorting volumes. Please share your **Tracking ID** and I will inspect our internal hub dispatch logs immediately to expedite your delivery.`;
  }

 
  if (/\b(hello|hi|hey|morning|afternoon|good morning|good afternoon|good evening)\b/i.test(msg)) {
    return `👋 **Hi there! I'm Priya from SwiftTrack Delivery Operations.**\n\n` +
      `I'm right here to take care of all your shipment and delivery needs today. I can help you with:\n\n` +
      `• 📦 **Live Package Tracking** with real-time hub milestones\n` +
      `• 🛵 **Connecting with your assigned Delivery Driver**\n` +
      `• 📅 **Rescheduling delivery dates and convenient time slots**\n` +
      `• 🏠 **Leaving safe drop notes** (e.g. security gate or parcel locker)\n` +
      `• 🔄 **Doorstep Return pickups and refund updates**\n` +
      `• ➕ **Booking & creating new shipments**\n\n` +
      `How can I assist you right now? You can ask me anything about your orders or click one of the quick suggestions below!`;
  }

   
  return `I'm **Priya from SwiftTrack Delivery Support**, and I can only help with SwiftTrack shipments, live order tracking, driver details, rescheduling, safe-drop instructions, returns, and shipping rates.\n\n` +
    `Please share a **Tracking ID** (like **TRK-98241**) or choose from the quick action buttons below so I can assist with your delivery!`;
}

async function generateChatResponse(userMessage, conversationHistory = []) {

  let detectedTrackingId = logisticsService.extractTrackingId(userMessage);
  if (!detectedTrackingId && isOrderFollowUpQuery(userMessage)) {
    detectedTrackingId = findTrackingIdInHistory(conversationHistory);
  }

  let orderContext = null;
  if (detectedTrackingId) {
    orderContext = logisticsService.getOrder(detectedTrackingId);
  }

  const lower = userMessage.toLowerCase();
  if (lower.includes('create order') || lower.includes('add order') || lower.includes('new order') || lower.includes('add shipment') || lower.includes('book shipment')) {
    const productMatch = userMessage.match(/(?:for|item:?|shipment:?)\s+([^,.\n]+?)(?:\s+(?:to|via|with|by|$))/i);
    const itemName = productMatch ? productMatch[1].trim() : 'Electronics & Lifestyle Package';

    const destMatch = userMessage.match(/(?:to|destination:?)\s+([^,.\n]+)/i);
    const destination = destMatch ? destMatch[1].trim() : 'Customer Doorstep, Mumbai';

    const newOrder = logisticsService.createOrder({
      item: itemName,
      carrier: 'BlueDart Air Express',
      destination: destination,
      status: 'In Transit - Dispatched',
      statusCode: 'IN_TRANSIT',
      eta: 'In 2 Days, by 4:00 PM'
    });

    return {
      reply: `🎉 **I've successfully created and registered your new shipment!**\n\n` +
        `Here are the confirmed shipment details:\n` +
        `• **Tracking ID:** **${newOrder.trackingId}**\n` +
        `• **Item:** ${newOrder.item}\n` +
        `• **Carrier Fleet:** ${newOrder.carrier}\n` +
        `• **Destination:** ${newOrder.destination}\n` +
        `• **Estimated Delivery:** ${newOrder.eta}\n\n` +
        `I've added it to your **Active Demo Shipments** on the left sidebar. You can now track it, reschedule it, or ask me about it anytime!`,
      orderData: newOrder,
      source: 'logistics-engine'
    };
  }


  if (detectedTrackingId && (lower.includes('reschedule to') || lower.includes('change date to') || lower.includes('deliver tomorrow') || lower.includes('reschedule'))) {
    const slotMatch = userMessage.match(/(morning|afternoon|evening)/i);
    const slot = slotMatch ? `${slotMatch[1].charAt(0).toUpperCase() + slotMatch[1].slice(1)} Slot` : 'Preferred Afternoon Slot';
    const result = logisticsService.rescheduleOrder(detectedTrackingId, 'Next Business Day', slot);
    return {
      reply: `✅ **All set!** ${result.message}\n\nI've updated our delivery dispatch system and notified your local delivery hub. Your package will arrive during your preferred window!`,
      orderData: result.order,
      source: 'logistics-engine'
    };
  }

  
  if (detectedTrackingId && (lower.includes('update instruction') || lower.includes('leave at') || lower.includes('leave with') || lower.includes('security guard') || lower.includes('gate') || lower.includes('porch'))) {
    const instruction = userMessage.replace(/.*(update instruction|leave at|leave with|gate|to:)/i, '').trim() || 'Leave at security gate';
    const result = logisticsService.updateDeliveryInstructions(detectedTrackingId, instruction);
    return {
      reply: `✅ **Done!** ${result.message}\n\nI have transmitted this note directly to the courier executive's handheld terminal so they know where to leave your package safely.`,
      orderData: result.order,
      source: 'logistics-engine'
    };
  }

  
  if (aiClient) {
    try {
      let promptWithContext = `${SYSTEM_PROMPT}\n\n`;
      if (orderContext) {
        promptWithContext += `ACTIVE LIVE ORDER IN CONVERSATION CONTEXT:\n${JSON.stringify(orderContext, null, 2)}\n\n`;
      }
      if (conversationHistory.length > 0) {
        promptWithContext += `RECENT CONVERSATION HISTORY:\n${JSON.stringify(conversationHistory.slice(-4), null, 2)}\n\n`;
      }
      promptWithContext += `CUSTOMER MESSAGE: "${userMessage}"\n\nReply warmly and naturally as Priya Sharma, Senior Delivery Operations Specialist.`;

      const apiCall = aiClient.models.generateContent({
        model: config.geminiModel,
        contents: promptWithContext
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Gemini API timeout - using instant human fallback')), 3500)
      );

      const response = await Promise.race([apiCall, timeoutPromise]);
      const replyText = response.text || response.candidates?.[0]?.content?.parts?.[0]?.text;

      if (replyText) {
        return {
          reply: replyText,
          orderData: orderContext,
          source: 'gemini-api'
        };
      }
    } catch (apiErr) {
      console.warn('⚠️ Gemini call bypassed, using human support fallback:', apiErr.message);
    }
  }


  const humanReply = generateHumanSupportResponse(userMessage, orderContext);
  return {
    reply: humanReply,
    orderData: orderContext,
    source: aiClient ? 'gemini-fallback' : 'human-support-engine'
  };
}

module.exports = {
  generateChatResponse
};
