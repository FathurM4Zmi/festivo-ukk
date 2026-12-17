"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { setSession } from "@/lib/auth";
import type { User } from "@/lib/types";
import { Alert } from "@/components/ui";

function IconEye({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconEyeOff({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.4 4.3M6.4 6.4A17.6 17.6 0 0 0 2 12s3.5 7 10 7a10.9 10.9 0 0 0 4.6-1.1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch<{ data: { token: string; user: User } }>("/auth/login", {
        method: "POST",
        body: { email, password },
      });

      if (res.data.user.role === "customer") {
        setError("Akun ini adalah akun pelanggan. Gunakan aplikasi mobile untuk memesan tiket.");
        return;
      }

      setSession(res.data.token, res.data.user);
      router.replace(res.data.user.role === "organizer" ? "/organizer" : "/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Gagal masuk. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0a0718] px-4 py-8 sm:px-6">
      {/* Aurora background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 size-[460px] rounded-full bg-[#6d4aff]/45 blur-[130px]" />
        <div className="absolute -right-20 bottom-0 size-[420px] rounded-full bg-[#ff3d9a]/35 blur-[140px]" />
        <div className="absolute left-1/2 top-1/2 size-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3de0ff]/15 blur-[140px]" />
      </div>

      <div className="relative grid w-full max-w-[1000px] gap-3 rounded-[2rem] border border-white/10 bg-white/[0.06] p-3 backdrop-blur-xl sm:p-4 lg:grid-cols-[1.04fr_1fr]">
        {/* Panel kiri */}
        <div className="relative hidden min-h-[540px] flex-col justify-between overflow-hidden rounded-[1.6rem] p-9 lg:flex">
          <img
            src="https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&q=80"
            alt="Suasana konser"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(110% 100% at 15% 15%, rgba(109,74,255,0.92) 0%, rgba(109,74,255,0) 58%)," +
                "radial-gradient(110% 90% at 85% 85%, rgba(255,61,154,0.85) 0%, rgba(255,61,154,0) 55%)," +
                "linear-gradient(160deg, rgba(10,7,24,0.55) 0%, rgba(10,7,24,0.82) 100%)",
            }}
          />

          <div className="relative flex items-center">
            <span className="rounded-2xl bg-white/95 px-4 py-2.5 shadow-[0_12px_36px_-16px_rgba(0,0,0,0.6)]">
              <img src="/festivo-logo.png" alt="Festivo" className="h-11 w-auto object-contain" />
            </span>
          </div>

          <div className="relative max-w-[320px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#d7ff4f] backdrop-blur">
              Panel Admin &amp; Organizer
            </span>
            <h2 className="mt-4 font-display text-[26px] font-extrabold leading-[1.15] tracking-tight text-white">
              Kelola konser dan tiket dalam satu diagram.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/70">
              Setiap informasi tersaji dalam kotak yang rapi — penjualan, kuota, pesanan, hingga prediksi sold out.
            </p>
          </div>
        </div>

        {/* Panel form */}
        <div className="flex flex-col justify-center rounded-[1.6rem] bg-white px-5 py-9 sm:px-10 lg:px-11">
          <div className="mx-auto w-full max-w-[380px]">
            <div className="mb-6 flex items-center lg:hidden">
              <img src="/festivo-logo.png" alt="Festivo" className="h-11 w-auto object-contain" />
            </div>

            <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-[#17142b]">
              Masuk ke akun
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#8d88a8]">
              Akses panel admin dan organizer untuk mengelola konser, tiket, dan pesanan Anda.
            </p>

            <form onSubmit={submit} className="mt-7 space-y-5">
              {error && <Alert type="error" message={error} onClose={() => setError("")} />}

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#17142b]" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#d5cdee] bg-[#faf9ff] px-3.5 py-3 text-sm text-[#17142b] outline-none transition placeholder:text-[#9d98b8] focus:border-[#6d4aff] focus:bg-white focus:ring-4 focus:ring-[#6d4aff]/15"
                  placeholder="nama@email.com"
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-[#17142b]" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#d5cdee] bg-[#faf9ff] px-3.5 py-3 pr-11 text-sm text-[#17142b] outline-none transition placeholder:text-[#9d98b8] focus:border-[#6d4aff] focus:bg-white focus:ring-4 focus:ring-[#6d4aff]/15"
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center text-[#9d98b8] transition hover:text-[#6d4aff]"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPassword ? <IconEyeOff className="h-[18px] w-[18px]" /> : <IconEye className="h-[18px] w-[18px]" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-[#6d4aff] via-[#8b5cff] to-[#ff3d9a] px-4 py-3 text-sm font-semibold text-white shadow-[0_16px_34px_-16px_rgba(109,74,255,0.9)] transition hover:brightness-110 active:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Memeriksa..." : "Masuk"}
              </button>
            </form>

            <p className="mt-8 text-center text-[12px] text-[#9d98b8]">
              Akses khusus staf admin &amp; organizer.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
