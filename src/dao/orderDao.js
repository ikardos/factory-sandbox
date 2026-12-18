import { db } from '../db.js';

export function insertOrder(order) {
  db.orders.push(order);
  return order;
}

export function selectOrderById(id) {
  return db.orders.find((o) => o.id === id);
}

export function selectOrdersByCustomer(customerId) {
  return db.orders.filter((o) => o.customerId === customerId);
}

export function updateOrderStatus(id, status) {
  const order = selectOrderById(id);
  if (order) order.status = status;
  return order;
}
