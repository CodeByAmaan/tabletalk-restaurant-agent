# TableTalk — Restaurant Website & Calling Agent Prototype

TableTalk is an open-source prototype for small restaurants that want a simple website plus a guided calling-agent experience for reservations and common customer questions.

**Live demo:** https://codebyamaan.github.io/tabletalk-restaurant-agent/

The current version runs entirely in the browser. It simulates the conversation a phone agent would have, so the idea can be tested before adding paid telephony, speech, or AI services.

> Demo note: “Saffron Table”, its menu, address, and phone number are fictional sample data. Replace them before using this for a real restaurant.

## What it does

- Responsive restaurant homepage
- Demo menu with prices in PKR
- Opening hours, location, phone, and takeaway answers
- Guided reservation conversation:
  - name
  - date
  - time
  - guest count
  - optional phone number
  - confirmation step
- Direct reservation form as an alternative to the agent
- Optional browser voice replies using the Web Speech API
- Demo reservations saved in `localStorage`
- Plain HTML, CSS, and JavaScript — no build step or paid API required

## Try it locally

Clone the repository and open `index.html` in a browser, or run a small local server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Download demo reservations

Use fictional details only. The agent and form save bookings in this browser's
local storage. Under **Book directly**, use **Download CSV** or **Download JSON**
to save all bookings, including an older single booking. No data is sent to a
server. Both exports contain only name, date, time, guests and optional phone.
The CSV prefixes formula-like text with an apostrophe; use JSON for exact values.

**Clear all reservations** removes the browser copy, not files already downloaded.
With no bookings the section shows an empty message instead of download buttons.

## Run the tests

The agent logic is separated into `agent-core.js` so it can be tested with Node.js:

```bash
node tests/agent-core.test.js
```

## Project structure

```text
.
├── index.html              # Page structure
├── styles.css              # Responsive styling
├── agent-core.js           # Testable conversation and reservation logic
├── app.js                  # Browser UI wiring
├── tests/
│   └── agent-core.test.js  # Node-based logic tests
├── CONTRIBUTING.md
└── LICENSE
```

## Why this exists

Many small restaurants miss calls or spend staff time answering the same questions about hours, menu items, location, takeaway, and reservations. TableTalk explores a lightweight open-source starting point that a restaurant or student developer can adapt without first paying for a full phone-agent platform.

## Roadmap

- [ ] Add editable restaurant/menu configuration
- [ ] Add Urdu and Roman Urdu conversation support
- [ ] Add speech recognition for hands-free demo calls
- [x] Add reservation export (CSV/JSON)
- [ ] Add an admin view for saved reservations
- [ ] Connect a real backend/database
- [ ] Integrate telephony for live phone calls
- [ ] Add calendar/SMS confirmation

## Limitations

- This is a prototype, not a production phone system.
- Reservations are stored only in the visitor’s browser.
- The agent uses rule-based responses; it is not connected to a live AI model yet.
- Real calls, SMS, payments, and delivery orders are not implemented.

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before contributing.

## License

MIT — see [LICENSE](LICENSE).
