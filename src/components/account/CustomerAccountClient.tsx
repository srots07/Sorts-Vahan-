"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  Calculator,
  Download,
  GitCompare,
  History,
  Lock,
  MessageSquare,
  ShieldAlert,
  User as UserIcon,
} from "lucide-react";
import type { NotificationPrefs } from "@/lib/customer-account";

type TabId =
  | "profile"
  | "saved"
  | "searches"
  | "calculations"
  | "comparisons"
  | "enquiries"
  | "notifications"
  | "security"
  | "privacy";

interface Props {
  initialUser: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    role: string;
    emailVerifiedAt: string | null;
    mobileVerifiedAt: string | null;
    preferredState: string | null;
    preferredCity: string | null;
    preferredPin: string | null;
    preferredCategory: string | null;
    preferredBrands: string[];
    notificationPrefs: NotificationPrefs;
    savedComparisons: { slugs: string[]; savedAt: string }[];
    recentSearches: { query: string; searchedAt?: string }[];
    deletionRequestedAt: string | null;
    deletionScheduledFor: string | null;
    createdAt: string;
  };
  alerts: { id: string; modelName: string; brandName: string; url: string; channel: string; status: string; notifiedAt: string | null }[];
  reviews: { id: string; modelName: string; brandName: string; rating: number; title: string; body: string; status: string }[];
  enquiries: { id: string; vehicleName: string; url: string | null; cityName: string; intent: string; status: string; createdAt: string }[];
  priceSnapshots: {
    id: string;
    vehicleName: string;
    url: string | null;
    cityName: string;
    stateCode: string;
    exShowroomInr: number | null;
    onRoadInr: number | null;
    createdAt: string;
  }[];
  consentLogs: { id: string; kind: string; granted: boolean; createdAt: string }[];
  privacyRequests: { id: string; kind: string; status: string; scheduledFor: string | null; createdAt: string }[];
  sessions: { id: string; ipAddress: string | null; userAgent: string | null; lastActiveAt: string; isCurrent: boolean }[];
  brands: { id: string; name: string; slug: string }[];
  cities: { id: string; slug: string; name: string; state: string }[];
  /** Staff accounts get a link to the admin console. */
  isStaff?: boolean;
  /** False for accounts created with an email code or Google (they can set a password). */
  hasPassword?: boolean;
}

const TABS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "profile", label: "Profile", icon: UserIcon },
  { id: "saved", label: "Saved vehicles", icon: Bookmark },
  { id: "searches", label: "Recent searches", icon: History },
  { id: "calculations", label: "Price calculations", icon: Calculator },
  { id: "comparisons", label: "Saved comparisons", icon: GitCompare },
  { id: "enquiries", label: "Enquiries", icon: MessageSquare },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Lock },
  { id: "privacy", label: "Privacy", icon: ShieldAlert },
];

export function CustomerAccountClient({
  initialUser,
  alerts,
  reviews,
  enquiries,
  priceSnapshots,
  consentLogs,
  privacyRequests,
  sessions,
  brands,
  cities,
  isStaff = false,
  hasPassword = true,
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("profile");
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [sessionList, setSessionList] = useState(sessions);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  // Profile state
  const [name, setName] = useState(initialUser.name ?? "");
  const [phone, setPhone] = useState(initialUser.phone ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialUser.avatarUrl ?? "");
  const [preferredCity, setPreferredCity] = useState(initialUser.preferredCity ?? "");
  const [preferredState, setPreferredState] = useState(initialUser.preferredState ?? "");
  const [preferredPin, setPreferredPin] = useState(initialUser.preferredPin ?? "");
  const [preferredCategory, setPreferredCategory] = useState(initialUser.preferredCategory ?? "ALL");
  const [preferredBrands, setPreferredBrands] = useState<string[]>(initialUser.preferredBrands ?? []);

  // Notifications
  const [priceAlerts, setPriceAlerts] = useState(initialUser.notificationPrefs.priceAlerts);
  const [newsletter, setNewsletter] = useState(initialUser.notificationPrefs.newsletter);

  // Comparisons & searches
  const [comparisons, setComparisons] = useState(initialUser.savedComparisons);
  const [searches, setSearches] = useState(initialUser.recentSearches);
  const [deletionScheduledFor, setDeletionScheduledFor] = useState(initialUser.deletionScheduledFor);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_profile",
          name,
          phone: phone.trim() || null,
          preferredCity: preferredCity || null,
          preferredState: preferredState || null,
          preferredPin: preferredPin.trim() || null,
          preferredCategory: preferredCategory as "CAR" | "BIKE" | "ALL",
          preferredBrands,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update profile");
      setStatusMsg("Profile and preferences saved.");
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update profile");
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (file: File) => {
    setErrorMsg("");
    setStatusMsg("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/account/avatar", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Avatar upload failed");
      return;
    }
    setAvatarUrl(data.avatarUrl);
    setStatusMsg("Avatar updated.");
  };

  const saveNotifications = async () => {
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_notifications",
          notificationPrefs: { priceAlerts, newsletter },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update notifications");
      setStatusMsg("Notification preferences updated (consent logged).");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save preferences");
    } finally {
      setSaving(false);
    }
  };

  const logoutAll = async () => {
    await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout_all" }),
    });
    router.push("/login");
    router.refresh();
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "change_password", currentPassword: pwCurrent, newPassword: pwNew }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(d.error || "Could not change the password");
      return;
    }
    setPwCurrent("");
    setPwNew("");
    setSessionList((prev) => prev.filter((s) => s.isCurrent));
    setStatusMsg(d.hadPassword ? "Password changed. Other devices were signed out." : "Password set. You can now sign in with email and password.");
    router.refresh();
  };

  const revokeSession = async (id: string) => {
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_session", sessionId: id }),
    });
    if (res.ok) {
      setSessionList((prev) => prev.filter((s) => s.id !== id));
      setStatusMsg("That device was signed out.");
    } else setErrorMsg("Could not sign out that device.");
  };

  const requestDeletion = async () => {
    setErrorMsg("");
    setStatusMsg("");
    const res = await fetch("/api/account/privacy", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || "Could not schedule deletion");
      return;
    }
    setDeletionScheduledFor(data.scheduledFor ?? data.request?.scheduledFor ?? null);
    setStatusMsg("Account deletion scheduled with a 30-day grace window.");
  };

  const cancelDeletion = async () => {
    setErrorMsg("");
    setStatusMsg("");
    const res = await fetch("/api/account/privacy", { method: "DELETE" });
    if (!res.ok) {
      setErrorMsg("Could not cancel deletion");
      return;
    }
    setDeletionScheduledFor(null);
    setStatusMsg("Pending account deletion cancelled.");
  };

  const toggleBrand = (slug: string) => {
    setPreferredBrands((prev) =>
      prev.includes(slug) ? prev.filter((b) => b !== slug) : [...prev, slug],
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="rounded-[14px] border border-border bg-surface p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={name || "Avatar"} className="w-14 h-14 rounded-full object-cover border border-border" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-cobalt/10 text-cobalt flex items-center justify-center font-bold text-xl">
              {(name || initialUser.email)[0]?.toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="font-display font-extrabold text-2xl text-foreground">{name || initialUser.email}</h1>
            <p className="text-xs text-muted">
              {initialUser.email} · {initialUser.emailVerifiedAt ? "Email verified" : "Email unverified"} ·{" "}
              {initialUser.mobileVerifiedAt ? "Mobile verified" : phone ? "Mobile unverified (SMS DLT pending)" : "No mobile"}
            </p>
          </div>
        </div>
        {isStaff && (
          <Link href="/admin" className="px-4 py-2 rounded-lg bg-cobalt text-white text-xs font-semibold">
            Admin Console →
          </Link>
        )}
      </div>

      {statusMsg && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 font-semibold">{statusMsg}</div>}
      {errorMsg && <div className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-xs text-danger font-semibold">{errorMsg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6 min-w-0">
        <nav className="rounded-[14px] border border-border bg-surface p-2 flex lg:flex-col gap-1.5 lg:gap-1 overflow-x-auto lg:overflow-visible no-scrollbar [touch-action:pan-x_pan-y] h-fit min-w-0">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => { setTab(t.id); setStatusMsg(""); setErrorMsg(""); }}
                className={`shrink-0 lg:w-full flex items-center gap-2 px-3 py-2 sm:py-2.5 rounded-lg text-xs font-semibold transition-colors text-left whitespace-nowrap ${
                  tab === t.id ? "bg-cobalt text-white" : "text-muted hover:bg-surface-2 hover:text-foreground"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="lg:col-span-3 rounded-[14px] border border-border bg-surface p-4 sm:p-6 min-w-0">
          {tab === "profile" && (
            <form onSubmit={saveProfile} className="space-y-5 text-sm">
              <h2 className="font-display font-bold text-lg">Profile &amp; Preferences</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile Number (optional)</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit Indian mobile" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Preferred City</label>
                  <select
                    value={
                      cities.find((c) => c.name === preferredCity && (!preferredState || c.state === preferredState))
                        ?.slug ?? ""
                    }
                    onChange={(e) => {
                      const found = cities.find((c) => c.slug === e.target.value);
                      setPreferredCity(found?.name ?? "");
                      setPreferredState(found?.state ?? "");
                    }}
                    className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
                  >
                    <option value="">Select city</option>
                    {cities.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({c.state})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Preferred PIN Code</label>
                  <input value={preferredPin} onChange={(e) => setPreferredPin(e.target.value)} maxLength={6} placeholder="e.g. 400001" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Preferred Vehicle Category</label>
                  <select value={preferredCategory} onChange={(e) => setPreferredCategory(e.target.value)} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border">
                    <option value="ALL">Cars &amp; Bikes</option>
                    <option value="CAR">Cars only</option>
                    <option value="BIKE">Bikes &amp; Scooters only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Profile Photo (max 2 MB)</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadAvatar(f);
                    }}
                    className="w-full text-xs text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-surface-2 file:text-foreground file:font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">Preferred Brands</label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto -m-1.5 p-1.5">
                  {brands.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => toggleBrand(b.slug)}
                      className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                        preferredBrands.includes(b.slug)
                          ? "bg-cobalt text-white border-cobalt"
                          : "bg-surface-2 border-border text-muted"
                      }`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={saving} className="px-5 h-10 rounded-lg bg-cobalt text-white font-semibold text-xs">
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </form>
          )}

          {tab === "saved" && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg">Saved Vehicles &amp; Launch Alerts</h2>
              {alerts.length === 0 ? (
                <p className="text-xs text-muted">No saved vehicles or launch alerts yet. Browse cars or bikes to save your favourites.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {alerts.map((a) => (
                    <Link key={a.id} href={a.url} className="p-3 rounded-lg bg-surface-2 border border-border flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm">{a.brandName} {a.modelName}</p>
                        <p className="text-[11px] text-muted">
                          {a.notifiedAt
                            ? `Launched — we emailed you on ${new Date(a.notifiedAt).toLocaleDateString()}`
                            : a.status === "LAUNCHED"
                              ? "Launched — your email is on its way"
                              : `Launch alert by ${a.channel.toLowerCase()}`}
                        </p>
                      </div>
                      <span className="text-xs text-cobalt font-semibold">View →</span>
                    </Link>
                  ))}
                </div>
              )}
              <h3 className="font-semibold text-sm pt-2">Your Reviews ({reviews.length})</h3>
              {reviews.length === 0 ? (
                <p className="text-xs text-muted">You have not submitted any reviews yet.</p>
              ) : (
                <div className="space-y-2">
                  {reviews.map((r) => (
                    <div key={r.id} className="p-3 rounded-lg bg-surface-2 border border-border text-xs">
                      <div className="flex justify-between font-semibold">
                        <span>{r.brandName} {r.modelName} — {r.title}</span>
                        <span>★ {r.rating}/5 ({r.status})</span>
                      </div>
                      <p className="text-muted mt-1">{r.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "searches" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg">Recent Searches</h2>
                {searches.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/account/profile", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "clear_searches" }),
                      });
                      setSearches([]);
                    }}
                    className="text-xs text-danger font-semibold"
                  >
                    Clear history
                  </button>
                )}
              </div>
              {searches.length === 0 ? (
                <p className="text-xs text-muted">No recent searches recorded.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {searches.map((s, idx) => (
                    <li key={idx} className="p-2.5 rounded-lg bg-surface-2 border border-border flex justify-between">
                      <span className="font-medium">{s.query}</span>
                      {s.searchedAt && <span className="text-muted">{new Date(s.searchedAt).toLocaleDateString()}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "calculations" && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg">Saved On-Road Price Calculations</h2>
              {priceSnapshots.length === 0 ? (
                <p className="text-xs text-muted">No saved price calculations yet. Use the On-Road Price Calculator on any vehicle page.</p>
              ) : (
                <div className="space-y-2">
                  {priceSnapshots.map((s) => (
                    <div key={s.id} className="p-3 rounded-lg bg-surface-2 border border-border flex items-center justify-between text-xs">
                      <div>
                        {s.url ? (
                          <Link href={s.url} className="font-semibold text-sm hover:text-cobalt">{s.vehicleName}</Link>
                        ) : (
                          <p className="font-semibold text-sm">{s.vehicleName}</p>
                        )}
                        <p className="text-muted">{s.cityName}, {s.stateCode} · {new Date(s.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm">
                          {s.onRoadInr !== null ? `₹${s.onRoadInr.toLocaleString("en-IN")}` : "On-road price incomplete"}
                        </p>
                        {s.exShowroomInr !== null && <p className="text-muted">Ex-showroom ₹{s.exShowroomInr.toLocaleString("en-IN")}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "comparisons" && (
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg">Saved Comparisons</h2>
              {comparisons.length === 0 ? (
                <p className="text-xs text-muted">No saved comparisons yet. Visit <Link href="/compare" className="text-cobalt underline">Compare</Link> to compare vehicles side-by-side.</p>
              ) : (
                <div className="space-y-2">
                  {comparisons.map((c, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-surface-2 border border-border flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold">{c.slugs.join(" vs ")}</p>
                        <p className="text-muted">{new Date(c.savedAt).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Link href={`/compare/${c.slugs.map(encodeURIComponent).join("-vs-")}`} className="text-cobalt font-semibold">Open</Link>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/account/profile", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ action: "remove_comparison", comparisonIndex: idx }),
                            });
                            setComparisons((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="text-danger"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "enquiries" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg">Your Enquiries</h2>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-surface-2 border border-border text-muted">
                  Dealer quotations: coming soon
                </span>
              </div>
              {enquiries.length === 0 ? (
                <p className="text-xs text-muted">No dealer enquiries submitted yet.</p>
              ) : (
                <div className="space-y-2">
                  {enquiries.map((e) => (
                    <div key={e.id} className="p-3 rounded-lg bg-surface-2 border border-border flex items-center justify-between text-xs">
                      <div>
                        {e.url ? (
                          <Link href={e.url} className="font-semibold text-sm hover:text-cobalt">{e.vehicleName}</Link>
                        ) : (
                          <p className="font-semibold text-sm">{e.vehicleName}</p>
                        )}
                        <p className="text-muted">{e.cityName} · {e.intent.replace("_", " ")} · {new Date(e.createdAt).toLocaleDateString()}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-cobalt/10 text-cobalt font-semibold">{e.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "notifications" && (
            <div className="space-y-4 text-sm">
              <h2 className="font-display font-bold text-lg">Notification Preferences</h2>
              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between p-3 rounded-lg bg-surface-2 border border-border">
                  <div>
                    <p className="font-semibold text-foreground">Transactional &amp; Security Alerts</p>
                    <p className="text-muted">Always enabled for enquiry status, OTPs, and account security.</p>
                  </div>
                  <input type="checkbox" checked disabled />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg bg-surface-2 border border-border cursor-pointer">
                  <div>
                    <p className="font-semibold text-foreground">Price-Drop &amp; Launch Alerts (Opt-in)</p>
                    <p className="text-muted">Receive email updates when ex-showroom prices or tax rules change.</p>
                  </div>
                  <input type="checkbox" checked={priceAlerts} onChange={(e) => setPriceAlerts(e.target.checked)} />
                </label>
                <label className="flex items-center justify-between p-3 rounded-lg bg-surface-2 border border-border cursor-pointer">
                  <div>
                    <p className="font-semibold text-foreground">Editorial Newsletter (Opt-in)</p>
                    <p className="text-muted">Weekly car &amp; bike reviews and comparisons.</p>
                  </div>
                  <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
                </label>
              </div>
              <button type="button" onClick={saveNotifications} disabled={saving} className="px-5 h-10 rounded-lg bg-cobalt text-white font-semibold text-xs">
                {saving ? "Saving..." : "Save Notification Preferences"}
              </button>
            </div>
          )}

          {tab === "security" && (
            <div className="space-y-4 text-sm">
              <form onSubmit={changePassword} className="p-4 rounded-lg bg-surface-2 border border-border space-y-2 text-xs">
                <h2 className="font-display font-bold text-lg">{hasPassword ? "Change password" : "Set a password"}</h2>
                {!hasPassword && <p className="text-muted">You signed up with an email code or Google. Set a password to also sign in with email + password.</p>}
                <div className="grid sm:grid-cols-2 gap-2">
                  {hasPassword && (
                    <input type="password" required value={pwCurrent} onChange={(e) => setPwCurrent(e.target.value)} placeholder="Current password" autoComplete="current-password" className="h-10 px-3 rounded-lg bg-surface border border-border" />
                  )}
                  <input type="password" required minLength={8} value={pwNew} onChange={(e) => setPwNew(e.target.value)} placeholder="New password (min 8 characters)" autoComplete="new-password" className="h-10 px-3 rounded-lg bg-surface border border-border" />
                </div>
                <button type="submit" className="px-4 h-9 rounded-lg bg-cobalt text-white font-semibold">{hasPassword ? "Change password" : "Set password"}</button>
              </form>
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg">Active Sessions</h2>
                <button type="button" onClick={logoutAll} className="px-3 py-1.5 rounded-lg bg-danger/10 text-danger text-xs font-semibold">
                  Logout from all devices
                </button>
              </div>
              <div className="space-y-2 text-xs">
                {sessionList.length === 0 ? (
                  <p className="text-muted">Current session active.</p>
                ) : (
                  sessionList.map((s) => (
                    <div key={s.id} className="p-3 rounded-lg bg-surface-2 border border-border flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">{s.userAgent?.slice(0, 72) || "Browser session"} {s.isCurrent ? "(This device)" : ""}</p>
                        <p className="text-muted">IP: {s.ipAddress ?? "unknown"} · Active {new Date(s.lastActiveAt).toLocaleString()}</p>
                      </div>
                      {!s.isCurrent && (
                        <button type="button" onClick={() => revokeSession(s.id)} className="shrink-0 text-danger font-semibold">
                          Sign out
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === "privacy" && (
            <div className="space-y-5 text-sm">
              <h2 className="font-display font-bold text-lg">Privacy &amp; DPDP Act Rights</h2>
              <div className="p-4 rounded-lg bg-surface-2 border border-border flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">Download My Data (JSON)</p>
                  <p className="text-xs text-muted">Export your profile, preferences, saved items, enquiries, and consent history.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- /api/account/privacy is an API route that downloads a file, not a page
                    window.location.href = "/api/account/privacy?download=1";
                  }}
                  className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-cobalt text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download JSON
                </button>
              </div>

              <div className="p-4 rounded-lg bg-danger/5 border border-danger/20 space-y-2">
                <p className="font-semibold text-sm text-danger">Delete My Account (30-Day Grace Period)</p>
                {deletionScheduledFor ? (
                  <div className="space-y-2 text-xs">
                    <p className="text-foreground">
                      Your account is scheduled for anonymisation/deletion on{" "}
                      <span className="font-bold">{new Date(deletionScheduledFor).toLocaleDateString()}</span>.
                    </p>
                    <button type="button" onClick={cancelDeletion} className="px-4 h-9 rounded-lg bg-surface border border-border font-semibold">
                      Cancel Deletion Request
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    <p className="text-muted">
                      After 30 days, your profile is deleted and past enquiries/reviews are anonymised. You can cancel anytime within 30 days.
                    </p>
                    <button type="button" onClick={requestDeletion} className="px-4 h-9 rounded-lg bg-danger text-white font-semibold">
                      Request Account Deletion
                    </button>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-semibold text-xs uppercase tracking-wider text-muted mb-2">Consent History</h3>
                {consentLogs.length === 0 ? (
                  <p className="text-xs text-muted">No consent changes recorded yet.</p>
                ) : (
                  <div className="space-y-1.5 text-xs">
                    {consentLogs.map((c) => (
                      <div key={c.id} className="p-2.5 rounded-lg bg-surface-2 border border-border flex justify-between">
                        <span>{c.kind}: <strong>{c.granted ? "Granted" : "Withdrawn"}</strong></span>
                        <span className="text-muted">{new Date(c.createdAt).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {privacyRequests.length > 0 && (
                <div>
                  <h3 className="font-semibold text-xs uppercase tracking-wider text-muted mb-2">Privacy Requests</h3>
                  <div className="space-y-1.5 text-xs">
                    {privacyRequests.map((p) => (
                      <div key={p.id} className="p-2.5 rounded-lg bg-surface-2 border border-border flex justify-between">
                        <span>{p.kind} — <strong>{p.status}</strong></span>
                        <span className="text-muted">{new Date(p.createdAt).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

