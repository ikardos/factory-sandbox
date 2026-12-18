# factory-sandbox

A tiny bookshop ordering API, used as a target for the Infinity Software Factory's architecture review.

No dependencies. Needs Node 20+.

```sh
npm start   # http://localhost:3000
npm test
```

## Endpoints

| Method | Path                 | Body                                  |
| ------ | -------------------- | ------------------------------------- |
| POST   | `/cart`              | `{ customerId, isbn, quantity }`      |
| GET    | `/cart/:customerId`  |                                       |
| POST   | `/checkout`          | `{ customerId, cardNumber, address }` |
| GET    | `/orders/:id`        |                                       |
| POST   | `/orders/:id/cancel` |                                       |

Seed data lives in `src/db.js`: customers `alice` (loyalty member) and `bob`. Card numbers ending in `0000` are declined.
