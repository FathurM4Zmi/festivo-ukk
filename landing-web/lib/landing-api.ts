export const LANDING_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

export type LandingApiError = Error & {
  status: number;
  errors?: Record<string, string>;
};

const makeError = (
  message: string,
  status: number,
  errors?: Record<string, string>,
): LandingApiError => {
  const error = new Error(message) as LandingApiError;
  error.status = status;
  error.errors = errors;
  return error;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;

  try {
    res = await fetch(`${LANDING_API_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      cache: "no-store",
    });
  } catch {
    throw makeError(
      "Tidak dapat terhubung ke server. Pastikan backend berjalan.",
      0,
    );
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw makeError(
      payload.message || "Terjadi kesalahan. Coba lagi.",
      res.status,
      payload.errors,
    );
  }
  return payload as T;
}

export type PublicArtist = {
  id: number;
  name: string;
  genre: string | null;
  photo_url: string | null;
};

export type PublicCategory = {
  id: number;
  name: string;
  price: number;
  quota: number;
  sold: number;
  remaining: number;
  description: string | null;
  percent_sold: number;
};

export type PublicEvent = {
  id: number;
  title: string;
  venue: string;
  city: string;
  event_date: string;
  poster_url: string | null;
  sales_status: string;
  min_price: number | null;
  total_quota: number;
  total_sold: number;
  remaining: number;
  percent_sold: number;
  is_sold_out: boolean;
};

export type PublicEventDetail = PublicEvent & {
  description: string | null;
  categories: PublicCategory[];
  artists: PublicArtist[];
};

export const fetchEvents = async (): Promise<PublicEvent[]> => {
  const res = await request<{ data: PublicEvent[] }>("/events");
  return (res.data || []).map((event) => ({
    ...event,
    min_price: event.min_price === null ? null : Number(event.min_price),
    total_quota: Number(event.total_quota),
    total_sold: Number(event.total_sold),
    remaining: Number(event.remaining),
    percent_sold: Number(event.percent_sold),
  }));
};

export const fetchEventDetail = async (
  id: number,
): Promise<PublicEventDetail> => {
  const res = await request<{ data: PublicEventDetail }>(`/events/${id}`);
  const event = res.data;
  return {
    ...event,
    min_price: event.min_price === null ? null : Number(event.min_price),
    total_quota: Number(event.total_quota),
    total_sold: Number(event.total_sold),
    remaining: Number(event.remaining),
    percent_sold: Number(event.percent_sold),
    categories: (event.categories || []).map((category) => ({
      ...category,
      price: Number(category.price),
      quota: Number(category.quota),
      sold: Number(category.sold),
      remaining: Number(category.remaining),
      percent_sold: Number(category.percent_sold),
    })),
  };
};

export type PublicRadioTrack = {
  id: number;
  title: string;
  artist: string;
  spotify_url: string;
  is_active: boolean;
  embed_url: string | null;
};

export const fetchRadio = async (): Promise<PublicRadioTrack[]> => {
  const res = await request<{ data: PublicRadioTrack[] }>("/radio");
  return (res.data || []).filter((track) => track.is_active && track.embed_url);
};
