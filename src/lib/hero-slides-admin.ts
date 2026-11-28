import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";

/** Roles allowed to manage home hero slides. */
export const HERO_EDITORS: UserRole[] = ["SUPER_ADMIN", "ADMIN"];

/** 400 response naming the first zod issue. */
export function zodError(error: { issues: Array<{ path: PropertyKey[]; message: string }> }) {
  const issue = error.issues[0];
  return NextResponse.json({ error: `${issue?.path.map(String).join(".") || "slide"}: ${issue?.message}` }, { status: 400 });
}
