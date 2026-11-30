"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, UserX, UserCheck, Trash2, Bell } from "lucide-react";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  emailVerified: boolean;
  city: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  deletionScheduledFor: string | null;
  reviews: number;
  alerts: number;
  leads: number;
};

export type AdminLaunchAlert = {
  id: string;
  modelName: string;
  contact: string;
  customer: string | null;
  channel: string;
  createdAt: string;
};

/** Admin → Customers: search customer accounts, suspend/reactivate them, and manage launch-alert subscribers. */
export function AdminCustomersPanel({
  canManage,
  alerts,
  onNotice,
}: {
  /** customer.privacy.manage — suspend/reactivate and remove alerts */
  canManage: boolean;
  alerts: AdminLaunchAlert[];
  onNotice: (text: string, ok: boolean) => void;
}) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ total: number; pageSize: number; canSeePii: boolean; customers: Customer[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [alertList, setAlertList] = useState(alerts);
  const [reloadKey, setReloadKey] = useState(0);

  // Loads a page of customers whenever the search, page or reload counter changes (state is set only in callbacks).
  useEffect(() => {
    let active = true;
    fetch(`/api/admin/customers?q=${encodeURIComponent(query)}&page=${page}`)
      .then(async (res) => {
        const d = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setLoadError(d.error || `Could not load customers (${res.status})`);
          return;
        }
        setLoadError("");
        setData(d);
      })
      .catch(() => active && setLoadError("Network error — could not load customers."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [query, page, reloadKey]);

  const load = useCallback(() => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }, []);

  const setStatus = async (c: Customer, status: "ACTIVE" | "SUSPENDED") => {
    if (status === "SUSPENDED" && !window.confirm(`Suspend ${c.name}? They will be signed out and can't log in until reactivated.`)) return;
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: c.id, status }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return onNotice(d.error || "Update failed", false);
    onNotice(status === "SUSPENDED" ? `Suspended ${c.name}.` : `Reactivated ${c.name}.`, true);
    load();
  };

  const removeAlert = async (id: string) => {
    const res = await fetch(`/api/admin/alerts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return onNotice(d.error || "Could not remove the alert", false);
    setAlertList((prev) => prev.filter((a) => a.id !== id));
    onNotice("Launch alert removed.", true);
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg">Customers {data ? `(${data.total})` : ""}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setLoading(true);
              setPage(1);
              setQuery(q.trim());
            }}
            className="flex items-center gap-2"
          >
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, email or phone"
              className="h-9 w-64 px-3 rounded-lg bg-surface-2 border border-border"
            />
            <button type="submit" className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-cobalt text-white font-bold">
              <Search className="w-3.5 h-3.5" /> Search
            </button>
          </form>
        </div>
        {loadError && <p className="text-danger font-bold">{loadError}</p>}
        {data && !data.canSeePii && (
          <p className="text-muted">Email and phone are masked. The &ldquo;Reveal Customer PII&rdquo; permission shows them in full.</p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border text-muted uppercase">
                <th className="py-2">Customer</th>
                <th className="py-2">Contact</th>
                <th className="py-2">City</th>
                <th className="py-2">Activity</th>
                <th className="py-2">Joined / last login</th>
                <th className="py-2">Status</th>
                {canManage && <th className="py-2 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading && !data && (
                <tr>
                  <td colSpan={7} className="py-4 text-muted">Loading…</td>
                </tr>
              )}
              {data?.customers.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-4 text-muted">No customers found.</td>
                </tr>
              )}
              {data?.customers.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 font-bold">
                    {c.name}
                    {c.deletionScheduledFor && (
                      <span className="ml-2 rounded bg-danger/15 text-danger px-1.5 py-0.5 text-[10px]">
                        deletion {new Date(c.deletionScheduledFor).toLocaleDateString()}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5">
                    <div>{c.email} {c.emailVerified ? "✓" : ""}</div>
                    {c.phone && <div className="text-muted">{c.phone}</div>}
                  </td>
                  <td className="py-2.5">{c.city ?? "—"}</td>
                  <td className="py-2.5 text-muted">{c.leads} enquiries · {c.reviews} reviews · {c.alerts} alerts</td>
                  <td className="py-2.5 text-muted">
                    {new Date(c.createdAt).toLocaleDateString()} / {c.lastLoginAt ? new Date(c.lastLoginAt).toLocaleDateString() : "never"}
                  </td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded-full font-bold ${c.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-danger/15 text-danger"}`}>{c.status}</span>
                  </td>
                  {canManage && (
                    <td className="py-2.5 text-right">
                      {c.status === "SUSPENDED" ? (
                        <button type="button" onClick={() => setStatus(c, "ACTIVE")} className="inline-flex items-center gap-1 text-success font-bold hover:underline">
                          <UserCheck className="w-3.5 h-3.5" /> Reactivate
                        </button>
                      ) : (
                        <button type="button" onClick={() => setStatus(c, "SUSPENDED")} className="inline-flex items-center gap-1 text-danger font-bold hover:underline">
                          <UserX className="w-3.5 h-3.5" /> Suspend
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-end gap-2">
            <button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage((p) => p - 1); }} className="px-3 h-8 rounded-lg border border-border disabled:opacity-40">
              Previous
            </button>
            <span className="text-muted">Page {page} of {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => { setLoading(true); setPage((p) => p + 1); }} className="px-3 h-8 rounded-lg border border-border disabled:opacity-40">
              Next
            </button>
          </div>
        )}
      </div>

      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
        <h2 className="font-display font-bold text-lg flex items-center gap-2">
          <Bell className="w-4 h-4 text-coral" /> Launch Alert Subscribers ({alertList.length})
        </h2>
        {alertList.length === 0 ? (
          <p className="text-muted">Nobody has asked for a launch alert yet.</p>
        ) : (
          <div className="divide-y divide-border max-h-80 overflow-y-auto">
            {alertList.map((a) => (
              <div key={a.id} className="py-2 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold">{a.modelName}</div>
                  <div className="text-muted">
                    {a.contact} · {a.channel}
                    {a.customer ? ` · account: ${a.customer}` : " · guest"} · {new Date(a.createdAt).toLocaleDateString()}
                  </div>
                </div>
                {canManage && (
                  <button type="button" onClick={() => removeAlert(a.id)} className="inline-flex items-center gap-1 text-danger font-bold hover:underline">
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
