export const formatPence = (pence: number): string =>
  `£${(pence / 100).toFixed(2)}`;

export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/London',
  });
