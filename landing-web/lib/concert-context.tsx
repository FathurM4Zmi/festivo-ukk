"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toConcert, toTier, type Concert, type TicketTier } from "./data";
import { fetchEventDetail, fetchEvents, type PublicEventDetail } from "./landing-api";

type ConcertState = {
  concerts: Concert[];
  concert: Concert | null;
  detail: PublicEventDetail | null;
  tiers: TicketTier[];
  tier: TicketTier | null;
  loading: boolean;
  detailLoading: boolean;
  error: string;
  selectConcert: (concert: Concert) => void;
  selectTier: (tier: TicketTier) => void;
};

const ConcertContext = createContext<ConcertState | null>(null);

export function ConcertProvider({ children }: { children: ReactNode }) {
  const [concerts, setConcerts] = useState<Concert[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<PublicEventDetail | null>(null);
  const [tiers, setTiers] = useState<TicketTier[]>([]);
  const [tier, setTier] = useState<TicketTier | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  const detailRequest = useRef(0);

  const loadDetail = useCallback(async (concert: Concert) => {
    const requestId = ++detailRequest.current;
    setSelectedId(concert.id);
    setDetail(null);
    setTiers([]);
    setTier(null);
    setDetailLoading(true);

    try {
      const data = await fetchEventDetail(concert.id);
      if (requestId !== detailRequest.current) return;
      setDetail(data);
      const mapped = data.categories.map(toTier);
      setTiers(mapped);
      setTier(mapped.find((item) => item.stock !== "sold") ?? mapped[0] ?? null);
    } catch {
      if (requestId === detailRequest.current) {
        setTiers([]);
        setTier(null);
      }
    } finally {
      if (requestId === detailRequest.current) setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const list = await fetchEvents();
        if (!active) return;
        const mapped = list.map((event) => toConcert(event));
        setConcerts(mapped);
        const preferred =
          mapped.find((item) => item.priceFrom > 0 && item.salesStatus === "open") ??
          mapped.find((item) => item.salesStatus === "open") ??
          mapped[0];
        if (preferred) void loadDetail(preferred);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Gagal memuat daftar konser.",
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [loadDetail]);

  const concert = useMemo(
    () => concerts.find((item) => item.id === selectedId) ?? null,
    [concerts, selectedId],
  );

  const selectConcert = useCallback(
    (next: Concert) => {
      void loadDetail(next);
    },
    [loadDetail],
  );

  const selectTier = useCallback((next: TicketTier) => {
    setTier(next);
  }, []);

  const value = useMemo(
    () => ({
      concerts,
      concert,
      detail,
      tiers,
      tier,
      loading,
      detailLoading,
      error,
      selectConcert,
      selectTier,
    }),
    [
      concerts,
      concert,
      detail,
      tiers,
      tier,
      loading,
      detailLoading,
      error,
      selectConcert,
      selectTier,
    ],
  );

  return (
    <ConcertContext.Provider value={value}>{children}</ConcertContext.Provider>
  );
}

export function useConcerts() {
  const ctx = useContext(ConcertContext);
  if (!ctx) throw new Error("useConcerts must be used inside ConcertProvider");
  return ctx;
}
