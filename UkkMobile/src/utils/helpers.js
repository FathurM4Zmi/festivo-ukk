export {
  formatRupiah,
  formatDate,
  formatDateShort,
  formatTime,
  formatDateTime,
  formatFileSize,
  parseDate,
} from './format';

export { getOrderStatus, ORDER_STATUS, ORDER_STATUS_TABS } from '../constants/status';

export const getDaysUntil = (dateStr) => {
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return 0;
  return Math.ceil((target.getTime() - Date.now()) / 86400000);
};
