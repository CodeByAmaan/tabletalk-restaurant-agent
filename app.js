(function () {
  'use strict';

  const agent = window.TableTalkAgent;
  const state = agent.createState();
  const storageKey = 'tabletalk-demo-reservation';

  const menuGrid = document.querySelector('#menu-grid');
  const chatLog = document.querySelector('#chat-log');
  const chatForm = document.querySelector('#chat-form');
  const chatInput = document.querySelector('#chat-input');
  const agentStatus = document.querySelector('#agent-status');
  const voiceToggle = document.querySelector('#voice-toggle');
  const resetAgent = document.querySelector('#reset-agent');
  const reservationForm = document.querySelector('#reservation-form');
  const reservationMessage = document.querySelector('#reservation-message');
  const savedReservation = document.querySelector('#saved-reservation');

  let voiceEnabled = false;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[character]));
  }

  function renderMenu() {
    menuGrid.innerHTML = agent.RESTAURANT.menu.map(item => `
      <article class="menu-card">
        <div class="menu-card-top">
          <h3>${escapeHtml(item.name)}</h3>
          <span class="price">${escapeHtml(agent.formatPrice(item.price))}</span>
        </div>
        <p>${escapeHtml(item.description)}</p>
        <span class="tag">${escapeHtml(item.tag)}</span>
      </article>
    `).join('');
  }

  function addMessage(text, sender) {
    const message = document.createElement('div');
    message.className = `message ${sender}`;
    message.textContent = text;
    chatLog.appendChild(message);
    chatLog.scrollTop = chatLog.scrollHeight;

    if (sender === 'agent' && voiceEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      window.speechSynthesis.speak(utterance);
    }
  }

  function saveReservation(reservation) {
    localStorage.setItem(storageKey, JSON.stringify(reservation));
    renderSavedReservation();
  }

  function renderSavedReservation() {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      savedReservation.hidden = true;
      savedReservation.innerHTML = '';
      return;
    }

    try {
      const reservation = JSON.parse(raw);
      savedReservation.hidden = false;
      savedReservation.innerHTML = `
        <strong>Saved demo reservation</strong>
        <p>${escapeHtml(agent.reservationSummary(reservation))}</p>
        <button class="small-button" type="button" id="clear-reservation">Clear saved reservation</button>
      `;
      document.querySelector('#clear-reservation').addEventListener('click', () => {
        localStorage.removeItem(storageKey);
        renderSavedReservation();
        reservationMessage.textContent = 'Saved reservation cleared.';
      });
    } catch (error) {
      localStorage.removeItem(storageKey);
      savedReservation.hidden = true;
    }
  }

  function sendToAgent(text) {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;

    addMessage(cleanText, 'user');
    agentStatus.textContent = 'Thinking…';

    window.setTimeout(() => {
      const result = agent.respond(state, cleanText);
      addMessage(result.reply, 'agent');
      agentStatus.textContent = state.step === 'idle' ? 'Ready' : 'Collecting reservation details';

      if (result.completed) {
        saveReservation(result.completed);
        reservationMessage.textContent = 'Reservation saved through the agent demo.';
      }
    }, 250);
  }

  function setMinimumDate() {
    const dateInput = reservationForm.elements.date;
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    dateInput.min = today.toISOString().slice(0, 10);
  }

  chatForm.addEventListener('submit', event => {
    event.preventDefault();
    sendToAgent(chatInput.value);
    chatInput.value = '';
    chatInput.focus();
  });

  document.querySelectorAll('[data-prompt]').forEach(button => {
    button.addEventListener('click', () => sendToAgent(button.dataset.prompt));
  });

  resetAgent.addEventListener('click', () => {
    const freshState = agent.createState();
    state.step = freshState.step;
    state.reservation = freshState.reservation;
    chatLog.innerHTML = '';
    agentStatus.textContent = 'Ready';
    addMessage('Hello, welcome to Saffron Table. I can help with the menu, opening hours, takeaway, or a reservation.', 'agent');
  });

  voiceToggle.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    voiceToggle.setAttribute('aria-pressed', String(voiceEnabled));
    voiceToggle.textContent = `Voice replies: ${voiceEnabled ? 'on' : 'off'}`;
    if (!voiceEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  });

  reservationForm.addEventListener('submit', event => {
    event.preventDefault();
    const formData = new FormData(reservationForm);
    const result = agent.validateReservation({
      name: formData.get('name'),
      date: formData.get('date'),
      time: formData.get('time'),
      guests: formData.get('guests'),
      phone: formData.get('phone')
    });

    if (!result.ok) {
      reservationMessage.textContent = result.error;
      return;
    }

    saveReservation({ ...result.reservation, source: 'form', createdAt: new Date().toISOString() });
    reservationMessage.textContent = `Saved: ${agent.reservationSummary(result.reservation)}.`;
    reservationForm.reset();
    reservationForm.elements.guests.value = '2';
    setMinimumDate();
  });

  renderMenu();
  setMinimumDate();
  renderSavedReservation();
  addMessage('Hello, welcome to Saffron Table. I can help with the menu, opening hours, takeaway, or a reservation. Try “book a table”.', 'agent');
})();
