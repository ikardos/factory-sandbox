import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, reset } from '../src/db.js';
import { addToCart, viewCart } from '../src/handlers/cartHandler.js';

beforeEach(() => reset());

test('rejects a non-positive quantity', () => {
  const res = addToCart({ customerId: 'bob', isbn: '978-0132350884', quantity: 0 });
  assert.equal(res.status, 400);
});

test('rejects more than is in stock', () => {
  const res = addToCart({ customerId: 'bob', isbn: '978-1617294549', quantity: 2 });
  assert.equal(res.status, 409);
});

test('adds to an existing line instead of duplicating it', () => {
  addToCart({ customerId: 'bob', isbn: '978-0132350884', quantity: 1 });
  addToCart({ customerId: 'bob', isbn: '978-0132350884', quantity: 1 });
  assert.deepEqual(db.carts.bob, [{ isbn: '978-0132350884', quantity: 2 }]);
});

test('applies the bulk discount at five books', () => {
  addToCart({ customerId: 'bob', isbn: '978-0132350884', quantity: 4 });
  addToCart({ customerId: 'bob', isbn: '978-0201633610', quantity: 1 });
  const { body } = viewCart('bob');
  assert.equal(body.subtotal, 175);
  assert.equal(body.discount, 17.5);
  assert.equal(body.total, 157.5);
});

test('applies the loyalty discount for regulars', () => {
  addToCart({ customerId: 'alice', isbn: '978-0132350884', quantity: 1 });
  const { body } = viewCart('alice');
  assert.equal(body.discount, 1.63);
});
