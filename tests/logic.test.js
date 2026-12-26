'use strict';
const assert = require('node:assert');
const L = require('../js/logic.js');
let passed = 0;
function t(name, fn){ try{ fn(); passed++; console.log('ok -', name);}catch(e){ console.error('FAIL -', name, '\n', e.message); process.exitCode=1; } }

t('positive sentiment + topics', () => {
  const a = L.analyzeReview('Excellent friendly staff, very clean, delicious food', 5);
  assert.strictEqual(a.sentiment, 'positive');
  assert.ok(a.topics.some(x => x.topic === 'Staff & service'));
  assert.strictEqual(a.urgency, 'low');
});
t('negative sentiment, urgent, apologetic tone', () => {
  const a = L.analyzeReview('Rude staff, slow service, dirty place, worst', 1);
  assert.strictEqual(a.sentiment, 'negative'); assert.strictEqual(a.urgency, 'high');
  assert.strictEqual(a.suggestedTone, 'apologetic');
});
t('negation flips sentiment', () => {
  assert.strictEqual(L.analyzeReview('not good, not clean', 2).sentiment, 'negative');
});
t('Roman Urdu keywords detected', () => {
  const a = L.analyzeReview('Bohat acha khana, staff helpful, jagah saaf thi', 5);
  assert.strictEqual(a.sentiment, 'positive');
});
t('mixed 3-star', () => {
  assert.strictEqual(L.analyzeReview('Good food but slow and expensive', 3).sentiment, 'mixed');
});
t('5-star replies thank, name + business, no incentives', () => {
  const r = L.generateReplies({business:'Cafe Noor', customer:'Ahmed Raza', stars:5, text:'great', tone:'warm', language:'en'});
  assert.ok(r.length >= 3); assert.ok(r[0].includes('Ahmed')); assert.ok(r[0].includes('Cafe Noor'));
  r.forEach(x => assert.ok(!/discount|free|gift/i.test(x), 'no incentive offers'));
});
t('1-star replies apologise and move offline, never argue', () => {
  const r = L.generateReplies({business:'Cafe Noor', customer:'Bilal', stars:1, text:'rude staff slow', contact:'WhatsApp 0300-0000000'});
  assert.ok(/sorry|apolog/i.test(r.join(' '))); assert.ok(r.join(' ').includes('0300-0000000'));
  r.forEach(x => assert.ok(!/discount|refund you if|remove your review|change your review/i.test(x)));
});
t('Roman Urdu replies', () => {
  const r = L.generateReplies({business:'Cafe Noor', customer:'Ayesha', stars:5, text:'acha', language:'roman-urdu'});
  assert.ok(/shukriya/i.test(r.join(' '))); assert.ok(r[0].includes('Ayesha'));
  const neg = L.generateReplies({business:'Cafe Noor', stars:2, text:'kharab', language:'roman-urdu'});
  assert.ok(/afsos|maazrat/i.test(neg.join(' ')));
});
t('playbook covers ethics + urgency', () => {
  const p = L.deescalationPlaybook(1, L.analyzeReview('rude staff', 1));
  assert.ok(p.join(' ').includes('Never offer money'));
  assert.ok(/urgent/i.test(p[0]));
});
t('request messages: whatsapp EN + link, ethics note', () => {
  const r = L.requestMessages({business:'Cafe Noor', customer:'Ahmed', service:'dinner', link:'https://g.page/r/example', channel:'whatsapp', timing:'same-evening'});
  assert.deepStrictEqual(r.errors, []); assert.ok(r.messages[0].includes('https://g.page/r/example'));
  assert.ok(/never buy reviews/i.test(r.ethics)); assert.ok(r.timingAdvice.length > 10);
  r.messages.forEach(m => assert.ok(!/5-star|five star/i.test(m), 'never asks only for 5 stars'));
});
t('request messages: email subject, SMS length, Roman Urdu', () => {
  const e = L.requestMessages({business:'Cafe Noor', channel:'email'});
  assert.ok(e.messages[0].startsWith('Subject:'));
  const s = L.requestMessages({business:'Cafe Noor', channel:'sms', customer:'Ahmed', service:'a very long service description '.repeat(20)});
  s.messages.forEach(m => assert.ok(m.length <= 320));
  const u = L.requestMessages({business:'Cafe Noor', language:'roman-urdu'});
  assert.ok(/shukriya/i.test(u.messages.join(' ')));
});
t('request validation', () => {
  assert.ok(L.requestMessages({}).errors.length);
  assert.ok(L.requestMessages({business:'X', link:'not-a-url'}).errors.length);
});
t('review validation', () => {
  assert.ok(L.validateReview({text:'', stars:5}).length);
  assert.ok(L.validateReview({text:'ok', stars:9}).length);
  assert.deepStrictEqual(L.validateReview({text:'ok', stars:4}), []);
});
t('import pipe lines, CSV, JSON, errors', () => {
  let r = L.parseImport('Ahmed | 5 | Great service\nFatima | 2 | Slow and rude');
  assert.strictEqual(r.reviews.length, 2);
  r = L.parseImport('name,stars,date,source,text\nAhmed,5,2026-12-20,Google,"Great, clean place"');
  assert.strictEqual(r.reviews.length, 1); assert.ok(r.reviews[0].text.includes('Great, clean'));
  r = L.parseImport(JSON.stringify([{name:'A', stars:4, text:'good'}]));
  assert.strictEqual(r.reviews.length, 1);
  r = L.parseImport('garbage line'); assert.ok(r.errors.length);
  r = L.parseImport(''); assert.ok(r.errors.length);
});
t('analytics', () => {
  const a = L.analytics(L.SAMPLE.map(L.normalize));
  assert.strictEqual(a.total, 6); assert.ok(a.average > 3 && a.average < 3.5);
  assert.strictEqual(a.distribution[5], 2); assert.strictEqual(a.urgent, 2);
  assert.strictEqual(a.responseRate, 17); assert.ok(a.topTopics.length);
  assert.strictEqual(L.analytics([]).average, 0);
});
t('CSV export escapes quotes/commas', () => {
  const csv = L.toCSV([{name:'A "B"', stars:5, date:'2026-01-01', source:'Google', responded:true, text:'great, clean'}]);
  assert.ok(csv.includes('"A ""B"""')); assert.ok(csv.includes('"great, clean"'));
});
console.log('\n' + passed + ' tests passed' + (process.exitCode ? ' (with failures)' : ''));
