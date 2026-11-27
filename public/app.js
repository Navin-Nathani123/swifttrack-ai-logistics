

document.addEventListener('DOMContentLoaded', () => {

  
  const isLocalFile = window.location.protocol === 'file:';
  const isLiveServer = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && (window.location.port === '5500' || window.location.port === '5501');
  const API_BASE = (isLocalFile || isLiveServer) ? 'http://localhost:3000' : '';

  
  const chatForm = document.getElementById('chatForm');
  const userInput = document.getElementById('userInput');
  const chatHistory = document.getElementById('chatHistory');
  const sendBtn = document.getElementById('sendBtn');
  const clearChatBtn = document.getElementById('clearChatBtn');
  const ordersList = document.getElementById('ordersList');
  const ordersCount = document.getElementById('ordersCount');
  const liveOrderContainer = document.getElementById('liveOrderContainer');

  
  const addOrderModal = document.getElementById('addOrderModal');
  const openAddOrderBtn = document.getElementById('openAddOrderBtn');
  const closeAddOrderModal = document.getElementById('closeAddOrderModal');
  const addOrderForm = document.getElementById('addOrderForm');
  const addOrderResult = document.getElementById('addOrderResult');

  
  const rateModal = document.getElementById('rateModal');
  const openRateCalcBtn = document.getElementById('openRateCalcBtn');
  const closeRateModal = document.getElementById('closeRateModal');
  const rateForm = document.getElementById('rateForm');
  const rateResult = document.getElementById('rateResult');

  
  const rescheduleModal = document.getElementById('rescheduleModal');
  const openRescheduleBtn = document.getElementById('openRescheduleBtn');
  const closeRescheduleModal = document.getElementById('closeRescheduleModal');
  const rescheduleForm = document.getElementById('rescheduleForm');
  const rescheduleResult = document.getElementById('rescheduleResult');
  const rescheduleOrderId = document.getElementById('rescheduleOrderId');

  
  let conversationHistory = [];
  let allCachedOrders = [];

  
  async function loadSampleOrders() {
    try {
      const res = await fetch(`${API_BASE}/api/orders`);
      const json = await res.json();
      if (json.success && json.data) {
        allCachedOrders = json.data;
        renderSidebarOrders(json.data);
        populateRescheduleDropdown(json.data);
      }
    } catch (err) {
      console.warn('Could not load orders. Ensure backend server is running on port 3000:', err);
    }
  }

  function renderSidebarOrders(orders) {
    ordersList.innerHTML = '';
    ordersCount.textContent = `${orders.length} Orders`;

    orders.forEach(order => {
      const card = document.createElement('div');
      card.className = 'order-mini-card';

      let statusClass = 'status-in-transit';
      if (order.statusCode === 'OUT_FOR_DELIVERY') statusClass = 'status-out-for-delivery';
      else if (order.statusCode === 'DELIVERED') statusClass = 'status-delivered';
      else if (order.statusCode === 'RESCHEDULED') statusClass = 'status-rescheduled';
      else if (order.statusCode === 'RETURN_PENDING') statusClass = 'status-return';

      card.innerHTML = `
        <div class="order-mini-top">
          <span class="order-trk">${order.trackingId}</span>
          <span class="order-status-pill ${statusClass}">${order.status.split(' - ')[0]}</span>
        </div>
        <div class="order-item-title">${order.item}</div>
        <div class="order-mini-meta">ETA: ${order.eta}</div>
      `;

      card.addEventListener('click', () => {
        sendDirectMessage(`Where is my shipment ${order.trackingId}?`);
      });

      ordersList.appendChild(card);
    });
  }

  function populateRescheduleDropdown(orders) {
    if (!rescheduleOrderId) return;
    rescheduleOrderId.innerHTML = '';
    orders.forEach(order => {
      const opt = document.createElement('option');
      opt.value = order.trackingId;
      opt.textContent = `${order.trackingId} (${order.item} - ${order.status.split(' - ')[0]})`;
      rescheduleOrderId.appendChild(opt);
    });
  }


  function formatMarkdown(text) {
    if (!text) return '';
    let html = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^•\s+(.*)$/gm, '<li>$1</li>')
      .replace(/^-\s+(.*)$/gm, '<li>$1</li>');

    
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    
    html = html.split('\n\n').map(p => {
      if (p.startsWith('<ul>') || p.startsWith('<h3>') || p.startsWith('<strong>')) return p;
      return `<p>${p.replace(/\n/g, '<br>')}</p>`;
    }).join('');

    return html;
  }

  
  function appendMessage(sender, content, meta = null) {
    const row = document.createElement('div');
    row.className = `chat-row ${sender}`;

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (sender === 'user') {
      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble';
      bubble.textContent = content;
      bubble.innerHTML += `<div class="bubble-meta">${timestamp}</div>`;
      row.appendChild(bubble);
    } else {
    
      const avatar = document.createElement('div');
      avatar.className = 'human-avatar';
      avatar.style.width = '36px';
      avatar.style.height = '36px';
      avatar.style.fontSize = '0.8rem';
      avatar.textContent = 'PS';

      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble';
      bubble.innerHTML = formatMarkdown(content);
      bubble.innerHTML += `<div class="bubble-meta"><span>Priya Sharma • ${timestamp}</span> <span class="badge" style="background: rgba(16, 185, 129, 0.15); color: #34d399;">Support Specialist</span></div>`;

      row.appendChild(avatar);
      row.appendChild(bubble);
    }

    chatHistory.appendChild(row);
    scrollToBottom();
  }

  function showTypingIndicator() {
    const id = 'typing-indicator-' + Date.now();
    const row = document.createElement('div');
    row.id = id;
    row.className = 'chat-row bot';

    const avatar = document.createElement('div');
    avatar.className = 'human-avatar';
    avatar.style.width = '36px';
    avatar.style.height = '36px';
    avatar.style.fontSize = '0.8rem';
    avatar.textContent = 'PS';

    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble typing-bubble';
    bubble.innerHTML = `
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <span style="font-size: 0.72rem; color: #94a3b8; margin-left: 6px;">Priya is typing...</span>
    `;

    row.appendChild(avatar);
    row.appendChild(bubble);
    chatHistory.appendChild(row);
    scrollToBottom();
    return id;
  }

  function removeTypingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function scrollToBottom() {
    chatHistory.scrollTop = chatHistory.scrollHeight;
  }

  function renderLiveOrderCard(order) {
    if (!order) return;

    const stages = [
      { key: 'ORDER_PLACED', label: 'Order Placed' },
      { key: 'IN_TRANSIT', label: 'In Transit' },
      { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
      { key: 'DELIVERED', label: 'Delivered' }
    ];

    let currentIdx = 1;
    if (order.statusCode === 'OUT_FOR_DELIVERY') currentIdx = 2;
    if (order.statusCode === 'DELIVERED') currentIdx = 3;
    if (order.statusCode === 'RETURN_PENDING') currentIdx = 2;

    const stepsHtml = stages.map((st, idx) => {
      let stateClass = '';
      if (idx < currentIdx) stateClass = 'completed';
      else if (idx === currentIdx) stateClass = 'active';

      return `
        <div class="step-node ${stateClass}">
          <div class="step-circle">${idx < currentIdx ? '✓' : idx + 1}</div>
          <span>${st.label}</span>
        </div>
      `;
    }).join('');

    liveOrderContainer.innerHTML = `
      <div class="order-card-header">
        <div class="order-card-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" stroke-width="2">
            <rect x="1" y="3" width="15" height="13"></rect>
            <polygon points="16 8 20 8 23 11 23 16 16 16 8"></polygon>
            <circle cx="5.5" cy="18.5" r="2.5"></circle>
            <circle cx="18.5" cy="18.5" r="2.5"></circle>
          </svg>
          <strong>${order.item}</strong>
          <span class="order-trk">[${order.trackingId}]</span>
        </div>
        <span class="order-badge-live">${order.status}</span>
      </div>

      <div class="order-progress-steps">
        ${stepsHtml}
      </div>

      <div class="order-meta-grid">
        <div class="meta-box">
          <span class="meta-label">Carrier & Fleet</span>
          <span class="meta-val">${order.carrier}</span>
        </div>
        <div class="meta-box">
          <span class="meta-label">Current Dispatch Location</span>
          <span class="meta-val">${order.currentLocation}</span>
        </div>
        <div class="meta-box">
          <span class="meta-label">Expected Arrival (ETA)</span>
          <span class="meta-val" style="color: #38bdf8;">${order.eta}</span>
        </div>
        ${order.driver ? `
          <div class="meta-box">
            <span class="meta-label">Assigned Executive</span>
            <span class="meta-val">${order.driver.name} (${order.driver.phone})</span>
          </div>
        ` : ''}
      </div>
    `;

    liveOrderContainer.style.display = 'block';
  }


  async function sendDirectMessage(messageText) {
    if (!messageText || !messageText.trim()) return;

    appendMessage('user', messageText);
    userInput.value = '';

    const typingId = showTypingIndicator();

    try {
      const controller = new AbortController();
      const abortTimeout = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: messageText,
          history: conversationHistory
        })
      });
      clearTimeout(abortTimeout);

      const json = await response.json();

      if (json.success && json.data) {
        appendMessage('bot', json.data.reply, { source: json.data.source });

        
        conversationHistory.push({ role: 'user', content: messageText });
        conversationHistory.push({ role: 'assistant', content: json.data.reply });

        
        if (json.data.orderData) {
          renderLiveOrderCard(json.data.orderData);
          loadSampleOrders();
        }
      } else {
        appendMessage('bot', '⚠️ Sorry, I encountered a brief issue pulling up that record. Could you please try again?');
      }
    } catch (err) {
      appendMessage('bot', '⚠️ Network communication error. Please ensure the backend Node server is running on port 3000.');
      console.error(err);
    } finally {
      removeTypingIndicator(typingId);
    }
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendDirectMessage(userInput.value);
  });

  
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const query = chip.getAttribute('data-query');
      if (query) sendDirectMessage(query);
    });
  });


  clearChatBtn.addEventListener('click', () => {
    chatHistory.innerHTML = `
      <div class="message system-welcome">
        <div class="human-avatar">PS</div>
        <div class="message-content">
          <h3>Chat Refreshed with Priya</h3>
          <p>Ready for your next question! Ask about any active shipment or click a package on the left.</p>
        </div>
      </div>
    `;
    liveOrderContainer.style.display = 'none';
    conversationHistory = [];
  });

  
  openAddOrderBtn.addEventListener('click', () => {
    addOrderModal.style.display = 'flex';
  });

  closeAddOrderModal.addEventListener('click', () => {
    addOrderModal.style.display = 'none';
    addOrderResult.style.display = 'none';
  });

  addOrderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const item = document.getElementById('newOrderItem').value;
    const carrier = document.getElementById('newOrderCarrier').value;
    const status = document.getElementById('newOrderStatus').value;
    const destination = document.getElementById('newOrderDest').value;
    const eta = document.getElementById('newOrderEta').value;
    const driverName = document.getElementById('newOrderDriver').value;
    const driverPhone = document.getElementById('newOrderPhone').value;

    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item,
          carrier,
          status,
          destination,
          eta,
          driverName: driverName || null,
          driverPhone: driverPhone || null
        })
      });

      const json = await res.json();
      if (json.success && json.data) {
        addOrderResult.innerHTML = `🎉 <strong>Created:</strong> ${json.message}<br>Tracking ID: <strong>${json.data.trackingId}</strong>`;
        addOrderResult.style.display = 'block';

        
        await loadSampleOrders();
        renderLiveOrderCard(json.data);

        
        sendDirectMessage(`Where is my new shipment ${json.data.trackingId}?`);

        setTimeout(() => {
          addOrderModal.style.display = 'none';
          addOrderResult.style.display = 'none';
          addOrderForm.reset();
        }, 1200);
      }
    } catch (err) {
      addOrderResult.innerHTML = '⚠️ Failed to create new order.';
      addOrderResult.style.display = 'block';
    }
  });

  
  openRateCalcBtn.addEventListener('click', () => {
    rateModal.style.display = 'flex';
  });

  closeRateModal.addEventListener('click', () => {
    rateModal.style.display = 'none';
    rateResult.style.display = 'none';
  });

  rateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const originPin = document.getElementById('originPin').value;
    const destPin = document.getElementById('destPin').value;
    const weightKg = document.getElementById('weightKg').value;
    const deliverySpeed = document.getElementById('deliverySpeed').value;

    try {
      const res = await fetch(`${API_BASE}/api/rates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ originPin, destPin, weightKg, deliverySpeed })
      });
      const json = await res.json();
      if (json.success && json.data) {
        const quote = json.data;
        rateResult.innerHTML = `
          <strong>📦 Live Shipping Estimation:</strong><br>
          • <strong>Selected Tier:</strong> ${quote.selectedOption.name}<br>
          • <strong>Calculated Rate:</strong> ₹${quote.selectedOption.cost || 'N/A'}<br>
          • <strong>Expected Transit:</strong> ${quote.selectedOption.transitDays}<br>
          • <strong>Carrier Fleet:</strong> ${quote.selectedOption.carrier}
        `;
        rateResult.style.display = 'block';
      }
    } catch (err) {
      rateResult.innerHTML = '⚠️ Error estimating shipping rates.';
      rateResult.style.display = 'block';
    }
  });

  
  openRescheduleBtn.addEventListener('click', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('rescheduleDate').value = tomorrow.toISOString().split('T')[0];
    rescheduleModal.style.display = 'flex';
  });

  closeRescheduleModal.addEventListener('click', () => {
    rescheduleModal.style.display = 'none';
    rescheduleResult.style.display = 'none';
  });

  rescheduleForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const trackingId = document.getElementById('rescheduleOrderId').value;
    const newDate = document.getElementById('rescheduleDate').value;
    const newSlot = document.getElementById('rescheduleSlot').value;

    try {
      const res = await fetch(`${API_BASE}/api/reschedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingId, newDate, newSlot })
      });
      const json = await res.json();
      if (json.success && json.data) {
        rescheduleResult.innerHTML = `✅ <strong>Rescheduled:</strong> ${json.message}`;
        rescheduleResult.style.display = 'block';

        
        renderLiveOrderCard(json.data);
        sendDirectMessage(`Status check for rescheduled shipment ${trackingId}`);
        setTimeout(() => {
          rescheduleModal.style.display = 'none';
          rescheduleResult.style.display = 'none';
        }, 1500);
      }
    } catch (err) {
      rescheduleResult.innerHTML = '⚠️ Failed to update delivery schedule.';
      rescheduleResult.style.display = 'block';
    }
  });

  
  window.addEventListener('click', (e) => {
    if (e.target === addOrderModal) addOrderModal.style.display = 'none';
    if (e.target === rateModal) rateModal.style.display = 'none';
    if (e.target === rescheduleModal) rescheduleModal.style.display = 'none';
  });

  
  loadSampleOrders();
});
