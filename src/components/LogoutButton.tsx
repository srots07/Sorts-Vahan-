"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
      className="rounded-[10px] border border-border px-4 py-2 text-xs font-bold hover:bg-surface-2"
    >
      Sign Out
    </button>
  );
}

