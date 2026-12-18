import * as orderDao from '../dao/orderDao.js';

const orderRepository = {
  save(order) {
    return orderDao.insertOrder(order);
  },

  findById(id) {
    return orderDao.selectOrderById(id);
  },

  findByCustomer(customerId) {
    return orderDao.selectOrdersByCustomer(customerId);
  },

  markStatus(id, status) {
    return orderDao.updateOrderStatus(id, status);
  },
};

export default orderRepository;
