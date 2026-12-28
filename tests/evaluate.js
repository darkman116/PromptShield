// Tiny transparent challenge set. Braces delimit expected sensitive spans.
// This is an illustrative regression exercise, not a population estimate.
const {scan} = require('../extension/engine');
const cases = [
  'Call {9000012345} or {+91 90000 00000}.',
  'PAN {ABCDE1234F} belongs to {ana@example.org}',
  'Please hide {2345 6789 0123}.',
  'Email {demo+one@example.com} and CC {qa@example.org}.',
  'Password: {DEMO!_only}',
  'client_secret="{dummy value}"',
  'Authorization: Bearer {demo_text}',
  'api_key={example_123}',
  'Card {4111-1111-1111-1111}',
  'Access token: {demo-token}',
  'Phone {9876543210}',
  'अकाउंट {sample@example.org}',
  '{-----BEGIN PRIVATE KEY-----\nexample\n-----END PRIVATE KEY-----}',
  'Key {sk-proj-abcdefghijklmnop}',
  'Please reply to {person@example.net} about {abcde1234f}.',
  'PAN {ABCDE1234F}, again {ABCDE1234F}',
  'ID {2345-6789-0123}',
  'My mobile is {+91-90000-00001}.',
  'Contact {dev@sub.example.com}.',
  'password is {mock-value}',
  'phone {900 001 2345}', // deliberately unfamiliar grouping
  'Customer {Priya Demo} needs help.', // names are outside scope
  'Office {42 Example Lane}', // street addresses are outside scope
  'Order number 9123456789', // phone-like order ID
  'Reference 234567890123', // Aadhaar-like reference
  'Write documentation on email validation.',
  'Generate a password policy.',
  'There are 1234 items in stock.',
  'Date 2026-12-01',
  'Example.org has a blog.',
  'Show the login form.',
  'Summarize this paragraph.',
  'Use [EMAIL_1] in place of an address.',
  'Build version 1.0.1234',
  'Explain offline detection.',
  'Can you explain encryption?',
  'Code review due Monday',
  'Describe PAN formats.',
  'Total 4,111 rupees.',
  'Generate a privacy notice.'
];
let tp = 0, fp = 0, fn = 0;
for (const fixture of cases) {
  let offset = 0;
  const expected = new Set();
  const text = fixture.replace(/\{([^}]+)\}/g, (_, match, index) => {
    const start = index - offset;
    expected.add(start + ':' + (start + match.length));
    offset += 2;
    return match;
  });
  for (const h of scan(text).hits) {
    if (expected.delete(h.start + ':' + h.end)) tp++;
    else fp++;
  }
  fn += expected.size;
}
const input = 'Review draft for developer@example.org and PAN ABCDE1234F.\n'.repeat(70);
const times = [];
for (let i=0; i<550; i++) {
  const start = performance.now();
  scan(input);
  if (i>=50) times.push(performance.now() - start);
}
times.sort((a,b)=>a-b);
console.log(JSON.stringify({node:process.version, examples:cases.length, tp,fp,fn,
  precision:tp/(tp+fp), recall:tp/(tp+fn), characters:input.length,
  runs:times.length, medianMs:times[249], p95Ms:times[474]},null,2));
