export function parseDecimalAmount(value: string, decimals: number): string {
  const normalized = value.trim();
  const match = /^(\d+)(?:\.(\d+))?$/.exec(normalized);
  if (!match) throw new Error('Amount must be a positive decimal number.');
  const whole = match[1];
  const fraction = match[2] ?? '';
  if (fraction.length > decimals) throw new Error(`Amount supports at most ${decimals} decimal places.`);
  return (BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, '0') || '0')).toString();
}

export function formatAtomicAmount(value: string, decimals: number, fractionDigits = 4): string {
  if (!/^\d+$/.test(value)) throw new Error('Atomic amount must be an unsigned integer.');
  const scale = 10n ** BigInt(decimals);
  const amount = BigInt(value);
  const whole = amount / scale;
  const fraction = (amount % scale).toString().padStart(decimals, '0').slice(0, fractionDigits).replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole.toString();
}
