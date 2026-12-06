"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { AuthSplitLayout, GoogleIcon } from "@/components/auth/AuthSplitLayout";

export default function RegisterPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const pwScore =
    (password.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(password) && /[a-z]/.test(password) ? 1 : 0) +
    (/\d/.test(password) || /[^A-Za-z0-9]/.test(password) ? 1 : 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName,
          email,
          password,
          phone: phone.trim() || undefined,
          acceptTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      router.push("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout>
      <div className="space-y-5">
        <div className="space-y-1">
          <h1 className="font-display font-extrabold text-3xl text-foreground">Create an account</h1>
          <p className="text-xs text-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-cobalt hover:underline">
              Log in
            </Link>
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3.5 text-sm" autoComplete="off">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <input
                id="reg-first"
                type="text"
                required
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                className="w-full h-11 px-3.5 rounded-[10px] bg-surface-2 border border-border focus:outline-none focus:ring-2 focus:ring-cobalt/35"
              />
            </div>
            <div>
              <input
                id="reg-last"
                type="text"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
                className="w-full h-11 px-3.5 rounded-[10px] bg-surface-2 border border-border focus:outline-none focus:ring-2 focus:ring-cobalt/35"
              />
            </div>
          </div>

          <input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full h-11 px-3.5 rounded-[10px] bg-surface-2 border border-border focus:outline-none focus:ring-2 focus:ring-cobalt/35"
          />

          <div className="flex items-center h-11 rounded-[10px] bg-surface-2 border border-border overflow-hidden focus-within:ring-2 focus-within:ring-cobalt/35">
            <span className="px-3 text-xs font-semibold text-muted border-r border-border h-full flex items-center bg-surface/50">
              +91
            </span>
            <input
              id="reg-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              autoComplete="tel-national"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="Mobile number (optional)"
              className="flex-1 h-full px-3 bg-transparent focus:outline-none"
            />
          </div>

          <div>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-3.5 pr-10 rounded-[10px] bg-surface-2 border border-border focus:outline-none focus:ring-2 focus:ring-cobalt/35"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-foreground"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {password.length > 0 && (
              <div className="mt-1.5 flex items-center gap-1.5">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      pwScore >= step
                        ? pwScore === 3
                          ? "bg-success"
                          : pwScore === 2
                            ? "bg-amber-500"
                            : "bg-danger"
                        : "bg-border"
                    }`}
                  />
                ))}
                <span className="text-[11px] text-muted ml-1">
                  {pwScore === 3 ? "Strong" : pwScore === 2 ? "Fair" : "Weak"}
                </span>
              </div>
            )}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              required
              className="mt-0.5 accent-cobalt"
            />
            <span>
              By creating an account you agree to our{" "}
              <Link href="/terms" className="text-cobalt font-semibold hover:underline">Terms of use</Link> and{" "}
              <Link href="/privacy" className="text-cobalt font-semibold hover:underline">Privacy policy</Link> (India DPDP Act).
            </span>
          </label>

          {error && (
            <div className="p-2.5 rounded-lg bg-danger/10 border border-danger/25 text-xs font-semibold text-danger">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-[10px] bg-cobalt text-white font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="flex items-center gap-3 text-xs text-muted">
          <div className="h-px flex-1 bg-border" />
          <span>Or register with</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={() => {
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- /api/auth/google is an API route (OAuth redirect), not a page
            window.location.href = "/api/auth/google";
          }}
          className="flex items-center justify-center gap-2.5 w-full h-11 rounded-[10px] border border-border bg-surface-2 hover:bg-surface font-semibold text-sm text-foreground transition-colors"
        >
          <GoogleIcon />
          <span>Google</span>
        </button>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
          <ShieldCheck className="w-3.5 h-3.5 text-success" />
          <span>SMS verification activates after TRAI DLT approval · India DPDP Secured</span>
        </div>
      </div>
    </AuthSplitLayout>
  );
}
