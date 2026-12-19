const week = 7 * 24 * 60 * 60 * 1000;
const date = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Colombo',
});

export function availabilityLabel(confirmedAt?: Date | string | null, now = Date.now()) {
  if (!confirmedAt) return 'Confirm availability with seller';
  const timestamp = new Date(confirmedAt).getTime();
  if (!Number.isFinite(timestamp) || timestamp > now || now - timestamp >= week) {
    return 'Confirm availability with seller';
  }
  return 'Seller confirmed availability on ' + date.format(timestamp);
}

// Leaving this field out must never renew a previous confirmation.
export function availabilityChange(choice?: 'confirm' | 'clear', now = new Date()) {
  if (!choice) return {};
  return { availabilityConfirmedAt: choice === 'confirm' ? now : null };
}
