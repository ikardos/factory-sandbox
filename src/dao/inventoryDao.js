import { db } from '../db.js';

export function findBook(isbn) {
  return db.books.find((b) => b.isbn === isbn);
}

export function getStock(isbn) {
  const book = findBook(isbn);
  return book ? book.stock : 0;
}

export function setStock(isbn, stock) {
  const book = findBook(isbn);
  if (book) book.stock = stock;
}
