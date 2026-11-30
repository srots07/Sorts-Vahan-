/**
 * RBAC reference data: every permission and the default permission set of each staff role.
 * No imports on purpose, so seeds and scripts can use it without loading auth, env or Next.js.
 * Runtime helpers (ensureRbacSeeded, requirePermission, ...) live in ./rbac.ts, which re-exports these.
 */

export interface PermissionDef {
  key: string;
  label: string;
  module: string;
  description: string;
}

export const MASTER_PERMISSIONS: PermissionDef[] = [
  { key: "dashboard.view", label: "View Executive Dashboard", module: "dashboard", description: "View KPIs and analytics charts" },
  { key: "vehicles.view", label: "View Vehicles", module: "vehicles", description: "View vehicle brands, models, and variants" },
  { key: "vehicles.edit", label: "Create & Edit Vehicles", module: "vehicles", description: "Create/edit brands, models, variants, and specs" },
  { key: "vehicles.publish", label: "Publish Vehicles", module: "vehicles", description: "Publish/unpublish vehicle models" },
  { key: "vehicles.price.approve", label: "Approve Vehicle Prices", module: "vehicles", description: "Approve/reject price change requests" },
  { key: "rto.view", label: "View RTO & Locations", module: "rto", description: "View states, districts, cities, PINs, and RTOs" },
  { key: "rto.edit", label: "Edit RTO & Locations", module: "rto", description: "Add/edit RTOs and PIN mappings" },
  { key: "rto.verify", label: "Verify RTO Records", module: "rto", description: "Verify official RTO records" },
  { key: "pricing.rule.view", label: "View Tax & Pricing Rules", module: "pricing", description: "View road tax and fee rules" },
  { key: "pricing.rule.edit", label: "Draft Tax & Pricing Rules", module: "pricing", description: "Create draft tax/fee rules" },
  { key: "pricing.rule.approve", label: "Approve Tax & Pricing Rules", module: "pricing", description: "Maker-checker approval of pricing rules" },
  { key: "insurance.manage", label: "Manage Insurance", module: "insurance", description: "Manage TP/OD rates, add-ons, and providers" },
  { key: "charges.manage", label: "Manage Charges & Packages", module: "charges", description: "Manage FASTag, HSRP, warranties, and packages" },
  { key: "ads.manage", label: "Manage Advertisements", module: "ads", description: "Manage ad campaigns, placements, and reports" },
  { key: "customers.view", label: "View Customers", module: "customers", description: "View customer accounts and support tickets" },
  { key: "customer.pii.view", label: "Reveal Customer PII", module: "customers", description: "Reveal masked phone/email addresses (audit logged)" },
  { key: "customer.privacy.manage", label: "Manage DPDP Privacy Requests", module: "customers", description: "Process customer data export and deletion requests" },
  { key: "dealers.manage", label: "Manage Dealers", module: "dealers", description: "Approve, suspend, and manage dealer accounts" },
  { key: "leads.manage", label: "Manage Leads & Enquiries", module: "leads", description: "Assign leads, update statuses, and add notes" },
  { key: "data.api.manage", label: "Manage Data & APIs", module: "data", description: "Manage external data providers and sync jobs" },
  { key: "content.manage", label: "Manage Content & SEO", module: "content", description: "Manage articles, FAQs, banners, and static pages" },
  { key: "reports.view", label: "View Reports", module: "reports", description: "View analytics and operational reports" },
  { key: "reports.export", label: "Export Reports", module: "reports", description: "Export CSV and Excel reports" },
  { key: "settings.manage", label: "Manage System Settings", module: "settings", description: "Update global platform settings" },
  { key: "users.manage", label: "Manage Admin Users & Roles", module: "users", description: "Create/edit admins, assign roles and permissions" },
  { key: "audit.view", label: "View Audit Logs", module: "audit", description: "Inspect security and change audit logs" },
];

export const ROLE_PERMISSION_DEFAULTS: Record<string, { name: string; description: string; perms: string[] }> = {
  SUPER_ADMIN: {
    name: "Super Admin",
    description: "Full unrestricted platform access",
    perms: MASTER_PERMISSIONS.map((p) => p.key),
  },
  ADMIN: {
    name: "Admin",
    description: "Operational administrator (all modules except system-level role config)",
    perms: MASTER_PERMISSIONS.filter((p) => p.key !== "users.manage").map((p) => p.key),
  },
  RTO_MANAGER: {
    name: "RTO Manager",
    description: "Manages Indian states, districts, PIN codes, and RTO offices",
    perms: ["dashboard.view", "rto.view", "rto.edit", "rto.verify", "reports.view"],
  },
  VEHICLE_DATA_MANAGER: {
    name: "Vehicle Data Manager",
    description: "Manages brands, models, variants, specs, images, and imports",
    perms: ["dashboard.view", "vehicles.view", "vehicles.edit", "vehicles.publish", "data.api.manage"],
  },
  PRICING_MANAGER: {
    name: "Pricing Manager",
    description: "Manages road tax, pricing rules, and ex-showroom prices",
    perms: ["dashboard.view", "vehicles.view", "vehicles.price.approve", "pricing.rule.view", "pricing.rule.edit", "pricing.rule.approve", "charges.manage"],
  },
  INSURANCE_MANAGER: {
    name: "Insurance Manager",
    description: "Manages TP/OD rates, IDV, add-ons, and insurance providers",
    perms: ["dashboard.view", "insurance.manage", "pricing.rule.view"],
  },
  AD_MANAGER: {
    name: "Advertisement Manager",
    description: "Manages ad campaigns, placements, and CTR reports",
    perms: ["dashboard.view", "ads.manage", "reports.view"],
  },
  DEALER_MANAGER: {
    name: "Dealer Manager",
    description: "Approves dealerships and oversees dealer leads",
    perms: ["dashboard.view", "dealers.manage", "leads.manage", "reports.view"],
  },
  CUSTOMER_SUPPORT: {
    name: "Customer Support",
    description: "Handles customer enquiries, support tickets, and DPDP requests",
    perms: ["dashboard.view", "customers.view", "customer.pii.view", "customer.privacy.manage", "leads.manage"],
  },
  CONTENT_MANAGER: {
    name: "Content Manager",
    description: "Manages news, expert reviews, banners, FAQs, and SEO",
    perms: ["dashboard.view", "content.manage"],
  },
  FINANCE_MANAGER: {
    name: "Finance Manager",
    description: "Oversees pricing, charges, ad budgets, and financial reports",
    perms: ["dashboard.view", "pricing.rule.view", "charges.manage", "reports.view", "reports.export"],
  },
  DATA_REVIEWER: {
    name: "Data Reviewer",
    description: "Maker-checker verifier for vehicles, RTOs, and tax rules",
    perms: ["dashboard.view", "vehicles.view", "vehicles.price.approve", "rto.view", "rto.verify", "pricing.rule.view", "pricing.rule.approve", "audit.view"],
  },
  EDITOR: {
    name: "Editor (Legacy)",
    description: "Mapped to Content Manager permissions",
    perms: ["dashboard.view", "content.manage"],
  },
  DATA_ENTRY: {
    name: "Data Entry (Legacy)",
    description: "Creates draft vehicle and pricing entries",
    perms: ["dashboard.view", "vehicles.view", "vehicles.edit", "rto.view", "rto.edit", "pricing.rule.view", "pricing.rule.edit"],
  },
};

/**
 * Role for customer accounts. Grants no permissions: customers never pass requireStaffSession, whatever their roles.
 * Not part of ROLE_PERMISSION_DEFAULTS, so ensureRbacSeeded() never creates it at runtime and staff can't request it.
 * prisma/seed.ts creates it on new databases (production got it by hand, id "role_user", see docs/DATABASE.md), so
 * assignUserRoleIfExists(userId, "USER") links new customers to it.
 */
export const CUSTOMER_ROLE = {
  key: "USER",
  name: "Customer",
  description: "Customer account. Grants no admin permissions.",
} as const;
