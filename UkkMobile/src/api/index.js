import {
  request,
  upload,
  setAuthToken,
  restoreAuthToken,
  getAuthToken,
  API_URL,
  API_ORIGIN,
  resolveAssetUrl,
  setUnauthorizedHandler,
  subscribeNetwork,
  isOnline,
  getErrorMessage,
  ApiError,
} from './client';

const toQuery = (params = {}) =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');

/* -------------------------------- EVENTS -------------------------------- */

/** GET /events?search=&city= — hanya konser published, urut tanggal terdekat. */
export const fetchEvents = async (params = {}) => {
  const query = toQuery(params);
  const res = await request(`/events${query ? `?${query}` : ''}`);
  return res.data || [];
};

/** GET /events/:id — detail + kategori tiket + line-up artis. */
export const fetchEventDetail = async (id) => {
  const res = await request(`/events/${id}`);
  return res.data;
};

/** GET /events/:id/stats — statistik live (opsional untuk badge "Terjual X%"). */
export const fetchEventStats = async (id) => {
  const res = await request(`/events/${id}/stats`);
  return res.data;
};

/* --------------------------------- AUTH --------------------------------- */

/** POST /auth/login — mengembalikan { token, user } tanpa menyimpan sesi. */
export const loginAccount = async (email, password) => {
  const res = await request('/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuthHandler: true,
  });
  return res.data;
};

/** POST /auth/register — mengembalikan { token, user } tanpa menyimpan sesi. */
export const registerAccount = async ({ name, email, password, phone }) => {
  const res = await request('/auth/register', {
    method: 'POST',
    body: { name, email, password, phone: phone || undefined },
    skipAuthHandler: true,
  });
  return res.data;
};

/** GET /auth/me — profil pengguna aktif. */
export const fetchProfile = async () => {
  const res = await request('/auth/me');
  return res.data;
};

/* -------------------------------- ORDERS -------------------------------- */

/** POST /orders */
export const createOrder = async ({ eventId, items, paymentMethod, note }) => {
  const res = await request('/orders', {
    method: 'POST',
    body: {
      event_id: Number(eventId),
      items: items.map((item) => ({
        ticket_category_id: Number(item.ticket_category_id),
        quantity: Number(item.quantity),
      })),
      payment_method: paymentMethod || undefined,
      note: note || undefined,
    },
  });
  return res.data;
};

/** GET /orders/my?status= */
export const fetchMyOrders = async (status) => {
  const query = toQuery({ status });
  const res = await request(`/orders/my${query ? `?${query}` : ''}`);
  return res.data || [];
};

/** GET /orders/:id */
export const fetchOrderDetail = async (id) => {
  const res = await request(`/orders/${id}`);
  return res.data;
};

/** POST /orders/:id/payment (multipart) */
export const uploadPaymentProof = async (orderId, file, paymentMethod) => {
  const res = await upload(`/orders/${orderId}/payment`, file, { payment_method: paymentMethod });
  return res.data;
};

/** POST /orders/:id/cancel */
export const cancelOrder = async (orderId) => {
  const res = await request(`/orders/${orderId}/cancel`, { method: 'POST' });
  return res;
};

/** GET /orders/:id/tickets */
export const fetchOrderTickets = async (orderId) => {
  const res = await request(`/orders/${orderId}/tickets`);
  return res.data || [];
};

export {
  setAuthToken,
  restoreAuthToken,
  getAuthToken,
  API_URL,
  API_ORIGIN,
  resolveAssetUrl,
  setUnauthorizedHandler,
  subscribeNetwork,
  isOnline,
  getErrorMessage,
  ApiError,
};
