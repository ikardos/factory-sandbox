export function round2(amount) {
  return Math.round(amount * 100) / 100;
}

export function formatEUR(amount) {
  return `€${round2(amount).toFixed(2)}`;
}
