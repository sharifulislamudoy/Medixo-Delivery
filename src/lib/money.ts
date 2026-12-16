/** ৳1,23,456.50 (Bangladeshi grouping) */
export const taka = (n: number) => {
  const v = Math.round(n * 100) / 100;
  // whole taka without decimals, otherwise always two (৳12,233.10)
  return `৳${v.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })}`;
};
/** to paisa, for exact sums in the browser */
export const paisa = (n: number) => Math.round(n * 100);
