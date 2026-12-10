const STORAGE_KEY = 'loginHistory';
const MAX_ITEMS = 10;

export const getLoginHistory = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const recordLoginHistory = ({ email = '', role = '' } = {}) => {
  const item = {
    id: `${Date.now()}`,
    email,
    role,
    loggedAt: new Date().toISOString(),
    device: navigator.userAgent || 'Browser'
  };
  const nextHistory = [item, ...getLoginHistory()].slice(0, MAX_ITEMS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextHistory));
  return nextHistory;
};
