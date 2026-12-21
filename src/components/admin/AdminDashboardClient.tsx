"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as XLSX from "xlsx";
import { uploadMedia } from "@/lib/media-upload";
import {
  Car,
  Bike,
  Truck,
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
  Store,
  UserRound,
  Inbox,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { LIVE_AD_PLACEMENTS } from "@/lib/ad-placements";
import { VehicleWizardModal } from "./VehicleWizardModal";
import { AdminAccountPanel } from "./AdminAccountPanel";
import { AdminCustomersPanel, type AdminLaunchAlert } from "./AdminCustomersPanel";
import { AdminDealersPanel, type AdminDealer } from "./AdminDealersPanel";
import { AdminInboxPanel } from "./AdminInboxPanel";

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
  coverUrl: string;
  publishAt: string;
}

interface AdRow {
  id: string;
  advertiser: string;
  title: string;
  text: string;
  cta: string;
  link: string;
  imageDesktop: string;
  placement: string;
  status: string;
  targetType: string;
  targetCity: string;
  startAt: string;
  endAt: string;
  impressions: number;
  clicks: number;
}

/** Live placements rendered on the site (HOME_HERO creatives use Hero & site settings). */
const AD_PLACEMENTS = [...LIVE_AD_PLACEMENTS];

/** "2026-11-30T10:00:00.000Z" → "2026-11-30" for <input type="date">. */
const toDateInput = (iso: string) => iso.slice(0, 10);

type TabId = "overview" | "cars" | "bikes" | "trucks" | "autos" | "buses" | "brands" | "content" | "ads" | "moderation" | "customers" | "dealers" | "inbox" | "audit" | "account";

interface AdminUsedListingRow {
  id: string;
  type: string;
  brandName: string;
  modelName: string;
  bodyType: string;
  year: number;
  price: number;
  kmDriven: number;
  fuel: string;
  city: string;
  state: string;
  sellerName: string;
  sellerPhone: string;
  status: string;
  createdAt: string;
}

interface AdminProps {
  user: { name: string; role: string };
  /** The signed-in staff member's permission keys: tabs and data follow these. */
  permissions: string[];
  /** Work queues for the overview ("Needs attention"), each with the tab that handles it. */
  attention: Array<{ label: string; count: number; tab: string }>;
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
  brands: Array<{ id: string; name: string; types: string[]; logo?: string }>;
  cities: Array<{ id: string; name: string; slug: string }>;
  ads: AdRow[];
  leads: Array<{
    id: string;
    kind: string;
    name: string;
    phone: string;
    modelName: string;
    cityName: string;
    dealerName: string | null;
    otpVerified: boolean;
    status: string;
    createdAt: string;
  }>;
  dealers: AdminDealer[];
  launchAlerts: AdminLaunchAlert[];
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
  usedListings?: AdminUsedListingRow[];
}

export function AdminDashboardClient(props: AdminProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("overview");
  // One status line: green for success, red for errors (errors used to show in the green box).
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const setMsg = (text: string) => setNotice(text ? { text, ok: true } : null);
  const setErr = (text: string) => setNotice({ text, ok: false });
  const onNotice = useCallback((text: string, ok: boolean) => setNotice({ text, ok }), []);
  const [wizardInitialType, setWizardInitialType] = useState<"CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS">("CAR");
  // Bumped on every open so the wizard remounts with fresh state (no data left over from the last model).
  const [wizardKey, setWizardKey] = useState(0);

  const perms = new Set(props.permissions);
  const can = (p: string) => perms.has(p);
  const canSeeTab: Record<TabId, boolean> = {
    overview: true,
    cars: can("vehicles.view") || can("vehicles.edit"),
    bikes: can("vehicles.view") || can("vehicles.edit"),
    trucks: can("vehicles.view") || can("vehicles.edit"),
    autos: can("vehicles.view") || can("vehicles.edit"),
    buses: can("vehicles.view") || can("vehicles.edit"),
    brands: can("vehicles.view") || can("vehicles.edit"),
    content: can("content.manage"),
    ads: can("ads.manage"),
    moderation: can("leads.manage") || can("content.manage") || can("vehicles.edit") || can("vehicles.publish") || can("customer.privacy.manage"),
    customers: can("customers.view"),
    dealers: can("dealers.manage"),
    inbox: can("customers.view") || can("dealers.manage") || can("ads.manage"),
    audit: can("audit.view"),
    account: true,
  };

  const carModels = props.models.filter((m) => m.type === "CAR");
  const bikeModels = props.models.filter((m) => m.type === "BIKE");
  const truckModels = props.models.filter((m) => m.type === "TRUCK");
  const autoModels = props.models.filter((m) => m.type === "AUTO");
  const busModels = props.models.filter((m) => m.type === "BUS");
  const carBrands = props.brands.filter((b) => b.types.includes("CAR"));
  const bikeBrands = props.brands.filter((b) => b.types.includes("BIKE"));

  // Brand Add & Bulk Select State
  const [newCarBrand, setNewCarBrand] = useState({ name: "", country: "India", about: "", logo: "" });
  const [newBikeBrand, setNewBikeBrand] = useState({ name: "", country: "India", about: "", logo: "" });
  // Audit Log filter & pagination state
  const [auditAdminFilter, setAuditAdminFilter] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState("");
  const [auditEntityFilter, setAuditEntityFilter] = useState("");
  const [auditFrom, setAuditFrom] = useState("");
  const [auditTo, setAuditTo] = useState("");
  const [auditPage, setAuditPage] = useState(1);
  const [auditData, setAuditData] = useState<{
    total: number;
    totalPages: number;
    admins: Array<{ id: string; name: string; email: string }>;
    logs: Array<{
      id: string;
      adminUserId: string;
      adminName: string;
      action: string;
      entityType: string;
      entityId: string;
      summary: string;
      ipAddress: string | null;
      createdAt: string;
    }>;
  } | null>(null);

  useEffect(() => {
    if (tab !== "audit") return;
    let active = true;
    const params = new URLSearchParams({ page: String(auditPage), limit: "25" });
    if (auditAdminFilter) params.set("adminUserId", auditAdminFilter);
    if (auditActionFilter) params.set("action", auditActionFilter);
    if (auditEntityFilter) params.set("entityType", auditEntityFilter);
    if (auditFrom) params.set("from", auditFrom);
    if (auditTo) params.set("to", auditTo);
    fetch(`/api/admin/audit-logs?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d && Array.isArray(d.logs)) setAuditData(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [tab, auditAdminFilter, auditActionFilter, auditEntityFilter, auditFrom, auditTo, auditPage]);

  const [selectedCarBrands, setSelectedCarBrands] = useState<Set<string>>(() => new Set());
  const [selectedBikeBrands, setSelectedBikeBrands] = useState<Set<string>>(() => new Set());
  const [selectedArticles, setSelectedArticles] = useState<Set<string>>(() => new Set());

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

  // DPDP Privacy Requests Queue (loaded when Moderation tab is opened)
  const [privacyRequests, setPrivacyRequests] = useState<
    Array<{
      id: string;
      kind: string;
      status: string;
      scheduledFor: string | null;
      createdAt: string;
      user: { id: string; name: string; email: string; deletionScheduledFor: string | null };
    }>
  >([]);

  const [privacyError, setPrivacyError] = useState("");
  const canPrivacy = perms.has("customer.privacy.manage");

  useEffect(() => {
    if (tab !== "moderation" || !canPrivacy) return;
    let active = true;
    fetch("/api/admin/privacy")
      .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => ({})) }))
      .then(({ ok, d }) => {
        if (!active) return;
        if (!ok) setPrivacyError(d.error || "Could not load privacy requests.");
        else if (Array.isArray(d.requests)) {
          setPrivacyError("");
          setPrivacyRequests(d.requests);
        }
      })
      .catch(() => active && setPrivacyError("Network error — could not load privacy requests."));
    return () => {
      active = false;
    };
  }, [tab, canPrivacy]);

  const handlePrivacyAction = async (requestId: string, action: "COMPLETE_DELETE" | "CANCEL") => {
    const data = await safeFetch("/api/admin/privacy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action }),
    });
    if (data) {
      setPrivacyRequests((prev) =>
        prev.map((r) =>
          r.id === requestId ? { ...r, status: action === "COMPLETE_DELETE" ? "COMPLETED" : "CANCELLED" } : r
        )
      );
      setMsg(action === "COMPLETE_DELETE" ? "Customer account anonymised & deleted." : "Deletion request cancelled.");
    }
  };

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
  const [cCover, setCCover] = useState("/brand/article-default.svg");
  const [cVideoUrl, setCVideoUrl] = useState("");
  const [cPublishAt, setCPublishAt] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState<"image" | "video" | "ad" | "carBrand" | "bikeBrand" | null>(null);
  const [editingArticle, setEditingArticle] = useState<ArticleRow | null>(null);

  // Ad State
  const [aAdvertiser, setAAdvertiser] = useState("");
  const [aTitle, setATitle] = useState("");
  const [aText, setAText] = useState("");
  const [aCta, setACta] = useState("Explore Offer");
  const [aLink, setALink] = useState("/offers");
  const [aImage, setAImage] = useState("/brand/hero-banner.jpg");
  const [aPlacement, setAPlacement] = useState("LISTING_INLINE");
  const [aTargetType, setATargetType] = useState<"ALL" | "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS">("ALL");
  const [aTargetCity, setATargetCity] = useState("all");
  const [aStart, setAStart] = useState("");
  const [aEnd, setAEnd] = useState("");
  const [editingAd, setEditingAd] = useState<AdRow | null>(null);

  const ctr = props.kpis.impressions > 0 ? ((props.kpis.clicks / props.kpis.impressions) * 100).toFixed(2) : "0.00";

  /** fetch + JSON; shows the API's error message in red and returns null on failure. */
  const safeFetch = async (url: string, init?: RequestInit) => {
    try {
      const res = await fetch(url, init);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || `Request failed (${res.status})`);
        return null;
      }
      return data;
    } catch (err) {
      setErr(err instanceof Error ? err.message : "Network error — please try again.");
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

  const deleteSelected = async (rows: ModelRow[]) => {
    if (rows.length === 0) return;
    if (!window.confirm(`Delete ${rows.length} selected vehicle${rows.length === 1 ? "" : "s"}? They will be removed from the live site.`)) {
      return;
    }
    const data = await safeFetch("/api/admin/vehicles/bulk-delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: rows.map((r) => r.id) }),
    });
    if (data) {
      setSelectedModels(new Set());
      setMsg(`Deleted ${data.count ?? rows.length} selected vehicle(s).`);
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
    setCatalogPreview(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("commit", "false");
    const data = await safeFetch("/api/admin/catalog/import", { method: "POST", body: fd });
    if (data?.preview) setCatalogPreview(data.preview);
  };

  const commitCatalogImport = async () => {
    if (!catalogFile) return;
    const fd = new FormData();
    fd.append("file", catalogFile);
    fd.append("commit", "true");
    const data = await safeFetch("/api/admin/catalog/import", { method: "POST", body: fd });
    if (data) {
      setMsg(
        `Imported ${data.report.createdCount} new model(s) as DRAFT and updated ${data.report.updatedCount}` +
        (data.report.liveUpdatedCount ? ` (${data.report.liveUpdatedCount} already live — they stay live).` : "."),
      );
      setCatalogPreview(null);
      setCatalogFile(null);
      router.refresh();
    }
  };

  // Bulk price sheet: the server compares against every variant (not just a page of them) and returns the diff.
  const [bulkUnknown, setBulkUnknown] = useState(0);
  const handleBulkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const wb = XLSX.read(await file.arrayBuffer());
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<{ variantId?: string; exShowroomPrice?: number }>(sheet);
    const updates = rows
      .filter((r) => typeof r.variantId === "string" && Number.isInteger(Number(r.exShowroomPrice)) && Number(r.exShowroomPrice) > 0)
      .map((r) => ({ variantId: String(r.variantId), newPrice: Number(r.exShowroomPrice) }));
    if (!updates.length) {
      setErr("No rows with a variantId and a whole-rupee exShowroomPrice were found in the first sheet.");
      return;
    }
    const data = await safeFetch("/api/admin/vehicles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dryRun: true, updates }),
    });
    if (!data) return;
    setDiffRows(data.diffs);
    setBulkUnknown(data.unknown?.length ?? 0);
    if (!data.diffs.length) setMsg("No price changes found in that file.");
  };

  const downloadSampleXlsx = async () => {
    const data = await safeFetch("/api/admin/vehicles");
    if (!data) return;
    if (!data.variants.length) {
      setErr("There are no variants yet. Add variants with the vehicle wizard or the catalogue import first.");
      return;
    }
    const ws = XLSX.utils.json_to_sheet(data.variants);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Prices");
    XLSX.writeFile(wb, "sortsvahan-current-prices.xlsx");
  };

  const applyBulkPrices = async () => {
    const data = await safeFetch("/api/admin/vehicles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updates: diffRows.map((d) => ({ variantId: d.variantId, newPrice: d.newPrice })),
      }),
    });
    if (data) {
      setMsg(`Applied ${data.updatedCount} variant price update(s). On-road prices refresh on the next page load.`);
      setDiffRows([]);
      setBulkUnknown(0);
      router.refresh();
    }
  };

    const uploadContentMedia = async (file: File, target: "image" | "video" | "ad" | "carBrand" | "bikeBrand") => {
      setUploadingMedia(target);
      // Large files go straight to cloud storage (Vercel caps requests through our server at 4.5 MB).
      const data = await uploadMedia(file).catch((e: unknown) => {
        setErr(e instanceof Error ? e.message : "Upload failed — please try again.");
        return null;
      });
      setUploadingMedia(null);
      if (data?.url) {
        if (target === "image") setCCover(data.url);
      else if (target === "video") setCVideoUrl(data.url);
      else if (target === "ad") setAImage(data.url);
      else if (target === "carBrand") setNewCarBrand((prev) => ({ ...prev, logo: data.url }));
      else setNewBikeBrand((prev) => ({ ...prev, logo: data.url }));
      setMsg(`Uploaded ${file.name}.`);
    }
  };

  const createArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cStatus === "SCHEDULED" && !cPublishAt) {
      setErr("Pick a publish date for a scheduled story.");
      return;
    }
    const data = await safeFetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: cKind,
        title: cTitle,
        summary: cSummary,
        bodyMDX: cBody,
        coverUrl: cCover.trim() || "/brand/article-default.svg",
        ...(cVideoUrl.trim() ? { videoUrl: cVideoUrl.trim() } : {}),
        status: cStatus,
        ...(cPublishAt ? { publishAt: new Date(cPublishAt).toISOString() } : {}),
      }),
    });
    if (data) {
      setMsg(`Article "${cTitle}" saved (${cStatus})!`);
      setCTitle("");
      setCSummary("");
      setCBody("");
      setCVideoUrl("");
      setCPublishAt("");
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
        cta: aCta,
        link: aLink,
        imageDesktop: aImage,
        placement: aPlacement,
        targetType: aTargetType,
        targetCity: aTargetCity,
        ...(aStart ? { startAt: new Date(aStart).toISOString() } : {}),
        ...(aEnd ? { endAt: new Date(`${aEnd}T23:59:59`).toISOString() } : {}),
      }),
    });
    if (data) {
      setMsg(`Ad campaign "${aTitle}" created!`);
      setAAdvertiser("");
      setATitle("");
      setAText("");
      setAStart("");
      setAEnd("");
      router.refresh();
    }
  };

  const saveAdEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAd) return;
    const { impressions: _i, clicks: _c, startAt, endAt, ...rest } = editingAd;
    void _i;
    void _c;
    const data = await safeFetch("/api/admin/ads", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...rest,
        startAt: new Date(`${toDateInput(startAt)}T00:00:00`).toISOString(),
        endAt: new Date(`${toDateInput(endAt)}T23:59:59`).toISOString(),
      }),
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

  const moderate = async (kind: "review" | "lead" | "specReport" | "usedVehicle", id: string, status: string) => {
    let reason: string | undefined;
    if (kind === "review" && status === "REJECTED") {
      const r = window.prompt("Reason for rejecting this review (optional, saved with the review):", "");
      if (r === null) return;
      reason = r.trim() || undefined;
    }
    const data = await safeFetch("/api/admin/moderation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, status, reason }),
    });
    if (data) {
      setMsg(`${kind === "specReport" ? "Spec report" : kind === "lead" ? "Lead" : kind === "usedVehicle" ? "Used listing" : "Review"} marked ${status}.`);
      router.refresh();
    }
  };

  const deleteModerationItem = async (kind: "review" | "lead" | "specReport" | "usedVehicle", id: string) => {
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
      body: JSON.stringify({ ...form, types: [brandType] }),
    });
    if (data) {
      setMsg(`Added ${brandType === "CAR" ? "Car" : "Bike"} brand "${form.name}"!`);
      if (brandType === "CAR") setNewCarBrand({ name: "", country: "India", about: "", logo: "" });
      else setNewBikeBrand({ name: "", country: "India", about: "", logo: "" });
      router.refresh();
    }
  };

  const updateBrandLogo = async (id: string, name: string, currentLogo?: string) => {
    const logo = window.prompt(`Logo URL or /brand-logos/... path for ${name}:`, currentLogo ?? "");
    if (logo === null || !logo.trim()) return;
    const data = await safeFetch("/api/admin/brands", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, logo: logo.trim() }),
    });
    if (data) {
      setMsg(`Updated logo for ${name}`);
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

  const bulkDeleteBrands = async (brandType: "CAR" | "BIKE") => {
    const selected = brandType === "CAR" ? selectedCarBrands : selectedBikeBrands;
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} selected ${brandType === "CAR" ? "car" : "bike"} brand(s) and their models?`)) {
      return;
    }
    const data = await safeFetch("/api/admin/brands/bulk-delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (data) {
      if (brandType === "CAR") setSelectedCarBrands(new Set());
      else setSelectedBikeBrands(new Set());
      setMsg(`Deleted ${data.count ?? ids.length} brand(s).`);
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
        {notice && (
          <div
            role={notice.ok ? "status" : "alert"}
            className={`flex items-center gap-3 rounded-xl border px-4 py-2 text-xs font-bold ${notice.ok ? "bg-success/15 border-success/30 text-success" : "bg-danger/15 border-danger/30 text-danger"
              }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Tabs (only the ones this account's permissions allow) */}
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        {(
          [
            { id: "overview", label: "Analytics", icon: BarChart3 },
            { id: "cars", label: `Cars (${carModels.length})`, icon: Car },
            { id: "bikes", label: `Bikes & Scooters (${bikeModels.length})`, icon: Bike },
            { id: "trucks", label: `Trucks (${truckModels.length})`, icon: Truck },
            { id: "autos", label: `Autos (${autoModels.length})`, icon: Truck },
            { id: "buses", label: `Buses (${busModels.length})`, icon: Truck },
            { id: "brands", label: `Brands (${props.brands.length})`, icon: Building2 },
            { id: "content", label: `News & Reviews (${props.articles.length})`, icon: Newspaper },
            { id: "ads", label: `Ads (${props.ads.length})`, icon: Megaphone },
            { id: "moderation", label: `Leads & Moderation (${props.kpis.leadsCount})`, icon: Users },
            { id: "customers", label: "Customers", icon: UserRound },
            { id: "dealers", label: `Dealers (${props.dealers.length})`, icon: Store },
            { id: "inbox", label: "Inbox", icon: Inbox },
            { id: "audit", label: "Audit Log", icon: History },
            { id: "account", label: "Account & RBAC", icon: ShieldCheck },
          ] as Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }>
        )
          .filter((t) => canSeeTab[t.id])
          .map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id as typeof tab);
                setSelectedModels(new Set());
                setModelBrandFilter("ALL");
              }}
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-4 py-2.5 transition ${tab === t.id ? "bg-cobalt text-white" : "bg-surface border border-border hover:bg-surface-2"
                }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        {(can("pricing.rule.view") || can("rto.view") || can("insurance.manage") || can("charges.manage")) && (
          <Link href="/admin/pricing" className="inline-flex items-center gap-1.5 rounded-[10px] px-4 py-2.5 bg-surface border border-border hover:bg-surface-2">
            Pricing, insurance &amp; offers →
          </Link>
        )}
        {(can("content.manage") || can("settings.manage")) && (
          <Link href="/admin/settings" className="inline-flex items-center gap-1.5 rounded-[10px] px-4 py-2.5 bg-surface border border-border hover:bg-surface-2">
            Hero &amp; site settings →
          </Link>
        )}
      </div>

      {/* Overview Tab */}
      {tab === "overview" && props.attention.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-display font-bold text-lg">Needs attention</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
            {props.attention.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => setTab(a.tab as TabId)}
                className={`text-left rounded-[14px] border p-4 transition hover:border-cobalt ${a.count > 0 ? "border-coral/40 bg-coral/5" : "border-border bg-surface"}`}
              >
                <div className="text-xs text-muted">{a.label}</div>
                <div className={`font-display font-extrabold text-2xl mt-1 ${a.count > 0 ? "text-coral" : "text-success"}`}>{a.count}</div>
              </button>
            ))}
          </div>
        </div>
      )}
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

      {/* Separate Cars Tab, Bikes Tab, Trucks Tab & Autos Tab */}
      {(tab === "cars" || tab === "bikes" || tab === "trucks" || tab === "autos" || tab === "buses") && (() => {
        const isCar = tab === "cars";
        const isTruck = tab === "trucks";
        const isAuto = tab === "autos";
        const isBus = tab === "buses";
        const activeList = isCar ? carModels : isTruck ? truckModels : isAuto ? autoModels : isBus ? busModels : bikeModels;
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
                  {isCar
                    ? "Cars Catalogue (Hatchbacks, SUVs, Sedans, EVs)"
                    : isTruck
                      ? "Commercial Trucks Catalogue (Mini Trucks, Pickups, LCVs, Tippers, Trailers)"
                      : isAuto
                        ? "Auto & 3-Wheelers Catalogue (Passenger, Cargo, EV Autos)"
                        : isBus
                          ? "Buses Catalogue (School, Staff, City, Coach, Electric)"
                          : "Bikes & Scooters Catalogue (Motorcycles, Scooters, EVs)"}
                </h2>
                <p className="text-xs text-muted">
                  {isCar
                    ? "Manage car models with car-only brands, seating, boot space, NCAP safety, and variants."
                    : isTruck
                      ? "Manage commercial vehicles with truck brands, GVW, payload, wheelbase, and variants."
                      : isAuto
                        ? "Manage 3-wheelers with auto brands, battery kWh, range, payload, and variants."
                        : isBus
                          ? "Manage buses with bus brands, seating capacity, GVW, and variants."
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
                    setWizardInitialType(isCar ? "CAR" : isTruck ? "TRUCK" : isAuto ? "AUTO" : isBus ? "BUS" : "BIKE");
                    setWizardEditId(null);
                    setWizardKey((k) => k + 1);
                    setWizardOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-[10px] text-white px-5 py-2.5 text-xs font-bold ${isCar ? "bg-cobalt hover:bg-cobalt-hover" : isTruck ? "bg-emerald-600 hover:bg-emerald-700" : isAuto ? "bg-amber-600 hover:bg-amber-700" : isBus ? "bg-sky-600 hover:bg-sky-700" : "bg-coral hover:bg-coral-hover"
                    }`}
                >
                  <Plus className="w-4 h-4" /> Add New {isCar ? "Car" : isTruck ? "Truck" : isAuto ? "Auto (3-Wheel)" : isBus ? "Bus" : "Bike / Scooter"}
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
                        Commit Import (new models as Draft)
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
                    Download current prices (XLSX)
                  </button>
                </div>
                <p className="text-muted">Edit the exShowroomPrice column and upload the sheet. Prices update the on-road calculator too.</p>
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkFile} className="block w-full text-xs" />
                {bulkUnknown > 0 && <p className="text-warning font-semibold">{bulkUnknown} row(s) had a variantId that doesn&apos;t exist and were skipped.</p>}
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
                  {isCar
                    ? `All Cars (${carModels.length})`
                    : isTruck
                      ? `All Trucks (${truckModels.length})`
                      : isAuto
                        ? `All Autos & 3-Wheelers (${autoModels.length})`
                        : isBus
                          ? `All Buses (${busModels.length})`
                          : `All Bikes & Scooters (${bikeModels.length})`}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    placeholder={`Search ${isCar ? "car" : isTruck ? "truck" : isAuto ? "auto" : "bike"} or brand...`}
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
                    onClick={() => deleteSelected(selectedVisible)}
                    disabled={selectedVisible.length === 0}
                    className="inline-flex items-center gap-1 rounded-lg bg-danger text-white px-3 py-2 font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 transition"
                    title={selectedVisible.length === 0 ? "Tick one or more models to delete" : undefined}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete selected ({selectedVisible.length})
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
                              setWizardKey((k) => k + 1);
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
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg flex items-center gap-2 text-cobalt">
                <Car className="w-5 h-5" /> Car Brands ({carBrands.length})
              </h2>
              <button
                type="button"
                onClick={() => bulkDeleteBrands("CAR")}
                disabled={selectedCarBrands.size === 0}
                className="inline-flex items-center gap-1 rounded-lg bg-danger text-white px-3 py-1.5 font-bold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete selected ({selectedCarBrands.size})
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={newCarBrand.name} onChange={(e) => setNewCarBrand({ ...newCarBrand, name: e.target.value })} placeholder="Car Brand Name" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={newCarBrand.country} onChange={(e) => setNewCarBrand({ ...newCarBrand, country: e.target.value })} placeholder="Country" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <div className="col-span-2 flex gap-2">
                <input value={newCarBrand.logo} onChange={(e) => setNewCarBrand({ ...newCarBrand, logo: e.target.value })} placeholder="Logo URL or /brand-logos/cars/..." className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-surface-2 border border-border" />
                <label className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-surface-2 border border-border font-semibold cursor-pointer hover:bg-surface shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingMedia === "carBrand" ? "Uploading..." : "Upload Logo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadContentMedia(f, "carBrand");
                    }}
                  />
                </label>
              </div>
              <input value={newCarBrand.about} onChange={(e) => setNewCarBrand({ ...newCarBrand, about: e.target.value })} placeholder="Short description" className="col-span-2 h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <button type="button" onClick={() => createBrand("CAR")} className="col-span-2 h-9 rounded-lg bg-cobalt text-white font-bold">
                + Add Car Brand
              </button>
            </div>
            <label className="flex items-center gap-2 text-muted font-semibold border-b border-border pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={carBrands.length > 0 && carBrands.every((b) => selectedCarBrands.has(b.id))}
                onChange={(e) => setSelectedCarBrands(e.target.checked ? new Set(carBrands.map((b) => b.id)) : new Set())}
              />
              <span>Select all Car Brands</span>
            </label>
            <div className="divide-y divide-border max-h-72 overflow-y-auto">
              {carBrands.map((b) => (
                <div key={b.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedCarBrands.has(b.id)}
                      onChange={(e) =>
                        setSelectedCarBrands((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(b.id);
                          else next.delete(b.id);
                          return next;
                        })
                      }
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={(b as { logo?: string }).logo || "/brand/logo.png"} alt={b.name} className="w-7 h-7 rounded bg-white border border-border object-contain p-0.5 shrink-0" />
                    <span className="font-bold truncate">{b.name}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button type="button" onClick={() => updateBrandLogo(b.id, b.name, (b as { logo?: string }).logo)} className="text-cobalt font-bold hover:underline">
                      Logo
                    </button>
                    <button type="button" onClick={() => deleteBrand(b.id, b.name)} className="text-danger font-bold hover:underline">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bike Brands */}
          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg flex items-center gap-2 text-coral">
                <Bike className="w-5 h-5" /> Bike &amp; Scooter Brands ({bikeBrands.length})
              </h2>
              <button
                type="button"
                onClick={() => bulkDeleteBrands("BIKE")}
                disabled={selectedBikeBrands.size === 0}
                className="inline-flex items-center gap-1 rounded-lg bg-danger text-white px-3 py-1.5 font-bold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete selected ({selectedBikeBrands.size})
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={newBikeBrand.name} onChange={(e) => setNewBikeBrand({ ...newBikeBrand, name: e.target.value })} placeholder="Bike Brand Name" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={newBikeBrand.country} onChange={(e) => setNewBikeBrand({ ...newBikeBrand, country: e.target.value })} placeholder="Country" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <div className="col-span-2 flex gap-2">
                <input value={newBikeBrand.logo} onChange={(e) => setNewBikeBrand({ ...newBikeBrand, logo: e.target.value })} placeholder="Logo URL or /brand-logos/bikes/..." className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-surface-2 border border-border" />
                <label className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-surface-2 border border-border font-semibold cursor-pointer hover:bg-surface shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingMedia === "bikeBrand" ? "Uploading..." : "Upload Logo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadContentMedia(f, "bikeBrand");
                    }}
                  />
                </label>
              </div>
              <input value={newBikeBrand.about} onChange={(e) => setNewBikeBrand({ ...newBikeBrand, about: e.target.value })} placeholder="Short description" className="col-span-2 h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              <button type="button" onClick={() => createBrand("BIKE")} className="col-span-2 h-9 rounded-lg bg-coral text-white font-bold">
                + Add Bike / Scooter Brand
              </button>
            </div>
            <label className="flex items-center gap-2 text-muted font-semibold border-b border-border pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bikeBrands.length > 0 && bikeBrands.every((b) => selectedBikeBrands.has(b.id))}
                onChange={(e) => setSelectedBikeBrands(e.target.checked ? new Set(bikeBrands.map((b) => b.id)) : new Set())}
              />
              <span>Select all Bike Brands</span>
            </label>
            <div className="divide-y divide-border max-h-72 overflow-y-auto">
              {bikeBrands.map((b) => (
                <div key={b.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedBikeBrands.has(b.id)}
                      onChange={(e) =>
                        setSelectedBikeBrands((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(b.id);
                          else next.delete(b.id);
                          return next;
                        })
                      }
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={(b as { logo?: string }).logo || "/brand/logo.png"} alt={b.name} className="w-7 h-7 rounded bg-white border border-border object-contain p-0.5 shrink-0" />
                    <span className="font-bold truncate">{b.name}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button type="button" onClick={() => updateBrandLogo(b.id, b.name, (b as { logo?: string }).logo)} className="text-cobalt font-bold hover:underline">
                      Logo
                    </button>
                    <button type="button" onClick={() => deleteBrand(b.id, b.name)} className="text-danger font-bold hover:underline">
                      Delete
                    </button>
                  </div>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="font-semibold block">Cover image</span>
                <div className="flex gap-2">
                  <input value={cCover} onChange={(e) => setCCover(e.target.value)} placeholder="/brand/article-default.svg or https://…" className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-surface-2 border border-border" />
                  <label className="inline-flex items-center gap-1 px-3 h-10 rounded-lg bg-surface-2 border border-border font-semibold cursor-pointer hover:bg-surface shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMedia === "image" ? "Uploading..." : "Upload"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadContentMedia(f, "image");
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="space-y-1.5">
                <span className="font-semibold block">Video (optional / for Video stories)</span>
                <div className="flex gap-2">
                  <input value={cVideoUrl} onChange={(e) => setCVideoUrl(e.target.value)} placeholder="YouTube / MP4 URL or upload..." className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-surface-2 border border-border" />
                  <label className="inline-flex items-center gap-1 px-3 h-10 rounded-lg bg-surface-2 border border-border font-semibold cursor-pointer hover:bg-surface shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingMedia === "video" ? "Uploading..." : "Upload"}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadContentMedia(f, "video");
                      }}
                    />
                  </label>
                </div>
              </div>
              <label className="block sm:col-span-2">
                <span className="font-semibold">Publish at {cStatus === "SCHEDULED" ? "(required)" : "(optional)"}</span>
                <input type="datetime-local" value={cPublishAt} onChange={(e) => setCPublishAt(e.target.value)} className="mt-1 w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              </label>
            </div>
            <button type="submit" className="rounded-[10px] bg-cobalt text-white px-5 py-2.5 font-bold">
              Save Story
            </button>
          </form>

          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg">Manage Stories ({props.articles.length})</h2>
              <button
                type="button"
                disabled={selectedArticles.size === 0}
                onClick={async () => {
                  const ids = Array.from(selectedArticles);
                  if (!window.confirm(`Delete ${ids.length} selected story/stories?`)) return;
                  const data = await safeFetch("/api/admin/content/bulk-delete", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ids }),
                  });
                  if (data) {
                    setSelectedArticles(new Set());
                    setMsg(`Deleted ${data.count ?? ids.length} story/stories.`);
                    router.refresh();
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-danger text-white px-3 py-1.5 font-bold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete selected ({selectedArticles.size})
              </button>
            </div>
            <label className="flex items-center gap-2 text-muted font-semibold border-b border-border pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={props.articles.length > 0 && props.articles.every((a) => selectedArticles.has(a.id))}
                onChange={(e) => setSelectedArticles(e.target.checked ? new Set(props.articles.map((a) => a.id)) : new Set())}
              />
              <span>Select all Stories</span>
            </label>
            <div className="divide-y divide-border max-h-96 overflow-y-auto">
              {props.articles.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedArticles.has(a.id)}
                      onChange={(e) =>
                        setSelectedArticles((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(a.id);
                          else next.delete(a.id);
                          return next;
                        })
                      }
                    />
                    <div className="min-w-0">
                      <div className="font-bold truncate">{a.title}</div>
                      <div className="text-muted">{a.kind} · {a.status}</div>
                    </div>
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
            <div className="grid grid-cols-2 gap-3">
              <div className="flex gap-2">
                <input required value={aImage} onChange={(e) => setAImage(e.target.value)} placeholder="Image: /brand/x.jpg or https://…" className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-surface-2 border border-border" />
                <label className="inline-flex items-center gap-1 px-3 h-10 rounded-lg bg-surface-2 border border-border font-semibold cursor-pointer hover:bg-surface shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingMedia === "ad" ? "Uploading..." : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadContentMedia(f, "ad");
                    }}
                  />
                </label>
              </div>
              <input required value={aLink} onChange={(e) => setALink(e.target.value)} placeholder="Link: /offers or https://…" className="h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              <input required value={aCta} onChange={(e) => setACta(e.target.value)} placeholder="Button text" className="h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={aStart} onChange={(e) => setAStart(e.target.value)} aria-label="Start date (default today)" title="Start date (default today)" className="h-10 px-2 rounded-lg bg-surface-2 border border-border" />
                <input type="date" value={aEnd} onChange={(e) => setAEnd(e.target.value)} aria-label="End date (default +30 days)" title="End date (default +30 days)" className="h-10 px-2 rounded-lg bg-surface-2 border border-border" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <select value={aPlacement} onChange={(e) => setAPlacement(e.target.value)} className="h-10 px-2 rounded-lg bg-surface-2 border border-border">
                {AD_PLACEMENTS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
              <select value={aTargetType} onChange={(e) => setATargetType(e.target.value as typeof aTargetType)} className="h-10 px-2 rounded-lg bg-surface-2 border border-border">
                <option value="ALL">All Vehicles</option>
                <option value="CAR">Cars Only</option>
                <option value="BIKE">Bikes Only</option>
                <option value="TRUCK">Trucks Only</option>
                <option value="AUTO">Autos Only</option>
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
                      <div className="text-muted">
                        {toDateInput(a.startAt)} → {toDateInput(a.endAt)}
                        {new Date(a.endAt) < new Date() && <span className="ml-1 text-danger font-semibold">(ended)</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleAdStatus(a.id, a.status)}
                        className={`px-2.5 py-1 rounded-full font-bold ${a.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-surface-2 text-muted"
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
          {can("leads.manage") && (
            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-lg">
                Leads Pipeline ({props.leads.length}
                {props.kpis.leadsCount > props.leads.length ? ` latest of ${props.kpis.leadsCount}` : ""})
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-border text-muted uppercase">
                      <th className="py-2">Customer</th>
                      <th className="py-2">Vehicle</th>
                      <th className="py-2">City / dealer</th>
                      <th className="py-2">Kind</th>
                      <th className="py-2">Received</th>
                      <th className="py-2">Status</th>
                      <th className="py-2 text-right">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {props.leads.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-4 text-muted">No leads yet.</td>
                      </tr>
                    )}
                    {props.leads.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2.5 font-bold">
                          {l.name} ({l.phone}){l.otpVerified && <span className="ml-1 text-success" title="Phone verified by OTP">✓</span>}
                        </td>
                        <td className="py-2.5">{l.modelName}</td>
                        <td className="py-2.5">
                          {l.cityName}
                          <div className="text-muted">{l.dealerName ?? "no dealer in this city"}</div>
                        </td>
                        <td className="py-2.5">{l.kind.replace("_", " ")}</td>
                        <td className="py-2.5 text-muted">{new Date(l.createdAt).toLocaleString()}</td>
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
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {can("content.manage") && (
              <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
                <h2 className="font-display font-bold text-lg">Pending Reviews ({props.pendingReviews.length})</h2>
                {props.pendingReviews.length === 0 && <p className="text-muted">No reviews waiting for approval.</p>}
                {props.pendingReviews.map((r) => (
                  <div key={r.id} className="rounded-xl bg-surface-2 p-3 space-y-2">
                    <div className="font-bold">{r.modelName} — {r.title}</div>
                    <div className="text-muted">by {r.userName}</div>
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
            )}

            {can("vehicles.edit") && (
              <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
                <h2 className="font-display font-bold text-lg">Open Spec Error Reports ({props.specReports.length})</h2>
                {props.specReports.length === 0 && <p className="text-muted">No open spec reports.</p>}
                {props.specReports.map((s) => (
                  <div key={s.id} className="rounded-xl bg-surface-2 p-3 space-y-1">
                    <div className="font-bold">{s.modelName} · {s.field}</div>
                    <p className="text-muted">{s.message}</p>
                    <div className="flex gap-3">
                      <button onClick={() => moderate("specReport", s.id, "RESOLVED")} className="text-cobalt font-bold">
                        Mark Resolved
                      </button>
                      <button onClick={() => moderate("specReport", s.id, "DISMISSED")} className="text-muted font-bold">
                        Dismiss
                      </button>
                      <button onClick={() => deleteModerationItem("specReport", s.id)} className="text-danger font-bold">
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {can("vehicles.publish") && (
            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-lg">Used Commercial &amp; Auto Listings ({props.usedListings?.length ?? 0})</h2>
              {!props.usedListings?.length ? (
                <p className="text-muted">No used truck or auto listings submitted yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-border text-muted uppercase">
                        <th className="py-2">Vehicle</th>
                        <th className="py-2">Category</th>
                        <th className="py-2">City / Seller</th>
                        <th className="py-2">Price / Kms</th>
                        <th className="py-2">Status</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {props.usedListings.map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 font-bold">
                            {u.year} {u.brandName} {u.modelName}
                            <div className="text-muted font-normal">{u.bodyType} · {u.fuel}</div>
                          </td>
                          <td className="py-2.5">{u.type}</td>
                          <td className="py-2.5">
                            {u.city}, {u.state}
                            <div className="text-muted">{u.sellerName} ({u.sellerPhone})</div>
                          </td>
                          <td className="py-2.5">
                            {formatINR(u.price)}
                            <div className="text-muted">{u.kmDriven.toLocaleString("en-IN")} km</div>
                          </td>
                          <td className="py-2.5">
                            <span className={`rounded-full px-2 py-0.5 font-bold ${u.status === "PUBLISHED" ? "bg-success/15 text-success" : "bg-surface-2 text-muted"}`}>
                              {u.status}
                            </span>
                          </td>
                          <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                            {u.status !== "PUBLISHED" && (
                              <button type="button" onClick={() => moderate("usedVehicle", u.id, "PUBLISHED")} className="text-success font-bold hover:underline">
                                Publish
                              </button>
                            )}
                            {u.status === "PUBLISHED" && (
                              <button type="button" onClick={() => moderate("usedVehicle", u.id, "ARCHIVED")} className="text-warning font-bold hover:underline">
                                Archive
                              </button>
                            )}
                            <button type="button" onClick={() => deleteModerationItem("usedVehicle", u.id)} className="text-danger font-bold hover:underline">
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {canPrivacy && (
            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-lg">DPDP Privacy &amp; Deletion Queue ({privacyRequests.length})</h2>
              <p className="text-muted">
                Accounts are erased automatically when the 30-day grace period ends (daily job <code>/api/v1/jobs/privacy-deletions</code>). &ldquo;Anonymise &amp; Complete&rdquo; erases one now.
              </p>
              {privacyError ? (
                <p className="text-danger font-bold">{privacyError}</p>
              ) : privacyRequests.length === 0 ? (
                <p className="text-muted">No customer privacy or account deletion requests.</p>
              ) : (
                <div className="space-y-2">
                  {privacyRequests.map((pr) => (
                    <div key={pr.id} className="rounded-xl bg-surface-2 p-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold">
                          {pr.user.name} ({pr.user.email}) — {pr.kind}
                        </div>
                        <div className="text-muted">
                          Status: <strong>{pr.status}</strong>
                          {pr.scheduledFor ? ` · Scheduled: ${new Date(pr.scheduledFor).toLocaleDateString()}` : ""}
                        </div>
                      </div>
                      {pr.status === "PENDING" && pr.kind === "DELETE" && (
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => handlePrivacyAction(pr.id, "COMPLETE_DELETE")}
                            className="text-danger font-bold hover:underline"
                          >
                            Anonymise &amp; Complete
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrivacyAction(pr.id, "CANCEL")}
                            className="text-cobalt font-bold hover:underline"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Customers Tab */}
      {tab === "customers" && (
        <AdminCustomersPanel canManage={can("customer.privacy.manage")} alerts={props.launchAlerts} onNotice={onNotice} />
      )}

      {/* Inbox Tab (Contact / Advertise forms) */}
      {tab === "inbox" && <AdminInboxPanel onNotice={onNotice} />}

      {/* Dealers Tab */}
      {tab === "dealers" && (
        <AdminDealersPanel
          dealers={props.dealers}
          brands={props.brands.map((b) => ({ id: b.id, name: b.name }))}
          cities={props.cities.map((c) => ({ id: c.id, name: c.name }))}
          onNotice={onNotice}
        />
      )}

      {/* Audit Log Tab */}
      {tab === "audit" && (
        <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-lg">
              Audit Log {auditData ? `(${auditData.total})` : `(latest ${props.auditLogs.length})`}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={auditAdminFilter}
                onChange={(e) => { setAuditAdminFilter(e.target.value); setAuditPage(1); }}
                aria-label="Filter by admin"
                className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border"
              >
                <option value="">All Admins</option>
                {(auditData?.admins ?? []).map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
              <select
                value={auditActionFilter}
                onChange={(e) => { setAuditActionFilter(e.target.value); setAuditPage(1); }}
                aria-label="Filter by action"
                className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border"
              >
                <option value="">All Actions</option>
                {["CREATE", "UPDATE", "DELETE", "BULK_DELETE", "PUBLISH", "UNPUBLISH", "VERIFY", "LOGIN", "ENABLE_2FA", "REVERIFY_2FA", "UPLOAD_MEDIA"].map((act) => (
                  <option key={act} value={act}>{act}</option>
                ))}
              </select>
              <select
                value={auditEntityFilter}
                onChange={(e) => { setAuditEntityFilter(e.target.value); setAuditPage(1); }}
                aria-label="Filter by entity type"
                className="h-9 px-2.5 rounded-lg bg-surface-2 border border-border"
              >
                <option value="">All Entities</option>
                {["vehicle", "variant", "pricing", "news", "ad", "media", "brand", "dealer", "user", "auth", "privacy", "site"].map((ent) => (
                  <option key={ent} value={ent}>{ent}</option>
                ))}
              </select>
              <input
                type="date"
                value={auditFrom}
                onChange={(e) => { setAuditFrom(e.target.value); setAuditPage(1); }}
                aria-label="From date"
                className="h-9 px-2 rounded-lg bg-surface-2 border border-border"
              />
              <input
                type="date"
                value={auditTo}
                onChange={(e) => { setAuditTo(e.target.value); setAuditPage(1); }}
                aria-label="To date"
                className="h-9 px-2 rounded-lg bg-surface-2 border border-border"
              />
            </div>
          </div>

          <div className="divide-y divide-border">
            {auditData ? (
              auditData.logs.length === 0 ? (
                <p className="py-4 text-muted">No matching audit log entries.</p>
              ) : (
                auditData.logs.map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{log.adminName}</strong> · <code>{log.action}</code> ·{" "}
                      <span className="text-cobalt font-semibold">{log.entityType}</span> ({log.entityId}) — {log.summary}
                    </span>
                    <span className="text-muted">
                      {log.ipAddress ? `${log.ipAddress} · ` : ""}
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))
              )
            ) : (
              props.auditLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex justify-between">
                  <span>
                    <strong>{log.userName}</strong> performed <code>{log.action}</code> on {log.entity} ({log.entityId})
                  </span>
                  <span className="text-muted">{new Date(log.ts).toLocaleString()}</span>
                </div>
              ))
            )}
          </div>

          {auditData && auditData.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <button
                type="button"
                disabled={auditPage <= 1}
                onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface-2 font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-muted">
                Page {auditPage} of {auditData.totalPages}
              </span>
              <button
                type="button"
                disabled={auditPage >= auditData.totalPages}
                onClick={() => setAuditPage((p) => Math.min(auditData.totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface-2 font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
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
            <label className="block">
              <span className="font-semibold">Cover image</span>
              <input value={editingArticle.coverUrl} onChange={(e) => setEditingArticle({ ...editingArticle, coverUrl: e.target.value })} className="mt-1 w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            </label>
            <label className="block">
              <span className="font-semibold">Publish at</span>
              <input
                type="datetime-local"
                value={editingArticle.publishAt.slice(0, 16)}
                onChange={(e) => e.target.value && setEditingArticle({ ...editingArticle, publishAt: new Date(e.target.value).toISOString() })}
                className="mt-1 w-full h-10 px-3 rounded-lg bg-surface-2 border border-border"
              />
            </label>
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
            <div className="grid grid-cols-2 gap-2">
              <input value={editingAd.advertiser} onChange={(e) => setEditingAd({ ...editingAd, advertiser: e.target.value })} placeholder="Advertiser" className="h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={editingAd.cta} onChange={(e) => setEditingAd({ ...editingAd, cta: e.target.value })} placeholder="Button text" className="h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={editingAd.imageDesktop} onChange={(e) => setEditingAd({ ...editingAd, imageDesktop: e.target.value })} placeholder="Image" className="col-span-2 h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              <input value={editingAd.link} onChange={(e) => setEditingAd({ ...editingAd, link: e.target.value })} placeholder="Link" className="col-span-2 h-10 px-3 rounded-lg bg-surface-2 border border-border" />
            </div>
            <select value={editingAd.placement} onChange={(e) => setEditingAd({ ...editingAd, placement: e.target.value })} className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border">
              {AD_PLACEMENTS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
              {!AD_PLACEMENTS.some((p) => p.id === editingAd.placement) && <option value={editingAd.placement}>{editingAd.placement} (not shown on the site)</option>}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={editingAd.targetType} onChange={(e) => setEditingAd({ ...editingAd, targetType: e.target.value })} className="h-10 px-2 rounded-lg bg-surface-2 border border-border">
                <option value="ALL">All Vehicles</option>
                <option value="CAR">Cars only</option>
                <option value="BIKE">Bikes only</option>
                <option value="TRUCK">Trucks only</option>
                <option value="AUTO">Autos only</option>
              </select>
              <select value={editingAd.targetCity} onChange={(e) => setEditingAd({ ...editingAd, targetCity: e.target.value })} className="h-10 px-2 rounded-lg bg-surface-2 border border-border">
                <option value="all">All cities</option>
                {props.cities.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <label className="block">
                <span className="font-semibold">Start</span>
                <input type="date" value={toDateInput(editingAd.startAt)} onChange={(e) => e.target.value && setEditingAd({ ...editingAd, startAt: e.target.value })} className="mt-1 w-full h-10 px-2 rounded-lg bg-surface-2 border border-border" />
              </label>
              <label className="block">
                <span className="font-semibold">End</span>
                <input type="date" value={toDateInput(editingAd.endAt)} onChange={(e) => e.target.value && setEditingAd({ ...editingAd, endAt: e.target.value })} className="mt-1 w-full h-10 px-2 rounded-lg bg-surface-2 border border-border" />
              </label>
            </div>
            <button type="submit" className="w-full h-10 rounded-lg bg-coral text-white font-bold">Save Ad</button>
          </form>
        </div>
      )}

      <VehicleWizardModal
        key={wizardKey}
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
