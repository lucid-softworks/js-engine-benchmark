export function durationScale(us) {
  if (us >= 1_000_000) return { divisor: 1_000_000, unit: " s" };
  if (us >= 1_000) return { divisor: 1_000, unit: " ms" };
  return { divisor: 1, unit: " µs" };
}

export function formatDuration(us) {
  const { divisor, unit } = durationScale(us);
  return (us / divisor).toFixed(3) + unit;
}
