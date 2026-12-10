const DEFAULT_ADMIN_PHONE = '6282121965278';
const STORAGE_KEY = 'adminWhatsappPhone';

export const normalizeWhatsappPhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return DEFAULT_ADMIN_PHONE;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
};

export const getAdminWhatsappPhone = () => normalizeWhatsappPhone(localStorage.getItem(STORAGE_KEY) || DEFAULT_ADMIN_PHONE);

export const setAdminWhatsappPhone = (value) => {
  const phone = normalizeWhatsappPhone(value);
  localStorage.setItem(STORAGE_KEY, phone);
  return phone;
};

export const buildAdminWhatsappUrl = ({ email = '', role = '', name = '', company = '' } = {}) => {
  const message = `Halo Admin BPS System.\n\nNama : ${name}\nEmail : ${email}\nRole : ${role}\nPerusahaan : ${company}\nKeperluan :\n☐ Aktivasi akun\n☐ Akun pending\n☐ Akun diblokir\n☐ Lupa password\n☐ Kendala login\n☐ Bug website\n☐ Permintaan fitur\n☐ Lainnya\n\nPenjelasan :\n\nTerima kasih.`;
  return `https://wa.me/${getAdminWhatsappPhone()}?text=${encodeURIComponent(message)}`;
};

export { DEFAULT_ADMIN_PHONE };
