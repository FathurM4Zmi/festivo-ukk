import type {
  PublicCategory,
  PublicEvent,
  PublicEventDetail,
} from "./landing-api";

export type StockStatus = "available" | "fast" | "sold";

export type Concert = {
  id: number;
  title: string;
  artist: string;
  city: string;
  venue: string;
  date: string;
  day: string;
  month: string;
  tag: string;
  priceFrom: number;
  image: string;
  remaining: number;
  isSoldOut: boolean;
  percentSold: number;
  description?: string | null;
  salesStatus: string;
};

export type TicketTier = {
  id: number;
  name: string;
  tagline: string;
  price: number;
  stock: StockStatus;
  perks: string[];
  accent: string;
  remaining: number;
  percentSold: number;
};

export const IMAGES = {
  hero: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1600&q=70&fm=webp",
  venue:
    "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1600&q=80",
  stage:
    "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1600&q=80",
  fallback:
    "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=80",
};

export const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MEI",
  "JUN",
  "JUL",
  "AGU",
  "SEP",
  "OKT",
  "NOV",
  "DES",
];

export const TICKET_WAR_DATE = new Date("2026-12-01T10:00:00+07:00");

const ACCENTS = [
  "from-sky-300/80 to-violet-300/60",
  "from-violet-300/80 to-pink-300/60",
  "from-pink-300/80 to-sky-300/60",
  "from-sky-300/70 to-pink-300/60",
];

export const formatIDR = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

export const formatDate = (value: string) => {
  const date = new Date(value.includes(" ") ? value.replace(" ", "T") : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
};

const parseDateParts = (value: string) => {
  const datePart = value.slice(0, 10);
  const [year, month, day] = datePart.split("-");
  return {
    datePart,
    year: Number(year),
    day: day || "01",
    month: MONTHS[Math.max(0, Number(month) - 1)] || "JAN",
  };
};

export const toConcert = (
  event: PublicEvent,
  detail?: PublicEventDetail | null,
): Concert => {
  const { datePart, day, month } = parseDateParts(event.event_date);
  const [titleArtist, ...rest] = event.title.split(":");
  const title = rest.length ? rest.join(":").trim() : event.title;
  const artist = (
    detail?.artists?.map((item) => item.name).join(" · ") || titleArtist
  )
    .replace(/\s+live in concert$/i, "")
    .replace(/\s+concert$/i, "")
    .trim();
  const detailMin = detail?.categories?.length
    ? Math.min(...detail.categories.map((item) => Number(item.price)))
    : null;
  const priceFrom = event.min_price ?? detailMin ?? 0;

  return {
    id: event.id,
    title,
    artist,
    city: event.city,
    venue: event.venue,
    date: datePart,
    day,
    month,
    tag: `${event.city} · ${event.sales_status === "open" ? "On sale" : "Closed"}`,
    priceFrom: Number(priceFrom),
    image: event.poster_url || IMAGES.fallback,
    remaining: Number(event.remaining),
    isSoldOut: Boolean(event.is_sold_out),
    percentSold: Number(event.percent_sold),
    description: detail?.description ?? null,
    salesStatus: event.sales_status,
  };
};

export const toTier = (
  category: PublicCategory,
  index: number,
): TicketTier => {
  const remaining = Number(category.remaining);
  const percent = Number(category.percent_sold);
  const stock: StockStatus =
    remaining <= 0 ? "sold" : percent >= 70 ? "fast" : "available";

  const perks = (category.description || "")
    .split(/\+|,|\/|&/)
    .map((item) => item.trim())
    .filter(Boolean);

  return {
    id: category.id,
    name: category.name,
    tagline: category.description || `Akses area ${category.name}`,
    price: Number(category.price),
    stock,
    perks: [
      ...perks.slice(0, 2),
      `${remaining} tiket tersisa`,
      "E-ticket dengan QR check-in",
    ],
    accent: ACCENTS[index % ACCENTS.length],
    remaining,
    percentSold: percent,
  };
};
