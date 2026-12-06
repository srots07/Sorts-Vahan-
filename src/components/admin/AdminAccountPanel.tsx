"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Shield, KeyRound, Smartphone, Laptop, LogOut, Users, CheckCircle, XCircle, Plus } from "lucide-react";

interface ProfileData {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    designation: string | null;
    department: string | null;
    employeeId: string | null;
    status: string;
    role: string;
    twoFaEnabled: boolean;
    emailVerifiedAt: string | null;
    phoneVerifiedAt: string | null;
    lastLoginAt: string | null;
    createdAt: string;
  };
  currentTokenId: string | null;
  sessions: Array<{
    id: string;
    tokenId: string;
    ipAddress: string | null;
    deviceLabel: string | null;
    createdAt: string;
    lastActiveAt: string;
  }>;
  loginHistory: Array<{
    id: string;
    success: boolean;
    reason: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: string;
  }>;
  permissions: string[];
  accessRequests?: Array<{ id: string; requestedRoleKey: string; reason: string; status: string; createdAt: string }>;
  requestableRoles?: Array<{ key: string; name: string; description: string }>;
}

interface UsersData {
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    designation: string | null;
    department: string | null;
    status: string;
    twoFaEnabled: boolean;
    restrictedModules: string[];
    lastLoginAt: string | null;
  }>;
  roles: Array<{
    id: string;
    key: string;
    name: string;
    description: string;
    permissionKeys: string[];
  }>;
  permissions: Array<{ id: string; key: string; label: string; module: string }>;
  accessRequests: Array<{
    id: string;
    requestedRoleKey: string;
    reason: string;
    status: string;
    user: { name: string; email: string };
  }>;
}

export function AdminAccountPanel({ canManageUsers }: { canManageUsers: boolean }) {
  const router = useRouter();
  const [subTab, setSubTab] = useState<"profile" | "security" | "rbac">("profile");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [usersData, setUsersData] = useState<UsersData | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [reqRole, setReqRole] = useState("");
  const [reqReason, setReqReason] = useState("");

  /** PATCH /api/admin/users and report the outcome (errors used to be silently ignored). */
  const patchUsers = async (payload: Record<string, unknown>, successMsg: string) => {
    setErr("");
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(d.error || `Request failed (${res.status})`);
      return false;
    }
    setMsg(successMsg);
    await loadUsers();
    return true;
  };

  // Profile form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("");
  const [department, setDepartment] = useState("");
  const [employeeId, setEmployeeId] = useState("");

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // 2FA setup
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [manualKey, setManualKey] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  // New Admin form
  const [newAdmin, setNewAdmin] = useState({ name: "", email: "", password: "", role: "PRICING_MANAGER", designation: "", department: "" });
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");

  const loadProfile = async () => {
    const res = await fetch("/api/admin/profile");
    if (res.ok) {
      const d: ProfileData = await res.json();
      setProfile(d);
      if (d.user) {
        setName(d.user.name || "");
        setPhone(d.user.phone || "");
        setDesignation(d.user.designation || "");
        setDepartment(d.user.department || "");
        setEmployeeId(d.user.employeeId || "");
      }
    }
  };

  const loadUsers = async () => {
    if (!canManageUsers) return;
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const d: UsersData = await res.json();
      setUsersData(d);
      if (!selectedRoleId && d.roles.length > 0) setSelectedRoleId(d.roles[0].id);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ProfileData | null) => {
        if (!active || !d) return;
        setProfile(d);
        if (d.user) {
          setName(d.user.name || "");
          setPhone(d.user.phone || "");
          setDesignation(d.user.designation || "");
          setDepartment(d.user.department || "");
          setEmployeeId(d.user.employeeId || "");
        }
      })
      .catch(() => { });

    if (canManageUsers) {
      fetch("/api/admin/users")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: UsersData | null) => {
          if (!active || !d) return;
          setUsersData(d);
          if (d.roles.length > 0) setSelectedRoleId((prev) => prev || d.roles[0].id);
        })
        .catch(() => { });
    }
    return () => {
      active = false;
    };
  }, [canManageUsers]);

  const callProfile = async (payload: Record<string, unknown>, successMsg: string) => {
    setErr("");
    setMsg("");
    const res = await fetch("/api/admin/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Action failed");
      return null;
    }
    setMsg(successMsg);
    await loadProfile();
    if (data.signedOut) {
      router.push("/login");
      router.refresh();
    }
    return data;
  };

  const createAdminUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAdmin),
    });
    const d = await res.json();
    if (!res.ok) {
      setErr(d.error || "Failed to create admin");
      return;
    }
    setMsg(`Created admin ${newAdmin.email}`);
    setNewAdmin({ name: "", email: "", password: "", role: "PRICING_MANAGER", designation: "", department: "" });
    loadUsers();
  };

  const updateAdminUser = async (userId: string, patch: Record<string, unknown>) => {
    await patchUsers({ action: "updateUser", userId, ...patch }, "Updated admin account");
  };

  const toggleRolePermission = async (roleId: string, permKey: string, currentKeys: string[]) => {
    const nextKeys = currentKeys.includes(permKey)
      ? currentKeys.filter((k) => k !== permKey)
      : [...currentKeys, permKey];
    await patchUsers({ action: "setRolePermissions", roleId, permissionKeys: nextKeys }, "Updated role permissions");
  };

  const activeRole = usersData?.roles.find((r) => r.id === selectedRoleId);

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 font-bold">
          <button type="button" onClick={() => setSubTab("profile")} className={`px-4 py-2 rounded-lg ${subTab === "profile" ? "bg-cobalt text-white" : "bg-surface border border-border"}`}>
            Profile &amp; Permissions
          </button>
          <button type="button" onClick={() => setSubTab("security")} className={`px-4 py-2 rounded-lg ${subTab === "security" ? "bg-cobalt text-white" : "bg-surface border border-border"}`}>
            Security, 2FA &amp; Sessions
          </button>
          {canManageUsers && (
            <button type="button" onClick={() => setSubTab("rbac")} className={`px-4 py-2 rounded-lg ${subTab === "rbac" ? "bg-cobalt text-white" : "bg-surface border border-border"}`}>
              Admin Users &amp; 12-Role RBAC
            </button>
          )}
        </div>
        {msg && <span className="text-success font-bold">{msg}</span>}
        {err && <span className="text-danger font-bold">{err}</span>}
      </div>

      {/* PROFILE TAB */}
      {subTab === "profile" && profile?.user && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              callProfile({ action: "updateProfile", name, phone, designation, department, employeeId }, "Profile updated!");
            }}
            className="rounded-[14px] border border-border bg-surface p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Admin Profile</h3>
              <span className="rounded-full bg-success/15 text-success px-3 py-1 font-bold">{profile.user.status}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">Full Name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full h-9 px-3 rounded-lg bg-surface-2 border border-border" /></label>
              <label className="block">Mobile<input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full h-9 px-3 rounded-lg bg-surface-2 border border-border" /></label>
              <label className="block">Designation<input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="e.g. Head of Operations" className="mt-1 w-full h-9 px-3 rounded-lg bg-surface-2 border border-border" /></label>
              <label className="block">Department<input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="e.g. Catalog & Pricing" className="mt-1 w-full h-9 px-3 rounded-lg bg-surface-2 border border-border" /></label>
              <label className="block">Employee ID<input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="SV-001" className="mt-1 w-full h-9 px-3 rounded-lg bg-surface-2 border border-border" /></label>
              <div className="block">Email<div className="mt-1 h-9 px-3 rounded-lg bg-surface-2/60 border border-border flex items-center text-muted">{profile.user.email}</div></div>
            </div>
            <div className="text-muted flex flex-wrap gap-4 pt-1">
              <span>Role: <strong className="text-foreground">{profile.user.role}</strong></span>
              <span>Joined: {new Date(profile.user.createdAt).toLocaleDateString()}</span>
              <span>Last Login: {profile.user.lastLoginAt ? new Date(profile.user.lastLoginAt).toLocaleString() : "Current"}</span>
            </div>
            <button type="submit" className="rounded-[10px] bg-cobalt text-white px-5 py-2.5 font-bold">Save Profile</button>
          </form>

          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
            <h3 className="font-display font-bold text-lg flex items-center gap-2"><Shield className="w-4 h-4 text-cobalt" /> My Active Permissions ({profile.permissions.length})</h3>
            <div className="flex flex-wrap gap-1.5 max-h-64 overflow-y-auto">
              {profile.permissions.map((p) => (
                <span key={p} className="rounded-md bg-surface-2 px-2.5 py-1 font-mono text-[11px]">{p}</span>
              ))}
              {profile.permissions.length === 0 && <span className="text-muted">No permissions yet. Request a role below.</span>}
            </div>

            {profile.requestableRoles && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await callProfile({ action: "requestAccess", roleKey: reqRole, reason: reqReason }, "Access request sent to the admins.");
                  if (r) {
                    setReqRole("");
                    setReqReason("");
                  }
                }}
                className="border-t border-border pt-3 space-y-2"
              >
                <div className="font-bold">Need more access?</div>
                <select required value={reqRole} onChange={(e) => setReqRole(e.target.value)} className="w-full h-9 px-2 rounded-lg bg-surface-2 border border-border">
                  <option value="">Choose a role…</option>
                  {profile.requestableRoles.map((r) => (
                    <option key={r.key} value={r.key}>{r.name} — {r.description}</option>
                  ))}
                </select>
                <input required minLength={5} value={reqReason} onChange={(e) => setReqReason(e.target.value)} placeholder="Why do you need it?" className="w-full h-9 px-3 rounded-lg bg-surface-2 border border-border" />
                <button type="submit" className="rounded-[10px] bg-cobalt text-white px-4 py-2 font-bold">Request access</button>
                {profile.accessRequests && profile.accessRequests.length > 0 && (
                  <ul className="text-muted space-y-0.5">
                    {profile.accessRequests.map((ar) => (
                      <li key={ar.id}>
                        {ar.requestedRoleKey} — <strong>{ar.status}</strong> ({new Date(ar.createdAt).toLocaleDateString()})
                      </li>
                    ))}
                  </ul>
                )}
              </form>
            )}
          </div>
        </div>
      )}


      {/* SECURITY TAB */}
      {subTab === "security" && profile && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                callProfile({ action: "changePassword", currentPassword, newPassword }, "Password changed!").then((r) => {
                  if (r) {
                    setCurrentPassword("");
                    setNewPassword("");
                  }
                });
              }}
              className="rounded-[14px] border border-border bg-surface p-6 space-y-3"
            >
              <h3 className="font-display font-bold text-lg flex items-center gap-2"><KeyRound className="w-4 h-4 text-cobalt" /> Change Password</h3>
              <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 8 chars)" className="w-full h-10 px-3 rounded-lg bg-surface-2 border border-border" />
              <button type="submit" className="rounded-[10px] bg-cobalt text-white px-4 py-2 font-bold">Update Password</button>
            </form>

            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h3 className="font-display font-bold text-lg flex items-center gap-2"><Smartphone className="w-4 h-4 text-coral" /> Authenticator 2FA (TOTP)</h3>
              <p className="text-muted">Status: <strong className={profile.user.twoFaEnabled ? "text-success" : "text-warning"}>{profile.user.twoFaEnabled ? "Enabled" : "Not Enabled"}</strong></p>
              {profile.user.twoFaEnabled ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!window.confirm("Move 2FA to a new authenticator? Your old app and recovery codes stop working, and you must scan a new QR code right away.")) return;
                    const r = await callProfile({ action: "disable2fa", code: disableCode }, "Old authenticator removed. Set up the new one now.");
                    if (r?.redirect) {
                      router.push(r.redirect);
                      router.refresh();
                    }
                  }}
                  className="space-y-2"
                >
                  <p className="text-muted">To move to a new phone, confirm with a current code (or a recovery code).</p>
                  <div className="flex gap-2">
                    <input required value={disableCode} onChange={(e) => setDisableCode(e.target.value)} placeholder="Current 6-digit code" className="h-9 px-3 rounded bg-surface-2 border border-border" />
                    <button type="submit" className="rounded-lg bg-danger/10 text-danger px-4 py-2 font-bold">
                      Reset authenticator
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={async () => {
                      const d = await callProfile({ action: "setup2fa" }, "Scan QR in Google/Microsoft Authenticator");
                      if (d?.qrDataUrl) {
                        setQrUrl(d.qrDataUrl);
                        setManualKey(d.manualKey);
                      }
                    }}
                    className="rounded-lg bg-cobalt text-white px-4 py-2 font-bold"
                  >
                    Setup Authenticator App
                  </button>
                  {qrUrl && (
                    <div className="p-3 rounded-xl bg-surface-2 space-y-2">
                      <Image src={qrUrl} alt="2FA QR Code" width={144} height={144} unoptimized className="w-36 h-36 bg-white p-2 rounded-lg" />
                      <div className="font-mono text-[10px] break-all">Key: {manualKey}</div>
                      <div className="flex gap-2">
                        <input value={totpCode} onChange={(e) => setTotpCode(e.target.value)} placeholder="6-digit code" className="h-9 px-3 rounded bg-surface border border-border" />
                        <button
                          type="button"
                          onClick={() =>
                            callProfile({ action: "verify2fa", code: totpCode }, "2FA Enabled!").then((r) => {
                              if (r) {
                                setQrUrl(null);
                                if (r.recoveryCodes) setRecoveryCodes(r.recoveryCodes);
                              }
                            })
                          }
                          className="rounded bg-success text-white px-4 font-bold"
                        >
                          Verify &amp; Enable
                        </button>
                      </div>
                    </div>
                  )}
                  {recoveryCodes && (
                    <div className="p-3 rounded-xl bg-warning/10 border border-warning/30 space-y-2">
                      <div className="font-bold text-warning">Save Your 10 One-Time Recovery Codes (shown once):</div>
                      <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                        {recoveryCodes.map((c) => (
                          <div key={c} className="px-2 py-1 rounded bg-surface border border-border text-center">{c}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg flex items-center gap-2"><Laptop className="w-4 h-4 text-cobalt" /> Active Sessions ({profile.sessions.length})</h3>
                <button type="button" onClick={() => callProfile({ action: "logoutAll" }, "Logged out everywhere")} className="inline-flex items-center gap-1 text-danger font-bold hover:underline">
                  <LogOut className="w-3.5 h-3.5" /> Logout All Devices
                </button>
              </div>
              <div className="divide-y divide-border">
                {profile.sessions.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold">{s.deviceLabel || "Browser"} {s.tokenId === profile.currentTokenId && <span className="text-success">(Current)</span>}</div>
                      <div className="text-muted">IP: {s.ipAddress || "local"} · Active {new Date(s.lastActiveAt).toLocaleString()}</div>
                    </div>
                    {s.tokenId !== profile.currentTokenId && (
                      <button type="button" onClick={() => callProfile({ action: "revokeSession", sessionId: s.id }, "Session revoked")} className="text-danger font-bold hover:underline">Revoke</button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h3 className="font-display font-bold text-lg">Login History</h3>
              <div className="divide-y divide-border max-h-64 overflow-y-auto">
                {profile.loginHistory.map((h) => (
                  <div key={h.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <span className={`font-bold ${h.success ? "text-success" : "text-danger"}`}>{h.success ? "SUCCESS" : "FAILED"}</span>{" "}
                      <span>({h.reason})</span>
                      <div className="text-muted">IP: {h.ipAddress || "local"}</div>
                    </div>
                    <span className="text-muted">{new Date(h.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RBAC & USERS TAB */}
      {subTab === "rbac" && canManageUsers && usersData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={createAdminUser} className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h3 className="font-display font-bold text-lg flex items-center gap-2"><Plus className="w-4 h-4 text-cobalt" /> Create Admin Account</h3>
              <div className="grid grid-cols-2 gap-2">
                <input required value={newAdmin.name} onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })} placeholder="Full Name" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
                <input required type="email" value={newAdmin.email} onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })} placeholder="Email" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
                <input required type="password" minLength={8} value={newAdmin.password} onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })} placeholder="Initial Password" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
                <select value={newAdmin.role} onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })} className="h-9 px-2 rounded-lg bg-surface-2 border border-border">
                  {usersData.roles.map((r) => (
                    <option key={r.id} value={r.key}>{r.name}</option>
                  ))}
                </select>
                <input value={newAdmin.designation} onChange={(e) => setNewAdmin({ ...newAdmin, designation: e.target.value })} placeholder="Designation" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
                <input value={newAdmin.department} onChange={(e) => setNewAdmin({ ...newAdmin, department: e.target.value })} placeholder="Department" className="h-9 px-3 rounded-lg bg-surface-2 border border-border" />
              </div>
              <button type="submit" className="rounded-[10px] bg-cobalt text-white px-5 py-2 font-bold">Create Admin</button>
            </form>

            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h3 className="font-display font-bold text-lg flex items-center gap-2"><Users className="w-4 h-4 text-coral" /> Admin Accounts ({usersData.users.length})</h3>
              <div className="divide-y divide-border max-h-60 overflow-y-auto">
                {usersData.users.map((u) => (
                  <div key={u.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold">{u.name} <span className="text-muted font-normal">({u.email})</span></div>
                      <div className="text-muted">{u.designation || "Staff"} · 2FA: {u.twoFaEnabled ? "On" : "Off"}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select value={u.role} onChange={(e) => updateAdminUser(u.id, { role: e.target.value })} className="h-8 px-2 rounded bg-surface-2 border border-border">
                        {usersData.roles.map((r) => (
                          <option key={r.id} value={r.key}>{r.key}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => updateAdminUser(u.id, { status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })}
                        className={`px-2.5 py-1 rounded font-bold ${u.status === "ACTIVE" ? "bg-success/15 text-success" : "bg-danger/15 text-danger"}`}
                      >
                        {u.status}
                      </button>
                      {u.twoFaEnabled && (
                        <button
                          type="button"
                          onClick={() => {
                            const code = window.prompt("Enter YOUR 6-digit Super Admin TOTP code to reset this admin's 2FA:");
                            if (!code) return;
                            fetch("/api/admin/users", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ action: "reset2fa", targetUserId: u.id, adminTotpCode: code }),
                            }).then(async (r) => {
                              const d = await r.json();
                              if (r.ok) {
                                setMsg(`Reset 2FA for ${u.email}`);
                                loadUsers();
                              } else {
                                setErr(d.error || "2FA reset failed");
                              }
                            });
                          }}
                          className="px-2 py-1 rounded bg-warning/15 text-warning font-bold"
                        >
                          Reset 2FA
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Role Permission Matrix */}
          <div className="rounded-[14px] border border-border bg-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-lg">Role Permissions Matrix</h3>
              <select value={selectedRoleId} onChange={(e) => setSelectedRoleId(e.target.value)} className="h-9 px-3 rounded-lg bg-surface-2 border border-border font-bold">
                {usersData.roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name} ({r.permissionKeys.length} perms)</option>
                ))}
              </select>
            </div>
            {activeRole && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {usersData.permissions.map((p) => {
                  const checked = activeRole.permissionKeys.includes(p.key);
                  return (
                    <label key={p.id} className="flex items-start gap-2 p-2.5 rounded-lg bg-surface-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={activeRole.key === "SUPER_ADMIN"}
                        onChange={() => toggleRolePermission(activeRole.id, p.key, activeRole.permissionKeys)}
                        className="mt-0.5 accent-cobalt"
                      />
                      <div>
                        <div className="font-semibold">{p.label}</div>
                        <div className="font-mono text-[10px] text-muted">{p.key}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {usersData.accessRequests.length > 0 && (
            <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
              <h3 className="font-display font-bold text-lg">Access Requests</h3>
              {usersData.accessRequests.map((ar) => (
                <div key={ar.id} className="p-3 rounded-lg bg-surface-2 flex items-center justify-between">
                  <div>
                    <strong>{ar.user.name}</strong> requested <code>{ar.requestedRoleKey}</code> — {ar.reason} ({ar.status})
                  </div>
                  {ar.status === "PENDING" && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => patchUsers({ action: "reviewAccessRequest", requestId: ar.id, decision: "APPROVED" }, `Approved: ${ar.user.name} is now ${ar.requestedRoleKey}`)} className="text-success font-bold inline-flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Approve</button>
                      <button type="button" onClick={() => patchUsers({ action: "reviewAccessRequest", requestId: ar.id, decision: "REJECTED" }, "Request rejected")} className="text-danger font-bold inline-flex items-center gap-1"><XCircle className="w-4 h-4" /> Reject</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

