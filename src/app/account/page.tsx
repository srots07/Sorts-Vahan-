import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LogoutButton } from "@/components/LogoutButton";

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account");

  const [reviews, alerts] = await Promise.all([
    prisma.review.findMany({
      where: { userId: session.userId },
      include: { model: { include: { brand: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.launchAlert.findMany({
      where: { OR: [{ userId: session.userId }, { email: session.email }] },
      include: { model: { include: { brand: true } } },
    }),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="rounded-[14px] border border-border bg-surface p-6 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase text-cobalt">{session.role}</span>
          <h1 className="font-display font-extrabold text-2xl mt-0.5">{session.name}</h1>
          <p className="text-xs text-muted">{session.email}</p>
        </div>
        <div className="flex items-center gap-2">
          {session.role !== "USER" && (
            <Link href="/admin" className="rounded-[10px] bg-cobalt text-white px-4 py-2 text-xs font-bold">
              Open Admin CMS
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>

      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
        <h2 className="font-display font-bold text-lg">My Launch Alerts ({alerts.length})</h2>
        {alerts.length === 0 ? (
          <p className="text-xs text-muted">No launch alerts set yet.</p>
        ) : (
          alerts.map((a) => (
            <div key={a.id} className="text-xs bg-surface-2 p-3 rounded-lg flex justify-between">
              <span className="font-semibold">{a.model.brand.name} {a.model.name}</span>
              <span className="text-muted">{a.channel}</span>
            </div>
          ))
        )}
      </div>

      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-3">
        <h2 className="font-display font-bold text-lg">My Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-muted">You haven&apos;t posted any vehicle reviews yet.</p>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="text-xs bg-surface-2 p-3 rounded-lg space-y-1">
              <div className="flex justify-between font-bold">
                <span>{r.model.brand.name} {r.model.name} — {r.title}</span>
                <span className="text-cobalt">{r.status}</span>
              </div>
              <p className="text-muted">{r.body}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

