// Fake payment provider. Card numbers ending in 0000 are declined.
const paymentGateway = {
  charge(cardNumber, amountInCents) {
    if (!cardNumber || String(cardNumber).endsWith('0000')) {
      return { ok: false, reason: 'card declined' };
    }
    return { ok: true, transactionId: `tx_${Date.now()}_${amountInCents}` };
  },

  refund(transactionId) {
    return { ok: true, transactionId };
  },
};

export default paymentGateway;
