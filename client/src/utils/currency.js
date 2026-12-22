const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export const formatINR = (amount) => {
  const numeric = Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  const rounded = Number(safeValue.toFixed(2));
  return Number.isInteger(rounded)
    ? inrWholeFormatter.format(rounded)
    : inrDecimalFormatter.format(rounded);
};

export const formatPriceWithUnit = (amount, unit = 'kg') => {
  return `${formatINR(amount)} / ${unit}`;
};
