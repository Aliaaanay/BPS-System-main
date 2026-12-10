export const parseCurrencyInput = (value) => String(value || '').replace(/[^0-9-]/g, '');

export const formatRupiah = (value) => {
  if (value === undefined || value === null || value === '') return 'Rp 0';
  const numericValue = Number(String(value).replace(/[^0-9-]/g, ''));
  if (Number.isNaN(numericValue)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(numericValue);
};
