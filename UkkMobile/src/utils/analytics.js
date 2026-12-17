/**
 * Pencatat event analytics sesuai PRD:
 * view_event, select_ticket, create_order, upload_proof, view_ticket.
 * Saat ini hanya log di mode development; hubungkan ke provider analytics di sini.
 */
export const track = (event, properties = {}) => {
  if (__DEV__) {
    console.log('[analytics]', event, properties);
  }
};
