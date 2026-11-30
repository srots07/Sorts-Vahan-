import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

/** An error that already knows its HTTP status (thrown by auth/permission guards and route handlers). */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/**
 * Turns anything a route handler throws into a JSON error with the right status:
 * auth → 401/403, missing record → 404, duplicate → 409, bad input → 400, everything else → 500
 * (500s are logged and get a generic message so database details never reach the browser).
 */
export function errorResponse(err: unknown, fallback = "Something went wrong. Please try again.") {
  if (err instanceof HttpError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2025") return NextResponse.json({ error: "Record not found (it may have been deleted)." }, { status: 404 });
    if (err.code === "P2002") return NextResponse.json({ error: "A record with the same unique value already exists." }, { status: 409 });
    if (err.code === "P2003") return NextResponse.json({ error: "A linked record is missing or still in use." }, { status: 400 });
    console.error("[api] prisma error", err.code, err.message);
    return NextResponse.json({ error: fallback }, { status: 500 });
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    return NextResponse.json({ error: "Invalid data for this record." }, { status: 400 });
  }
  if (err instanceof SyntaxError) {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const message = err instanceof Error ? err.message : "";
  // Legacy guards throw plain Errors with these prefixes.
  if (message.startsWith("Unauthorized")) return NextResponse.json({ error: message }, { status: 401 });
  if (message.startsWith("Forbidden")) return NextResponse.json({ error: message }, { status: 403 });
  console.error("[api] unexpected error", err);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
