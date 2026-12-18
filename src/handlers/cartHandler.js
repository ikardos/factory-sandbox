import { db } from '../db.js';
import stockService from '../services/stockService.js';
import { round2 } from '../utils/money.js';

export function addToCart(body) {
  const { customerId, isbn, quantity } = body;
  if (!customerId) return { status: 400, body: { error: 'customerId required' } };
  if (!isbn) return { status: 400, body: { error: 'isbn required' } };
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { status: 400, body: { error: 'quantity must be a positive integer' } };
  }

  const book = stockService.getBook(isbn);
  if (!book) return { status: 404, body: { error: 'unknown book' } };
  if (stockService.available(isbn) < quantity) {
    return { status: 409, body: { error: 'not enough stock' } };
  }

  const cart = db.carts[customerId] || (db.carts[customerId] = []);
  const line = cart.find((l) => l.isbn === isbn);
  if (line) line.quantity += quantity;
  else cart.push({ isbn, quantity });

  return { status: 200, body: viewCart(customerId).body };
}

export function viewCart(customerId) {
  const cart = db.carts[customerId] || [];
  const lines = cart.map((l) => {
    const book = stockService.getBook(l.isbn);
    return { isbn: l.isbn, title: book.title, quantity: l.quantity, lineTotal: round2(book.price * l.quantity) };
  });
  const subtotal = round2(lines.reduce((sum, l) => sum + l.lineTotal, 0));

  // Bulk discount: 10% off orders of 5+ books.
  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);
  const discount = itemCount >= 5 ? round2(subtotal * 0.1) : 0;

  return { status: 200, body: { lines, subtotal, discount, total: round2(subtotal - discount) } };
}
