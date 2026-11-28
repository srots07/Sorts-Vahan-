"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  Car,
  Bike,
  Building2,
  Newspaper,
  Megaphone,
  Users,
  CheckCircle,
  XCircle,
  Upload,
  BarChart3,
  History,
  Plus,
  Pencil,
  Trash2,
  X,
  RotateCcw,
  FileSpreadsheet,
  ShieldCheck,
  Send,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { VehicleWizardModal } from "./VehicleWizardModal";
import { AdminAccountPanel } from "./AdminAccountPanel";

interface ModelRow {
  id: string;
  name: string;
  brandName: string;
  type: string;
  bodyType: string;
  segment: string;
  status: string;
  summary: string;
  exShowroomPrice: number;
  variantCount?: number;
  imageCount?: number;
  isSample: boolean;
}

interface ArticleRow {
  id: string;
  kind: string;
  title: string;
  summary: string;
  bodyMDX: string;
  status: string;
}

interface AdRow {
  id: string;
  advertiser: string;
  title: string;
  text: string;
  placement: string;
  status: string;
  impressions: number;
  clicks: number;
}

interface AdminProps {
  user: { name: string; role: string };
  canManageUsers?: boolean;
  kpis: {
    brandsCount: number;
    modelsCount: number;
    variantsCount: number;
    publishedCount: number;
    draftCount: number;
    upcomingCount: number;
    missingSpecsCount: number;
    missingImagesCount: number;
    deletedSampleCount: number;
    articlesCount: number;
    liveAdsCount: number;
    leadsCount: number;
    impressions: number;
    clicks: number;
  };
  models: ModelRow[];
  articles: ArticleRow[];
  brands: Array<{ id: string; name: string; type: string }>;
  variants: Array<{ id: string; label: string; exShowroomPrice: number }>;
  cities: Array<{ id: string; name: string; slug: string }>;
  ads: AdRow[];
  leads: Array<{
    id: string;
    kind: string;
    name: string;
    phone: string;
    modelName: string;
    cityName: string;
    status: string;
    createdAt: string;
  }>;
  pendingReviews: Array<{
    id: string;
    title: string;
    body: string;
    modelName: string;
    userName: string;
  }>;
  specReports: Array<{
    id: string;
    field: string;
    message: string;
    modelName: string;
    status: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    entity: string;
    entityId: string;
    userName: string;
    ts: string;
  }>;
}

export function AdminDashboardClient(props: AdminProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"overview" | "cars" | "bikes" | "brands" | "content" | "ads" | "moderation" | "audit" | "account">("overview");
  const [msg, setMsg] = useState("");
  const [wizardInitialType, setWizardInitialType] = useState<"CAR" | "BIKE">("CAR");

  const carModels = props.models.filter((m) => m.type === "CAR");
  const bikeModels = props.models.filter((m) => m.type === "BIKE");
  const carBrands = props.brands.filter((b) => b.type === "CAR" || b.type === "BOTH");
  const bikeBrands = props.brands.filter((b) => b.type === "BIKE" || b.type === "BOTH");

  // Brand Add State
  const [newCarBrand, setNewCarBrand] = useState({ name: "", country: "India", about: "" });
  const [newBikeBrand, setNewBikeBrand] = useState({ name: "", country: "India", about: "" });

  // Vehicle Wizard State
  const [editingModel, setEditingModel] = useState<ModelRow | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardEditId, setWizardEditId] = useState<string | null>(null);
  const [modelSearch, setModelSearch] = useState("");
  const [modelStatusFilter, setModelStatusFilter] = useState("ALL");
  const [modelBrandFilter, setModelBrandFilter] = useState("ALL");
  // Bulk "Publish selected": ids ticked in the Cars / Bikes table (cleared when the tab changes).
  const [selectedModels, setSelectedModels] = useState<Set<string>>(() => new Set());
  const [publishing, setPublishing] = useState(false);

  // Multi-sheet Catalog Import State
  const [catalogFile, setCatalogFile] = useState<File | null>(null);
  const [catalogPreview, setCatalogPreview] = useState<{
    vehiclesCount: number;
    variantsCount: number;
    specsCount: number;
    coloursCount: number;
    imagesCount: number;
    errors: Array<{ sheet: string; row: number; message: string }>;
  } | null>(null);

  // Bulk Import State
  const [diffRows, setDiffRows] = useState<Array<{ variantId: string; label: string; oldPrice: number; newPrice: number }>>([]);

  // Content State
  const [cKind, setCKind] = useState<"NEWS" | "EXPERT_REVIEW" | "VIDEO">("NEWS");
  const [cTitle, setCTitle] = useState("");
  const [cSummary, setCSummary] = useState("");
  const [cBody, setCBody] = useState("");
  const [cStatus, setCStatus] = useState<"PUBLISHED" | "SCHEDULED" | "DRAFT">("PUBLISHED");
  const [editingArticle, setEditingArticle] = useState<ArticleRow | null>(null);

  // Ad State
  const [aAdvertiser, setAAdvertiser] = useState("");
  const [aTitle, setATitle] = useState("");
  const [aText, setAText] = useState("");
  const [aPlacement, setAPlacement] = useState("LISTING_INLINE");
  const [aTargetType, setATargetType] = useState<"ALL" | "CAR" | "BIKE">("BIKE");
  const [aTargetCity, setATargetCity] = useState("bangalore");
  const [editingAd, setEditingAd] = useState<AdRow | null>(null);

  const ctr = props.kpis.impressions > 0 ? ((props.kpis.clicks / props.kpis.impressions) * 100).toFixed(2) : "0.00";

  const safeFetch = async (url: string, init?: RequestInit) => {
    try {
      const res = await fetch(url, init);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(data.error || `Request failed (${res.status})`);
        return null;
      }
      return data;
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Network error — please try again.");
      return null;
    }
  };

  const saveModelEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModel) return;
    const data = await safeFetch("/api/admin/vehicles", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingModel),
    });
    if (data) {
      setMsg(`Updated ${editingModel.name}!`);
      setEditingModel(null);
      router.refresh();
    }
  };

  const deleteModel = async (id: string, name: string) => {
    const data = await safeFetch(`/api/admin/vehicles?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (data) {
      setMsg(`Deleted ${name}`);
      router.refresh();
    }
  };

  const publishSelected = async (rows: ModelRow[]) => {
    const drafts = rows.filter((m) => selectedModels.has(m.id) && m.status === "DRAFT");
    if (!drafts.length) {
      setMsg("Select at least one DRAFT model to publish.");
      return;
    }
    const unpriced = drafts.filter((m) => !m.variantCount).length;
    const ok = window.confirm(
      `Publish ${drafts.length} model${drafts.length > 1 ? "s" : ""} to the live site?` +
        (unpriced ? `\n\n${unpriced} ha${unpriced > 1 ? "ve" : "s"} no variants yet and will show "Price coming soon".` : ""),
    );
    if (!ok) return;
    setPublishing(true);
    const data = await safeFetch("/api/admin/vehicles/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: drafts.map((m) => m.id) }),
    });
    setPublishing(false);
    if (data) {
      setMsg(
        `Published ${data.published} model${data.published === 1 ? "" : "s"} (${data.launched} launched, ${data.upcoming} upcoming)` +
          (data.skipped?.length ? `; skipped ${data.skipped.length} that were no longer drafts.` : "."),
      );
      setSelectedModels(new Set());
      router.refresh();
    }
  };

  const deleteAllSamples = async () => {
    const data = await safeFetch(`/api/admin/vehicles?sampleOnly=true`, { method: "DELETE" });
    if (data) {
      setMsg(`Deleted ${data.count} sample vehicles.`);
      router.refresh();
    }
  };

  const restoreSamples = async () => {
    const data = await safeFetch("/api/admin/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restoreSamples: true }),
    });
    if (data) {
      setMsg(`Restored ${data.restoredCount} sample vehicles!`);
      router.refresh();
    }
  };

  const handleCatalogFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCatalogFile(file);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("commit", "false");
    const res = await fetch("/api/admin/catalog/import", { method: "POST", body: fd });
    const data = await res.json();
    if (data.preview) setCatalogPreview(data.preview);
  };

  const commitCatalogImport = async () => {
    if (!catalogFile) return;
    const fd = new FormData();
    fd.append("file", catalogFile);
    fd.append("commit", "true");
    const res = await fetch("/api/admin/catalog/import", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Imported ${data.report.createdCount} new & ${data.report.updatedCount} updated models (saved as DRAFT).`);
      setCatalogPreview(null);
      setCatalogFile(null);
      router.refresh();
    } else {
      setMsg(data.error || "Import failed");
    }
  };

  const handleBulkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<{ variantId?: string; exShowroomPrice?: number }>(sheet);

    const diffs: typeof diffRows = [];
    for (const r of rows) {
      const match = props.variants.find((v) => v.id === r.variantId);
      if (match && typeof r.exShowroomPrice === "number" && r.exShowroomPrice !== match.exShowroomPrice) {
        diffs.push({
          variantId: match.id,
          label: match.label,
          oldPrice: match.exShowroomPrice,
          newPrice: r.exShowroomPrice,
        });
      }
    }
    setDiffRows(diffs);
  };

  const downloadSampleXlsx = () => {
    const sample = props.variants.slice(0, 5).map((v) => ({
      variantId: v.id,
      label: v.label,
      exShowroomPrice: v.exShowroomPrice + 10000,
    }));
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Prices");
    XLSX.writeFile(wb, "sortsvahan-price-import-sample.xlsx");
  };

  const applyBulkPrices = async () => {
    const res = await fetch("/api/admin/vehicles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updates: diffRows.map((d) => ({ variantId: d.variantId, newPrice: d.newPrice })),
      }),
    });
    if (res.ok) {
      setMsg(`Applied ${diffRows.length} variant price updates!`);
      setDiffRows([]);
      router.refresh();
    }
  };

  const createArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: cKind,
        title: cTitle,
        summary: cSummary,
        bodyMDX: cBody,
        coverUrl: "https://images.unsplash.com/photo-1549317661-bd82d83b72df?auto=format&fit=crop&w=1200&q=80",
        status: cStatus,
      }),
    });
    if (res.ok) {
      setMsg(`Article "${cTitle}" saved (${cStatus})!`);
      setCTitle("");
      setCSummary("");
      setCBody("");
      router.refresh();
    }
  };

  const saveArticleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArticle) return;
    const data = await safeFetch("/api/admin/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingArticle),
    });
    if (data) {
      setMsg("Article updated!");
      setEditingArticle(null);
      router.refresh();
    }
  };

  const deleteArticle = async (id: string) => {
    const data = await safeFetch(`/api/admin/content?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (data) {
      setMsg("Article deleted.");
      router.refresh();
    }
  };

  const createAd = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await safeFetch("/api/admin/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        advertiser: aAdvertiser,
        title: aTitle,
        text: aText,
        cta: "Explore Offer",
        link: "https://sortsvahan.in/offers",
        imageDesktop: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1000&q=80",
        placement: aPlacement,
        targetType: aTargetType,
        targetCity: aTargetCity,
      }),
    });
    if (data) {
      setMsg(`Ad campaign "${aTitle}" created!`);
      setAAdvertiser("");
      setATitle("");
      setAText("");
      router.refresh();
    }
  };

  const saveAdEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAd) return;
    const data = await safeFetch("/api/admin/ads", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingAd),
    });
    if (data) {
      setMsg("Ad updated!");
      setEditingAd(null);
      router.refresh();
    }
  };

  const deleteAd = async (id: string) => {
    const data = await safeFetch(`/api/admin/ads?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (data) {
      setMsg("Ad deleted.");
      router.refresh();
    }
  };

  const toggleAdStatus = async (adId: string, current: string) => {
    const next = current === "ACTIVE" ? "PAUSED" : "ACTIVE";
    const data = await safeFetch("/api/admin/ads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adId, status: next }),
    });
    if (data) router.refresh();
  };

  const moderate = async (kind: "review" | "lead" | "specReport", id: string, status: string) => {
    const data = await safeFetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, status }),
    });
    if (data) router.refresh();
  };

  const deleteModerationItem = async (kind: "review" | "lead" | "specReport", id: string) => {
    const data = await safeFetch(`/api/admin/moderation?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (data) {
      setMsg(`Deleted ${kind}.`);
      router.refresh();
    }
  };

  const createBrand = async (brandType: "CAR" | "BIKE") => {
    const form = brandType === "CAR" ? newCarBrand : newBikeBrand;
    const data = await safeFetch("/api/admin/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, type: brandType }),
    });
    if (data) {
      setMsg(`Added ${brandType === "CAR" ? "Car" : "Bike"} brand "${form.name}"!`);
      if (brandType === "CAR") setNewCarBrand({ name: "", country: "India", about: "" });
      else setNewBikeBrand({ name: "", country: "India", about: "" });
      router.refresh();
    }
  };

  const deleteBrand = async (id: string, name: string) => {
    const data = await safeFetch(`/api/admin/brands?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (data) {
      setMsg(`Deleted brand ${name}`);
      router.refresh();
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <span className="text-xs font-bold uppercase text-coral">Sorts Vahan CMS · {props.user.role}</span>
          <h1 className="font-display font-extrabold text-3xl mt-0.5">Admin Control Center</h1>
        </div>
        {msg && (
          <div className="rounded-xl bg-success/15 border border-success/30 text-success px-4 py-2 text-xs font-bold">
            {msg}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        {[
          { id: "overview", label: "Analytics", icon: BarChart3 },
          { id: "cars", label: `Cars (${carModels.length})`, icon: Car },
          { id: "bikes", label: `Bikes & Scooters (${bikeModels.length})`, icon: Bike },
          { id: "brands", label: `Brands (${props.brands.length})`, icon: Building2 },
          { id: "content", label: `News & Reviews (${props.articles.length})`, icon: Newspaper },
          { id: "ads", label: `Ads (${props.ads.length})`, icon: Megaphone },
          { id: "moderation", label: `Leads & Moderation (${props.leads.length})`, icon: Users },
          { id: "audit", label: "Audit Log", icon: History },
          { id: "account", label: "Account & RBAC", icon: ShieldCheck },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id as typeof tab);
              setSelectedModels(new Set());
              setModelBrandFilter("ALL");
            }}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-4 py-2.5 transition ${
              tab === t.id ? "bg-cobalt text-white" : "bg-surface border border-border hover:bg-surface-2"
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
        <Link href="/admin/pricing" className="inline-flex items-center gap-1.5 rounded-[10px] px-4 py-2.5 bg-surface border border-border hover:bg-surface-2">
          Pricing rules →
        </Link>
        <Link href="/admin/settings" className="inline-flex items-center gap-1.5 rounded-[10px] px-4 py-2.5 bg-surface border border-border hover:bg-surface-2">
          Hero &amp; site settings →
        </Link>
      </div>

      {/* Overview Tab */}
      {tab === "overview" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: "Total Brands", val: props.kpis.brandsCount },
            { label: "Total Models", val: props.kpis.modelsCount },
            { label: "Total Variants", val: props.kpis.variantsCount },
            { label: "Published", val: props.kpis.publishedCount },
            { label: "Drafts", val: props.kpis.draftCount },
            { label: "Upcoming", val: props.kpis.upcomingCount },
            { label: "Missing Specs", val: props.kpis.missingSpecsCount },
            { label: "Missing Images", val: props.kpis.missingImagesCount },
            { label: "Total Leads", val: props.kpis.leadsCount },
            { label: "Ad CTR", val: `${ctr}%` },
          ].map((k) => (
            <div key={k.label} className="rounded-[14px] border border-border bg-surface p-4">
              <div className="text-xs text-muted">{k.label}</div>
              <div className="font-display font-extrabold text-2xl mt-1 text-cobalt">{k.val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Separate Cars Tab & Bikes Tab */}
      {(tab === "cars" || tab === "bikes") && (() => {
        const isCar = tab === "cars";
        const activeList = isCar ? carModels : bikeModels;
        const brandNames = Array.from(new Set(activeList.map((m) => m.brandName))).sort((a, b) => a.localeCompare(b));
        const visibleModels = activeList.filter((m) => {
          if (modelStatusFilter !== "ALL" && m.status !== modelStatusFilter) return false;
          if (modelBrandFilter !== "ALL" && m.brandName !== modelBrandFilter) return false;
          if (modelSearch.trim() && !`${m.brandName} ${m.name}`.toLowerCase().includes(modelSearch.toLowerCase())) return false;
          return true;
        });
        const selectedVisible = visibleModels.filter((m) => selectedModels.has(m.id));
        const selectedDrafts = selectedVisible.filter((m) => m.status === "DRAFT").length;
        const allVisibleSelected = visibleModels.length > 0 && selectedVisible.length === visibleModels.length;
        const toggleModel = (id: string) =>
          setSelectedModels((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
          });
        return (
          <div className="space-y-6">
            <div className="rounded-[14px] border border-border bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-lg">
                  {isCar ? "Cars Catalogue (Hatchbacks, SUVs, Sedans, EVs)" : "Bikes & Scooters Catalogue (Motorcycles, Scooters, EVs)"}
                </h2>
                <p className="text-xs text-muted">
                  {isCar
                    ? "Manage car models with car-only brands, seating, boot space, NCAP safety, and variants."
                    : "Manage two-wheelers with bike-only brands, cc displacement, seat height, ABS, and variants."}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {props.kpis.deletedSampleCount > 0 && (
                  <button
                    type="button"
                    onClick={restoreSamples}
                    className="inline-flex items-center gap-1.5 rounded-[10px] border border-cobalt text-cobalt px-4 py-2.5 text-xs font-bold hover:bg-cobalt/10"
                  >
                    <RotateCcw className="w-4 h-4" /> Restore Sample Data ({props.kpis.deletedSampleCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setWizardInitialType(isCar ? "CAR" : "BIKE");
                    setWizardEditId(null);
                    setWizardOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-[10px] text-white px-5 py-2.5 text-xs font-bold ${
                    isCar ? "bg-cobalt hover:bg-cobalt-hover" : "bg-coral hover:bg-coral-hover"
                  }`}
                >
                  <Plus className="w-4 h-4" /> Add New {isCar ? "Car" : "Bike / Scooter"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-lg flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-cobalt" /> Multi-Sheet Catalog Excel Import
                  </h2>
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download from an API route, not page navigation */}
                  <a href="/api/admin/catalog/import" className="text-cobalt font-bold hover:underline">
                    Download 8-Sheet Template
                  </a>
                </div>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleCatalogFile} className="block w-full text-xs" />
                {catalogPreview && (
                  <div className="p-3 rounded-xl bg-surface-2 space-y-2">
                    <div className="font-bold">
                      Preview: {catalogPreview.vehiclesCount} vehicles · {catalogPreview.variantsCount} variants · {catalogPreview.specsCount} specs
                    </div>
                    {catalogPreview.errors.length > 0 ? (
                      <div className="text-danger space-y-1 max-h-28 overflow-y-auto">
                        {catalogPreview.errors.map((er, i) => (
                          <div key={i}>[{er.sheet} row {er.row}] {er.message}</div>
                        ))}
                      </div>
                    ) : (
                      <button type="button" onClick={commitCatalogImport} className="rounded-lg bg-success text-white px-4 py-2 font-bold">
                        Commit Import (Draft)
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-lg flex items-center gap-2">
                    <Upload className="w-4 h-4 text-coral" /> Quick Bulk XLSX Price Update
                  </h2>
                  <button type="button" onClick={downloadSampleXlsx} className="text-cobalt font-bold hover:underline">
                    Download Sample XLSX
                  </button>
                </div>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkFile} className="block w-full text-xs" />
                {diffRows.length > 0 && (
                  <div className="space-y-3">
                    <div className="font-bold text-coral">Diff Preview ({diffRows.length} changes)</div>
                    <div className="max-h-40 overflow-y-auto divide-y divide-border">
                      {diffRows.map((d) => (
                        <div key={d.variantId} className="py-1.5 flex justify-between">
                          <span>{d.label}</span>
                          <span>{formatINR(d.oldPrice)} → <strong className="text-success">{formatINR(d.newPrice)}</strong></span>
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={applyBulkPrices} className="rounded-[10px] bg-success text-white px-4 py-2 font-bold">
                      Commit Price Updates
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg">
                  {isCar ? `All Cars (${carModels.length})` : `All Bikes & Scooters (${bikeModels.length})`}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    placeholder={`Search ${isCar ? "car" : "bike"} or brand...`}
                    className="h-9 px-3 rounded-lg bg-surface-2 border border-border"
                  />
                  <select
                    value={modelStatusFilter}
                    onChange={(e) => setModelStatusFilter(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="LAUNCHED">LAUNCHED</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="UPCOMING">UPCOMING</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                  <select
                    value={modelBrandFilter}
                    onChange={(e) => setModelBrandFilter(e.target.value)}
                    aria-label="Filter by brand"
                    className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border"
                  >
                    <option value="ALL">All Brands</option>
                    {brandNames.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => publishSelected(selectedVisible)}
                    disabled={publishing || selectedDrafts === 0}
                    className="inline-flex items-center gap-1 rounded-lg bg-success text-white px-3 py-2 font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
                    title={selectedDrafts === 0 ? "Tick one or more DRAFT models" : undefined}
                  >
                    <Send className="w-3.5 h-3.5" /> {publishing ? "Publishing…" : `Publish selected (${selectedDrafts})`}
                  </button>
                  <button
                    type="button"
                    onClick={deleteAllSamples}
                    className="inline-flex items-center gap-1 rounded-lg bg-danger/10 text-danger px-3 py-2 font-bold hover:bg-danger hover:text-white transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Samples
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-surface border-b border-border text-muted uppercase">
                    <tr>
                      <th className="py-2 pr-2 w-8">
                        <input
                          type="checkbox"
                          aria-label={`Select all ${visibleModels.length} shown`}
                          checked={allVisibleSelected}
                          ref={(el) => {
                            if (el) el.indeterminate = selectedVisible.length > 0 && !allVisibleSelected;
                          }}
                          onChange={() =>
                            setSelectedModels((prev) => {
                              const next = new Set(prev);
                              for (const m of visibleModels) {
                                if (allVisibleSelected) next.delete(m.id);
                                else next.add(m.id);
                              }
                              return next;
                            })
                          }
                        />
                      </th>
                      <th className="py-2">{isCar ? "Car Model" : "Bike / Scooter Model"}</th>
                      <th className="py-2">Body Style</th>
                      <th className="py-2">Variants</th>
                      <th className="py-2">Status</th>
                      <th className="py-2">Base Price</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {visibleModels.map((m) => (
                        <tr key={m.id} className={`hover:bg-surface-2/50 ${selectedModels.has(m.id) ? "bg-cobalt/5" : ""}`}>
                          <td className="py-2.5 pr-2">
                            <input type="checkbox" aria-label={`Select ${m.brandName} ${m.name}`} checked={selectedModels.has(m.id)} onChange={() => toggleModel(m.id)} />
                          </td>
                          <td className="py-2.5 font-bold">
                            {m.brandName} {m.name} {m.isSample && <span className="text-[10px] text-muted">(SAMPLE)</span>}
                          </td>
                          <td className="py-2.5">{m.bodyType}</td>
                          <td className="py-2.5">{m.variantCount ?? 1}</td>
                          <td className="py-2.5">{m.status}</td>
                          <td className="py-2.5 font-semibold">{m.exShowroomPrice > 0 ? formatINR(m.exShowroomPrice) : <span className="text-muted">—</span>}</td>
                          <td className="py-2.5 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                setWizardInitialType(isCar ? "CAR" : "BIKE");
                                setWizardEditId(m.id);
                                setWizardOpen(true);
                              }}
                              className="inline-flex items-center gap-1 text-cobalt font-bold hover:underline"
                            >
                              <Pencil className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteModel(m.id, m.name)}
                              className="inline-flex items-center gap-1 text-danger font-bold hover:underline"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Separate Car Brands & Bike Brands Tab */}
      {tab === "brands" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          {/* Car Brands */}
          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg flex items-center gap-2 text-cobalt">
              <Car className="w-5 h-5" /> Car Brands ({carBrands.length})
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input value={newCarBrand.name} onChange={(e) => setNewCarBrand({ ...newCarBrand, name: e.target.value })} placeholder="Car Brand Name" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={newCarBrand.country} onChange={(e) => setNewCarBrand({ ...newCarBrand, country: e.target.value })} placeholder="Country" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={newCarBrand.about} onChange={(e) => setNewCarBrand({ ...newCarBrand, about: e.target.value })} placeholder="Short description" className="col-span-2 h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <button type="button" onClick={() => createBrand("CAR")} className="col-span-2 h-9 rounded-lg bg-cobalt text-white font-bold">
                + Add Car Brand
              </button>
            </div>
            <div className="divide-y divide-border max-h-72 overflow-y-auto">
              {carBrands.map((b) => (
                <div key={b.id} className="py-2 flex items-center justify-between">
                  <span className="font-bold">{b.name}</span>
                  <button type="button" onClick={() => deleteBrand(b.id, b.name)} className="text-danger font-bold hover:underline">
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Bike Brands */}
          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg flex items-center gap-2 text-coral">
              <Bike className="w-5 h-5" /> Bike &amp; Scooter Brands ({bikeBrands.length})
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input value={newBikeBrand.name} onChange={(e) => setNewBikeBrand({ ...newBikeBrand, name: e.target.value })} placeholder="Bike Brand Name" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={newBikeBrand.country} onChange={(e) => setNewBikeBrand({ ...newBikeBrand, country: e.target.value })} placeholder="Country" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={newBikeBrand.about} onChange={(e) => setNewBikeBrand({ ...newBikeBrand, about: e.target.value })} placeholder="Short description" className="col-span-2 h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <button type="button" onClick={() => createBrand("BIKE")} className="col-span-2 h-9 rounded-lg bg-coral text-white font-bold">
                + Add Bike / Scooter Brand
              </button>
            </div>
            <div className="divide-y divide-border max-h-72 overflow-y-auto">
              {bikeBrands.map((b) => (
                <div key={b.id} className="py-2 flex items-center justify-between">
                  <span className="font-bold">{b.name}</span>
                  <button type="button" onClick={() => deleteBrand(b.id, b.name)} className="text-danger font-bold hover:underline">
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Content Tab */}
      {tab === "content" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <form onSubmit={createArticle} className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">Publish News / Expert Review / Video</h2>
            <div className="grid grid-cols-2 gap-3">
              <select value={cKind} onChange={(e) => setCKind(e.target.value as typeof cKind)} className="h-10 px-3 rounded-lg bg-surface-2 border border-border">
                <option value="NEWS">News</option>
                <option value="EXPERT_REVIEW">Expert Review</option>
                <option value="VIDEO">Video</option>
              </select>
              <select value={cStatus} onChange={(e) => setCStatus(e.target.value as typeof cStatus)} className="h-10 px-3 rounded-lg bg-surface-2 border border-border">
                <option value="PUBLISHED">Publish Now</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
            <input required value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Article Title" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            <input required value={cSummary} onChange={(e) => setCSummary(e.target.value)} placeholder="Short Summary" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            <textarea required value={cBody} onChange={(e) => setCBody(e.target.value)} rows={4} placeholder="Full article body..." className="w-full p-3 rounded-lg bg-surface-2 border border-border" />
            <button type="submit" className="rounded-[10px] bg-cobalt text-white px-5 py-2.5 font-bold">
              Save Story
            </button>
          </form>

          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
            <h2 className="font-display font-bold text-lg">Manage Stories ({props.articles.length})</h2>
            <div className="divide-y divide-border max-h-96 overflow-y-auto">
              {props.articles.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold truncate">{a.title}</div>
                    <div className="text-muted">{a.kind} · {a.status}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" onClick={() => setEditingArticle(a)} className="text-cobalt font-bold hover:underline">
                      Edit
                    </button>
                    <button type="button" onClick={() => deleteArticle(a.id)} className="text-danger font-bold hover:underline">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Ads Tab */}
      {tab === "ads" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={createAd} className="rounded-[14px] border border-border bg-surface p-6 space-y-4 text-xs">
            <h2 className="font-display font-bold text-lg">Create Targeted Ad Campaign</h2>
            <input required value={aAdvertiser} onChange={(e) => setAAdvertiser(e.target.value)} placeholder="Advertiser Name" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            <input required value={aTitle} onChange={(e) => setATitle(e.target.value)} placeholder="Ad Headline" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            <input required value={aText} onChange={(e) => setAText(e.target.value)} placeholder="Ad Copy" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            <div className="grid grid-cols-3 gap-3">
              <select value={aPlacement} onChange={(e) => setAPlacement(e.target.value)} className="h-10 px-2 rounded-lg bg-surface-2 border border-border">
                <option value="LISTING_INLINE">LISTING_INLINE</option>
                <option value="HOME_HERO">HOME_HERO</option>
                <option value="HOME_RAIL">HOME_RAIL</option>
                <option value="MODEL_SIDEBAR">MODEL_SIDEBAR</option>
              </select>
              <select value={aTargetType} onChange={(e) => setATargetType(e.target.value as typeof aTargetType)} className="h-10 px-2 rounded-lg bg-surface-2 border border-border">
                <option value="ALL">Cars + Bikes</option>
                <option value="CAR">Cars Only</option>
                <option value="BIKE">Bikes Only</option>
              </select>
              <select value={aTargetCity} onChange={(e) => setATargetCity(e.target.value)} className="h-10 px-2 rounded-lg bg-surface-2 border border-border">
                <option value="all">All Cities</option>
                {props.cities.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="rounded-[10px] bg-coral text-white px-5 py-2.5 font-bold">
              Launch Ad
            </button>
          </form>

          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3 text-xs">
            <h2 className="font-display font-bold text-lg">Manage Campaigns &amp; CTR</h2>
            <div className="divide-y divide-border">
              {props.ads.map((a) => {
                const adCtr = a.impressions > 0 ? ((a.clicks / a.impressions) * 100).toFixed(1) : "0.0";
                return (
                  <div key={a.id} className="py-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold">{a.title}</div>
                      <div className="text-muted">
                        {a.placement} · {a.impressions} imp · {a.clicks} clicks ({adCtr}%)
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleAdStatus(a.id, a.status)}
                        className={`px-2.5 py-1 rounded-full font-bold ${
                          a.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-surface-2 text-muted"
                        }`}
                      >
                        {a.status}
                      </button>
                      <button type="button" onClick={() => setEditingAd(a)} className="text-cobalt font-bold hover:underline">
                        Edit
                      </button>
                      <button type="button" onClick={() => deleteAd(a.id)} className="text-danger font-bold hover:underline">
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Moderation & Leads Tab */}
      {tab === "moderation" && (
        <div className="space-y-6 text-xs">
          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
            <h2 className="font-display font-bold text-lg">Leads Pipeline ({props.leads.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border text-muted uppercase">
                    <th className="py-2">Customer</th>
                    <th className="py-2">Vehicle</th>
                    <th className="py-2">City</th>
                    <th className="py-2">Kind</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {props.leads.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 font-bold">{l.name} ({l.phone})</td>
                      <td className="py-2.5">{l.modelName}</td>
                      <td className="py-2.5">{l.cityName}</td>
                      <td className="py-2.5">{l.kind}</td>
                      <td className="py-2.5">
                        <select
                          value={l.status}
                          onChange={(e) => moderate("lead", l.id, e.target.value)}
                          className="h-8 px-2 rounded bg-surface-2 border border-border"
                        >
                          <option value="NEW">NEW</option>
                          <option value="SENT">SENT</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </td>
                      <td className="py-2.5 text-right">
                        <button type="button" onClick={() => deleteModerationItem("lead", l.id)} className="text-danger font-bold hover:underline">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-lg">Pending Reviews ({props.pendingReviews.length})</h2>
              {props.pendingReviews.map((r) => (
                <div key={r.id} className="rounded-xl bg-surface-2 p-3 space-y-2">
                  <div className="font-bold">{r.modelName} — {r.title}</div>
                  <p className="text-muted">{r.body}</p>
                  <div className="flex gap-3">
                    <button onClick={() => moderate("review", r.id, "APPROVED")} className="inline-flex items-center gap-1 text-success font-bold">
                      <CheckCircle className="w-4 h-4" /> Approve
                    </button>
                    <button onClick={() => moderate("review", r.id, "REJECTED")} className="inline-flex items-center gap-1 text-warning font-bold">
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                    <button onClick={() => deleteModerationItem("review", r.id)} className="inline-flex items-center gap-1 text-danger font-bold">
                      <Trash2 className="w-4 h-4" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-lg">Spec Error Reports ({props.specReports.length})</h2>
              {props.specReports.map((s) => (
                <div key={s.id} className="rounded-xl bg-surface-2 p-3 space-y-1">
                  <div className="font-bold">{s.modelName} · {s.field}</div>
                  <p className="text-muted">{s.message}</p>
                  <div className="flex gap-3">
                    <button onClick={() => moderate("specReport", s.id, "RESOLVED")} className="text-cobalt font-bold">
                      Mark Resolved ({s.status})
                    </button>
                    <button onClick={() => deleteModerationItem("specReport", s.id)} className="text-danger font-bold">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Audit Log Tab */}
      {tab === "audit" && (
        <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3 text-xs">
          <h2 className="font-display font-bold text-lg">Audit Log</h2>
          <div className="divide-y divide-border">
            {props.auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex justify-between">
                <span>
                  <strong>{log.userName}</strong> performed <code>{log.action}</code> on {log.entity} ({log.entityId})
                </span>
                <span className="text-muted">{new Date(log.ts).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Account, Security & RBAC Tab */}
      {tab === "account" && <AdminAccountPanel canManageUsers={Boolean(props.canManageUsers)} />}

      {/* Edit Model Modal */}
      {editingModel && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={saveModelEdit} className="w-full max-w-md rounded-[14px] bg-surface border border-border p-6 space-y-3 text-xs relative">
            <button type="button" onClick={() => setEditingModel(null)} className="absolute top-4 right-4"><X className="w-4 h-4" /></button>
            <h3 className="font-display font-bold text-lg">Edit {editingModel.brandName} {editingModel.name}</h3>
            <input value={editingModel.name} onChange={(e) => setEditingModel({ ...editingModel, name: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" placeholder="Name" />
            <div className="grid grid-cols-2 gap-2">
              <input value={editingModel.bodyType} onChange={(e) => setEditingModel({ ...editingModel, bodyType: e.target.value })} className="h-10 px-3 rounded-lg bg-surface-2 border border-border" placeholder="Body Type" />
              <select value={editingModel.status} onChange={(e) => setEditingModel({ ...editingModel, status: e.target.value })} className="h-10 px-3 rounded-lg bg-surface-2 border border-border">
                <option value="LAUNCHED">LAUNCHED</option>
                <option value="UPCOMING">UPCOMING</option>
                <option value="RUMOURED">RUMOURED</option>
                <option value="DISCONTINUED">DISCONTINUED</option>
              </select>
            </div>
            <input type="number" value={editingModel.exShowroomPrice} onChange={(e) => setEditingModel({ ...editingModel, exShowroomPrice: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" placeholder="Base Ex-Showroom ₹" />
            <textarea value={editingModel.summary} onChange={(e) => setEditingModel({ ...editingModel, summary: e.target.value })} rows={3} className="w-full p-3 rounded-lg bg-surface-2 border border-border" />
            <button type="submit" className="w-full h-10 rounded-lg bg-cobalt text-white font-bold">Save Changes</button>
          </form>
        </div>
      )}

      {/* Edit Article Modal */}
      {editingArticle && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={saveArticleEdit} className="w-full max-w-md rounded-[14px] bg-surface border border-border p-6 space-y-3 text-xs relative">
            <button type="button" onClick={() => setEditingArticle(null)} className="absolute top-4 right-4"><X className="w-4 h-4" /></button>
            <h3 className="font-display font-bold text-lg">Edit Story</h3>
            <input value={editingArticle.title} onChange={(e) => setEditingArticle({ ...editingArticle, title: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            <select value={editingArticle.status} onChange={(e) => setEditingArticle({ ...editingArticle, status: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border">
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="DRAFT">DRAFT</option>
            </select>
            <textarea value={editingArticle.summary} onChange={(e) => setEditingArticle({ ...editingArticle, summary: e.target.value })} rows={2} className="w-full p-3 rounded-lg bg-surface-2 border border-border" />
            <textarea value={editingArticle.bodyMDX} onChange={(e) => setEditingArticle({ ...editingArticle, bodyMDX: e.target.value })} rows={4} className="w-full p-3 rounded-lg bg-surface-2 border border-border" />
            <button type="submit" className="w-full h-10 rounded-lg bg-cobalt text-white font-bold">Save Story</button>
          </form>
        </div>
      )}

      {/* Edit Ad Modal */}
      {editingAd && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={saveAdEdit} className="w-full max-w-md rounded-[14px] bg-surface border border-border p-6 space-y-3 text-xs relative">
            <button type="button" onClick={() => setEditingAd(null)} className="absolute top-4 right-4"><X className="w-4 h-4" /></button>
            <h3 className="font-display font-bold text-lg">Edit Ad Campaign</h3>
            <input value={editingAd.title} onChange={(e) => setEditingAd({ ...editingAd, title: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            <textarea value={editingAd.text} onChange={(e) => setEditingAd({ ...editingAd, text: e.target.value })} rows={2} className="w-full p-3 rounded-lg bg-surface-2 border border-border" />
            <select value={editingAd.placement} onChange={(e) => setEditingAd({ ...editingAd, placement: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border">
              <option value="LISTING_INLINE">LISTING_INLINE</option>
              <option value="HOME_HERO">HOME_HERO</option>
              <option value="HOME_RAIL">HOME_RAIL</option>
              <option value="MODEL_SIDEBAR">MODEL_SIDEBAR</option>
            </select>
            <button type="submit" className="w-full h-10 rounded-lg bg-coral text-white font-bold">Save Ad</button>
          </form>
        </div>
      )}

      <VehicleWizardModal
        open={wizardOpen}
        initialType={wizardInitialType}
        editModelId={wizardEditId}
        brands={props.brands}
        onClose={() => setWizardOpen(false)}
        onSaved={(message) => {
          setMsg(message);
          router.refresh();
        }}
      />
    </div>
  );
}
