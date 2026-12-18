import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, reset } from '../src/db.js';
import stockService from '../src/services/stockService.js';
import paymentGateway from '../src/payment/paymentGateway.js';
import orderRepository from '../src/repositories/orderRepository.js';
import emailer from '../src/notifications/emailer.js';
import { checkout, cancelOrder } from '../src/handlers/checkoutHandler.js';

const address = { street: '1 Main St', city: 'Budapest', postcode: '1011' };
const originals = {
  reserve: stockService.reserve,
  release: stockService.release,
  charge: paymentGateway.charge,
  refund: paymentGateway.refund,
  save: orderRepository.save,
  send: emailer.send,
};

let calls;

beforeEach(() => {
  reset();
  calls = { reserve: [], release: [], charge: [], refund: [], save: [], send: [] };
  stockService.reserve = (isbn, qty) => calls.reserve.push([isbn, qty]);
  stockService.release = (isbn, qty) => calls.release.push([isbn, qty]);
  paymentGateway.charge = (card, cents) => {
    calls.charge.push([card, cents]);
    return { ok: true, transactionId: 'tx_test' };
  };
  paymentGateway.refund = (tx) => {
    calls.refund.push(tx);
    return { ok: true };
  };
  orderRepository.save = (order) => {
    calls.save.push(order);
    return originals.save(order);
  };
  emailer.send = (...args) => calls.send.push(args);
});

afterEach(() => {
  stockService.reserve = originals.reserve;
  stockService.release = originals.release;
  paymentGateway.charge = originals.charge;
  paymentGateway.refund = originals.refund;
  orderRepository.save = originals.save;
  emailer.send = originals.send;
});

test('rejects an incomplete address', () => {
  db.carts.bob = [{ isbn: '978-0132350884', quantity: 1 }];
  const res = checkout({ customerId: 'bob', cardNumber: '4242', address: { street: 'x' } });
  assert.equal(res.status, 400);
});

test('charges the cart total in cents, reserves stock and emails the customer', () => {
  db.carts.bob = [{ isbn: '978-0132350884', quantity: 1 }];
  const res = checkout({ customerId: 'bob', cardNumber: '4242', address });
  assert.equal(res.status, 201);
  assert.deepEqual(calls.charge, [['4242', 3749]]);
  assert.deepEqual(calls.reserve, [['978-0132350884', 1]]);
  assert.equal(calls.save.length, 1);
  assert.equal(calls.send[0][0], 'bob@example.com');
  assert.equal(db.carts.bob, undefined);
});

test('releases reserved stock when the card is declined', () => {
  paymentGateway.charge = () => ({ ok: false, reason: 'card declined' });
  db.carts.bob = [{ isbn: '978-0132350884', quantity: 2 }];
  const res = checkout({ customerId: 'bob', cardNumber: '4000000000000000', address });
  assert.equal(res.status, 402);
  assert.deepEqual(calls.release, [['978-0132350884', 2]]);
  assert.equal(calls.save.length, 0);
});

test('cancelling refunds and releases stock', () => {
  db.carts.bob = [{ isbn: '978-0132350884', quantity: 1 }];
  const order = checkout({ customerId: 'bob', cardNumber: '4242', address }).body;
  const res = cancelOrder(order.id);
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'cancelled');
  assert.deepEqual(calls.refund, ['tx_test']);
  assert.deepEqual(calls.release, [['978-0132350884', 1]]);
});
