import { db } from '../db.js';
import stockService from '../services/stockService.js';
import orderRepository from '../repositories/orderRepository.js';
import paymentGateway from '../payment/paymentGateway.js';
import emailer from '../notifications/emailer.js';
import { config } from '../config.js';

export function checkout(body) {
  const { customerId, cardNumber, address } = body;
  if (!customerId) return { status: 400, body: { error: 'customerId required' } };
  if (!cardNumber) return { status: 400, body: { error: 'cardNumber required' } };
  if (!address || !address.street || !address.city || !address.postcode) {
    return { status: 400, body: { error: 'address incomplete' } };
  }

  const customer = db.customers[customerId];
  if (!customer) return { status: 404, body: { error: 'unknown customer' } };

  const cart = db.carts[customerId];
  if (!cart || cart.length === 0) return { status: 400, body: { error: 'cart is empty' } };

  // Re-check stock: someone else may have bought it since it went in the cart.
  for (const line of cart) {
    if (stockService.available(line.isbn) < line.quantity) {
      return { status: 409, body: { error: `not enough stock for ${line.isbn}` } };
    }
  }

  let subtotal = 0;
  let itemCount = 0;
  const lines = cart.map((l) => {
    const book = stockService.getBook(l.isbn);
    subtotal += book.price * l.quantity;
    itemCount += l.quantity;
    return { isbn: l.isbn, title: book.title, quantity: l.quantity, unitPrice: book.price };
  });

  let discount = 0;
  if (itemCount >= config.bulkDiscountMinItems) discount = subtotal * config.bulkDiscountRate;
  // Loyalty customers get 5% off as well.
  if (customer.loyaltyPoints >= 1000) discount += subtotal * 0.05;
  const shipping = subtotal - discount >= 50 ? 0 : 4.99;
  // Fix: totals like 97.47999999 were being charged as 9747 cents.
  subtotal = Math.round(subtotal * 100) / 100;
  discount = Math.round(discount * 100) / 100;
  const total = Math.round((subtotal - discount + shipping) * 100) / 100;

  for (const line of cart) stockService.reserve(line.isbn, line.quantity);

  const payment = paymentGateway.charge(cardNumber, Math.round(total * 100));
  if (!payment.ok) {
    for (const line of cart) stockService.release(line.isbn, line.quantity);
    return { status: 402, body: { error: payment.reason } };
  }

  const order = orderRepository.save({
    id: `ord_${db.orders.length + 1}`,
    customerId,
    lines,
    address,
    subtotal,
    discount,
    shipping,
    total,
    transactionId: payment.transactionId,
    status: 'paid',
    createdAt: new Date().toISOString(),
  });

  delete db.carts[customerId];

  emailer.send(
    customer.email,
    `Order ${order.id} confirmed`,
    `Thanks! We charged €${total.toFixed(2)} and will ship to ${address.street}, ${address.city}.`,
  );

  return { status: 201, body: order };
}

export function getOrder(id) {
  const order = orderRepository.findById(id);
  if (!order) return { status: 404, body: { error: 'order not found' } };
  return { status: 200, body: order };
}

export function cancelOrder(id) {
  const order = orderRepository.findById(id);
  if (!order) return { status: 404, body: { error: 'order not found' } };
  if (order.status !== 'paid') return { status: 409, body: { error: `cannot cancel a ${order.status} order` } };

  paymentGateway.refund(order.transactionId);
  for (const line of order.lines) stockService.release(line.isbn, line.quantity);
  orderRepository.markStatus(id, 'cancelled');

  const customer = db.customers[order.customerId];
  emailer.send(customer.email, `Order ${order.id} cancelled`, `We refunded €${order.total.toFixed(2)}.`);

  return { status: 200, body: orderRepository.findById(id) };
}
