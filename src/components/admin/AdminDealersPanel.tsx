"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";

export type AdminDealer = {
  id: string;
  brandId: string;
  cityId: string;
  brandName: string;
  cityName: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  lat: number;
  lng: number;
  leads: number;
};

type Form = Omit<AdminDealer, "id" | "brandName" | "cityName" | "leads" | "lat" | "lng"> & { id?: string; lat: string; lng: string };

const EMPTY: Form = { brandId: "", cityId: "", name: "", address: "", phone: "", email: "", hours: "Mon–Sat 9:30 AM – 7:00 PM", lat: "", lng: "" };

/** Admin → Dealers: the showrooms that receive leads and appear on /dealers/<brand>/<city>. */
export function AdminDealersPanel({
  dealers,
  brands,
  cities,
  onNotice,
}: {
  dealers: AdminDealer[];
  brands: Array<{ id: string; name: string }>;
  cities: Array<{ id: string; name: string }>;
  onNotice: (text: string, ok: boolean) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [filter, setFilter] = useState("");
  const [saving, setSaving] = useState(false);

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return f ? dealers.filter((d) => `${d.name} ${d.brandName} ${d.cityName}`.toLowerCase().includes(f)) : dealers;
  }, [dealers, filter]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || form.lat === "" || form.lng === "") {
      onNotice("Enter the showroom's latitude and longitude (from Google Maps).", false);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/dealers", {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, lat, lng }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return onNotice(d.error || "Could not save the dealer", false);
      onNotice(form.id ? `Updated ${form.name}.` : `Added ${form.name}.`, true);
      setForm(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (d: AdminDealer) => {
    if (!window.confirm(`Delete ${d.name}? Its ${d.leads} past lead(s) are kept but unlinked.`)) return;
    const res = await fetch(`/api/admin/dealers?id=${encodeURIComponent(d.id)}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return onNotice(data.error || "Could not delete the dealer", false);
    onNotice(`Deleted ${d.name}.`, true);
    router.refresh();
  };

  const input = "h-9 px-3 rounded-lg bg-surface-2 border border-border";

  return (
    <div className="space-y-6 text-xs">
      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg">Dealers ({dealers.length})</h2>
          <div className="flex items-center gap-2">
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by name, brand or city" className={`${input} w-60`} />
            <button type="button" onClick={() => setForm({ ...EMPTY })} className="inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-cobalt text-white font-bold">
              <Plus className="w-3.5 h-3.5" /> Add dealer
            </button>
          </div>
        </div>
        <p className="text-muted">New leads for a brand in a city are sent to its dealer automatically (lead status SENT).</p>
        <div className="overflow-x-auto max-h-[28rem] overflow-y-auto">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-border text-muted uppercase">
                <th className="py-2">Dealer</th>
                <th className="py-2">Brand</th>
                <th className="py-2">City</th>
                <th className="py-2">Contact</th>
                <th className="py-2">Leads</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {shown.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5">
                    <div className="font-bold">{d.name}</div>
                    <div className="text-muted">{d.address}</div>
                  </td>
                  <td className="py-2.5">{d.brandName}</td>
                  <td className="py-2.5">{d.cityName}</td>
                  <td className="py-2.5">
                    <div>{d.phone}</div>
                    <div className="text-muted">{d.email}</div>
                  </td>
                  <td className="py-2.5">{d.leads}</td>
                  <td className="py-2.5 text-right space-x-3">
                    <button
                      type="button"
                      onClick={() => setForm({ id: d.id, brandId: d.brandId, cityId: d.cityId, name: d.name, address: d.address, phone: d.phone, email: d.email, hours: d.hours, lat: String(d.lat), lng: String(d.lng) })}
                      className="inline-flex items-center gap-1 text-cobalt font-bold hover:underline"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button type="button" onClick={() => remove(d)} className="inline-flex items-center gap-1 text-danger font-bold hover:underline">
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-4 text-muted">No dealers yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {form && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={save} className="w-full max-w-lg rounded-[14px] bg-surface border border-border p-6 space-y-3 text-xs relative">
            <button type="button" onClick={() => setForm(null)} className="absolute top-4 right-4" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-display font-bold text-lg">{form.id ? "Edit dealer" : "Add dealer"}</h3>
            <div className="grid grid-cols-2 gap-2">
              <select required value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })} className={input}>
                <option value="">Brand…</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <select required value={form.cityId} onChange={(e) => setForm({ ...form, cityId: e.target.value })} className={input}>
                <option value="">City…</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dealer name" className={`${input} col-span-2`} />
              <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Full address" className={`${input} col-span-2`} />
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" className={input} />
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email (receives leads)" className={input} />
              <input required value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} placeholder="Opening hours" className={`${input} col-span-2`} />
              <input required inputMode="decimal" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="Latitude e.g. 12.9716" className={input} />
              <input required inputMode="decimal" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} placeholder="Longitude e.g. 77.5946" className={input} />
            </div>
            <button type="submit" disabled={saving} className="w-full h-10 rounded-lg bg-cobalt text-white font-bold disabled:opacity-60">
              {saving ? "Saving…" : form.id ? "Save changes" : "Add dealer"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
