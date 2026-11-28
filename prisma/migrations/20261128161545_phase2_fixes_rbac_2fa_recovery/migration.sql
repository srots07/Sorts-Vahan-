-- AlterTable
ALTER TABLE "User" ADD COLUMN     "recovery_codes_hash" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Backfill roles & permissions so UserRoleAssignment is immediately populated from legacy User.role
INSERT INTO "roles" ("id", "key", "name", "description", "is_system")
VALUES
  ('role_super_admin', 'SUPER_ADMIN', 'Super Admin', 'Full unrestricted platform access', true),
  ('role_admin', 'ADMIN', 'Admin', 'Operational administrator', true),
  ('role_editor', 'EDITOR', 'Editor (Legacy)', 'Content editor', true),
  ('role_ad_manager', 'AD_MANAGER', 'Advertisement Manager', 'Manages ads', true),
  ('role_data_entry', 'DATA_ENTRY', 'Data Entry (Legacy)', 'Creates draft entries', true)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "permissions" ("id", "key", "label", "module", "description")
VALUES
  ('perm_dashboard_view', 'dashboard.view', 'View Executive Dashboard', 'dashboard', 'View KPIs and analytics charts'),
  ('perm_users_manage', 'users.manage', 'Manage Admin Users & Roles', 'users', 'Create/edit admins, assign roles and permissions'),
  ('perm_audit_view', 'audit.view', 'View Audit Logs', 'audit', 'Inspect security and change audit logs'),
  ('perm_customer_privacy', 'customer.privacy.manage', 'Manage Customer Privacy Requests', 'customers', 'Process DPDP export/deletion requests')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_permissions" ("id", "role_id", "permission_id")
SELECT 'rp_sa_' || p."id", r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."key" = 'SUPER_ADMIN'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

-- Copy each existing admin user's legacy User.role enum into user_roles (UserRoleAssignment)
INSERT INTO "user_roles" ("id", "user_id", "role_id", "assigned_by")
SELECT 'ur_' || u."id", u."id", r."id", 'migration_backfill'
FROM "User" u
JOIN "roles" r ON r."key" = u."role"::text
ON CONFLICT ("user_id", "role_id") DO NOTHING;
