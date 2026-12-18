import * as inventoryDao from '../dao/inventoryDao.js';

const stockService = {
  getBook(isbn) {
    return inventoryDao.findBook(isbn);
  },

  available(isbn) {
    return inventoryDao.getStock(isbn);
  },

  reserve(isbn, quantity) {
    const current = inventoryDao.getStock(isbn);
    inventoryDao.setStock(isbn, current - quantity);
  },

  release(isbn, quantity) {
    const current = inventoryDao.getStock(isbn);
    inventoryDao.setStock(isbn, current + quantity);
  },
};

export default stockService;
