const assert = require('node:assert/strict');
const agent = require('../agent-core.js');

function test(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
}

test('answers opening hours', () => {
  const state = agent.createState();
  const result = agent.respond(state, 'What are your opening hours?');
  assert.match(result.reply, /12:00 PM to 11:00 PM/);
});

test('answers menu questions', () => {
  const state = agent.createState();
  const result = agent.respond(state, 'Show me popular menu items');
  assert.match(result.reply, /Chicken Biryani/);
});

test('completes a guided reservation', () => {
  const state = agent.createState();
  assert.match(agent.respond(state, 'I want to book a table').reply, /What name/);
  assert.match(agent.respond(state, 'Amaan').reply, /What date/);
  assert.match(agent.respond(state, 'tomorrow').reply, /What time/);
  assert.match(agent.respond(state, '7:30 PM').reply, /How many guests/);
  assert.match(agent.respond(state, '4').reply, /phone number/);
  assert.match(agent.respond(state, 'skip').reply, /Please confirm/);
  const result = agent.respond(state, 'yes');
  assert.equal(result.completed.name, 'Amaan');
  assert.equal(result.completed.time, '19:30');
  assert.equal(result.completed.guests, 4);
});

test('rejects invalid reservation times', () => {
  assert.equal(agent.parseTimeInput('11:30 PM'), '');
  assert.equal(agent.parseTimeInput('9 AM'), '');
});

test('validates direct reservation form data', () => {
  const result = agent.validateReservation({
    name: 'Amaan',
    date: '2027-01-10',
    time: '19:30',
    guests: '2',
    phone: ''
  });
  assert.equal(result.ok, true);
  assert.equal(result.reservation.guests, 2);
});

console.log('All TableTalk agent tests passed.');
