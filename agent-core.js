(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.TableTalkAgent = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const RESTAURANT = {
    name: 'Saffron Table',
    hours: 'Monday to Sunday, 12:00 PM to 11:00 PM',
    location: '12 Garden Avenue, Lahore',
    phone: '+92 300 0000000',
    takeaway: true,
    menu: [
      { name: 'Chicken Biryani', price: 650, tag: 'Popular', description: 'Fragrant basmati rice, tender chicken, raita, and salad.' },
      { name: 'Beef Nihari', price: 950, tag: 'Chef special', description: 'Slow-cooked beef in a rich spiced gravy, served with naan.' },
      { name: 'Chicken Karahi', price: 1450, tag: 'For sharing', description: 'Wok-cooked chicken with tomatoes, green chillies, and ginger.' },
      { name: 'Vegetable Pulao', price: 520, tag: 'Vegetarian', description: 'Seasonal vegetables and whole spices with mint raita.' },
      { name: 'Seekh Kebab Platter', price: 1150, tag: 'Grill', description: 'Charcoal-grilled kebabs with naan, onions, and chutney.' },
      { name: 'Kulfa Falooda', price: 420, tag: 'Dessert', description: 'Traditional kulfa with vermicelli, basil seeds, and rose syrup.' }
    ]
  };

  function normalize(text) {
    return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function formatPrice(price) {
    return 'PKR ' + Number(price).toLocaleString('en-PK');
  }

  function menuSummary(limit) {
    const count = typeof limit === 'number' ? limit : 3;
    return RESTAURANT.menu.slice(0, count)
      .map(item => `${item.name} (${formatPrice(item.price)})`)
      .join(', ');
  }

  function createState() {
    return {
      step: 'idle',
      reservation: {
        name: '',
        date: '',
        time: '',
        guests: '',
        phone: ''
      }
    };
  }

  function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00');
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function parseDateInput(text) {
    const value = normalize(text);
    const today = new Date();
    const toIso = date => {
      const copy = new Date(date);
      copy.setMinutes(copy.getMinutes() - copy.getTimezoneOffset());
      return copy.toISOString().slice(0, 10);
    };

    if (value === 'today') return toIso(today);
    if (value === 'tomorrow') {
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      return toIso(tomorrow);
    }
    if (isValidDate(value)) return value;

    const match = value.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    if (match) {
      const iso = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
      return isValidDate(iso) ? iso : '';
    }
    return '';
  }

  function parseTimeInput(text) {
    const value = normalize(text).replace(/\./g, '');
    const match = value.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
    if (!match) return '';

    let hour = Number(match[1]);
    const minute = match[2] ? Number(match[2]) : 0;
    const suffix = match[3];

    if (minute > 59) return '';
    if (suffix === 'pm' && hour < 12) hour += 12;
    if (suffix === 'am' && hour === 12) hour = 0;
    if (!suffix && hour >= 1 && hour <= 10) hour += 12; // Dinner-friendly default for this demo.
    if (hour < 12 || hour > 22 || (hour === 22 && minute > 30)) return '';

    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }

  function parseGuests(text) {
    const words = {
      one: 1, two: 2, three: 3, four: 4, five: 5,
      six: 6, seven: 7, eight: 8, nine: 9, ten: 10
    };
    const value = normalize(text);
    const numeric = value.match(/\d+/);
    const guests = numeric ? Number(numeric[0]) : words[value];
    return Number.isInteger(guests) && guests >= 1 && guests <= 20 ? guests : 0;
  }

  function readReservations(raw) {
    if (!raw) return [];
    const saved = JSON.parse(raw);
    // Older versions saved a single reservation under the same key.
    return Array.isArray(saved) ? saved : [saved];
  }

  function exportReservations(reservations, format) {
    const rows = reservations.map(({ name, date, time, guests, phone = '' }) =>
      ({ name, date, time, guests, phone }));
    if (format === 'json') return JSON.stringify(rows, null, 2);

    function csvCell(value) {
      // Keep user-entered text from being interpreted as a spreadsheet formula.
      const text = String(value ?? '').replace(/^(?=\s*[=+@-])/, "'");
      return '"' + text.replace(/"/g, '""') + '"';
    }

    return [
      'name,date,time,guests,phone',
      ...rows.map(row => Object.values(row).map(csvCell).join(','))
    ].join('\r\n');
  }

  function reservationSummary(reservation) {
    return `${reservation.name}, ${reservation.guests} guest(s), ${reservation.date} at ${reservation.time}` +
      (reservation.phone ? `, phone ${reservation.phone}` : '');
  }

  function startReservation(state) {
    state.step = 'name';
    state.reservation = createState().reservation;
    return 'Of course. I can help you reserve a table. What name should I put on the reservation?';
  }

  function handleReservationStep(state, text) {
    const value = String(text || '').trim();
    const lower = normalize(value);

    if (['cancel', 'stop', 'never mind', 'nevermind'].includes(lower)) {
      state.step = 'idle';
      state.reservation = createState().reservation;
      return { reply: 'No problem — I cancelled that reservation request. How else can I help?', completed: null };
    }

    if (state.step === 'name') {
      if (value.length < 2) {
        return { reply: 'Please tell me the name for the reservation.', completed: null };
      }
      state.reservation.name = value;
      state.step = 'date';
      return { reply: `Thanks, ${value}. What date would you like? You can say “tomorrow” or use YYYY-MM-DD.`, completed: null };
    }

    if (state.step === 'date') {
      const date = parseDateInput(value);
      if (!date) {
        return { reply: 'I could not read that date. Please say “today”, “tomorrow”, or use YYYY-MM-DD.', completed: null };
      }
      state.reservation.date = date;
      state.step = 'time';
      return { reply: 'What time would you like? We take reservations from 12:00 PM to 10:30 PM.', completed: null };
    }

    if (state.step === 'time') {
      const time = parseTimeInput(value);
      if (!time) {
        return { reply: 'Please choose a time between 12:00 PM and 10:30 PM, for example 7:30 PM.', completed: null };
      }
      state.reservation.time = time;
      state.step = 'guests';
      return { reply: 'How many guests will there be?', completed: null };
    }

    if (state.step === 'guests') {
      const guests = parseGuests(value);
      if (!guests) {
        return { reply: 'Please tell me a guest count between 1 and 20.', completed: null };
      }
      state.reservation.guests = guests;
      state.step = 'phone';
      return { reply: 'What phone number should we use for confirmation? You can also say “skip”.', completed: null };
    }

    if (state.step === 'phone') {
      state.reservation.phone = lower === 'skip' ? '' : value;
      state.step = 'confirm';
      return {
        reply: `Please confirm: ${reservationSummary(state.reservation)}. Reply “yes” to save it or “cancel” to stop.`,
        completed: null
      };
    }

    if (state.step === 'confirm') {
      if (['yes', 'confirm', 'ok', 'okay', 'sure'].includes(lower)) {
        const completed = { ...state.reservation, source: 'agent', createdAt: new Date().toISOString() };
        state.step = 'idle';
        state.reservation = createState().reservation;
        return {
          reply: `Done! Your demo reservation is saved: ${reservationSummary(completed)}.`,
          completed
        };
      }
      return { reply: 'Please reply “yes” to confirm or “cancel” to stop.', completed: null };
    }

    return null;
  }

  function answerQuestion(text) {
    const value = normalize(text);

    if (!value) return 'Please type a question or say “book a table”.';
    if (/\b(hi|hello|salam|assalamualaikum)\b/.test(value)) {
      return `Hello, welcome to ${RESTAURANT.name}. I can help with the menu, opening hours, takeaway, or a reservation.`;
    }
    if (/(hour|open|close|timing)/.test(value)) {
      return `We are open ${RESTAURANT.hours}.`;
    }
    if (/(where|location|address|direction)/.test(value)) {
      return `You can find us at ${RESTAURANT.location}.`;
    }
    if (/(phone|number|contact|call)/.test(value)) {
      return `Our demo phone number is ${RESTAURANT.phone}.`;
    }
    if (/(takeaway|take away|pickup|delivery)/.test(value)) {
      return 'Yes, takeaway is available during opening hours. This prototype does not place real delivery orders yet.';
    }
    if (/(menu|dish|food|eat|popular|price)/.test(value)) {
      return `Popular choices include ${menuSummary(3)}. You can see the full demo menu above.`;
    }
    if (/(vegetarian|veg)/.test(value)) {
      const veg = RESTAURANT.menu.find(item => item.tag === 'Vegetarian');
      return veg ? `A vegetarian option is ${veg.name} for ${formatPrice(veg.price)}.` : 'Please ask our staff about vegetarian options.';
    }
    if (/(thank|thanks|shukriya)/.test(value)) {
      return 'You are welcome. Is there anything else I can help with?';
    }
    return 'I can help with opening hours, location, menu items, takeaway, or booking a table. What would you like to do?';
  }

  function respond(state, text) {
    const value = normalize(text);

    if (state.step !== 'idle') {
      return handleReservationStep(state, text);
    }

    if (/(book|reserve|reservation|table)/.test(value)) {
      return { reply: startReservation(state), completed: null };
    }

    return { reply: answerQuestion(text), completed: null };
  }

  function validateReservation(input) {
    const reservation = {
      name: String(input.name || '').trim(),
      date: String(input.date || '').trim(),
      time: String(input.time || '').trim(),
      guests: Number(input.guests),
      phone: String(input.phone || '').trim()
    };

    if (reservation.name.length < 2) return { ok: false, error: 'Please enter a name.' };
    if (!isValidDate(reservation.date)) return { ok: false, error: 'Please choose a valid date.' };
    if (!parseTimeInput(reservation.time)) return { ok: false, error: 'Please choose a time between 12:00 PM and 10:30 PM.' };
    if (!Number.isInteger(reservation.guests) || reservation.guests < 1 || reservation.guests > 20) {
      return { ok: false, error: 'Guests must be between 1 and 20.' };
    }

    reservation.time = parseTimeInput(reservation.time);
    return { ok: true, reservation };
  }

  return {
    RESTAURANT,
    createState,
    respond,
    validateReservation,
    parseDateInput,
    parseTimeInput,
    parseGuests,
    reservationSummary,
    readReservations,
    exportReservations,
    formatPrice
  };
});
