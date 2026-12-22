const formatINR = (amount) => {
  const num = Number(amount);
  const safeValue = Number.isFinite(num) ? num : 0;
  const hasDecimals = !Number.isInteger(Number(safeValue.toFixed(2)));
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  }).format(safeValue);
};

module.exports = { formatINR };
