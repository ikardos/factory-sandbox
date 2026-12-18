import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { addToCart, viewCart } from './handlers/cartHandler.js';
import { checkout, getOrder, cancelOrder } from './handlers/checkoutHandler.js';

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (err) {
        reject(err);
      }
    });
  });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let result;
    try {
      if (req.method === 'POST' && url.pathname === '/cart') {
        result = addToCart(await readJson(req));
      } else if (req.method === 'GET' && url.pathname.startsWith('/cart/')) {
        result = viewCart(url.pathname.split('/')[2]);
      } else if (req.method === 'POST' && url.pathname === '/checkout') {
        result = checkout(await readJson(req));
      } else if (req.method === 'GET' && url.pathname.startsWith('/orders/')) {
        result = getOrder(url.pathname.split('/')[2]);
      } else if (req.method === 'POST' && url.pathname.match(/^\/orders\/[^/]+\/cancel$/)) {
        result = cancelOrder(url.pathname.split('/')[2]);
      } else {
        result = { status: 404, body: { error: 'not found' } };
      }
    } catch (err) {
      result = { status: 500, body: { error: err.message } };
    }
    res.writeHead(result.status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(result.body));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 3000;
  createServer().listen(port, () => console.log(`bookshop listening on ${port}`));
}
