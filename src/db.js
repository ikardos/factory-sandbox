// In-memory storage. Swap for a real database later.
export const db = {
  books: [
    { isbn: '978-0132350884', title: 'Clean Code', price: 32.5, stock: 4 },
    { isbn: '978-0201633610', title: 'Design Patterns', price: 45.0, stock: 2 },
    { isbn: '978-0134757599', title: 'Refactoring', price: 39.99, stock: 7 },
    { isbn: '978-1617294549', title: 'Microservices Patterns', price: 49.95, stock: 1 },
  ],
  carts: {},
  orders: [],
  customers: {
    alice: { id: 'alice', email: 'alice@example.com', loyaltyPoints: 1200 },
    bob: { id: 'bob', email: 'bob@example.com', loyaltyPoints: 0 },
  },
};

export function reset() {
  db.carts = {};
  db.orders = [];
}
