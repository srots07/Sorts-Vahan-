import { describe, expect, it } from "vitest";
import { checkJobAuth } from "../job-auth";
import { UPLOAD_TYPES, isContentPath, newContentPath } from "../storage";

const req = (auth?: string) => new Request("https://example.test/api/v1/jobs/x", { headers: auth ? { authorization: auth } : {} });
const CRON = "cron-secret-0123456789";
const JOB = "job-secret-0123456789";

describe("scheduled job auth (Vercel Cron + other schedulers)", () => {
  it("is disabled when no secret is configured", () => {
    expect(checkJobAuth(req(`Bearer ${CRON}`), [undefined, undefined])).toEqual({ status: 503, error: expect.stringMatching(/disabled/) });
  });

  it("accepts either secret, exactly", () => {
    expect(checkJobAuth(req(`Bearer ${CRON}`), [JOB, CRON])).toBeNull();
    expect(checkJobAuth(req(`Bearer ${JOB}`), [JOB, CRON])).toBeNull();
    expect(checkJobAuth(req(`Bearer ${CRON}`), [undefined, CRON])).toBeNull();
  });

  it("rejects missing, wrong or partial secrets", () => {
    expect(checkJobAuth(req(), [JOB, CRON])?.status).toBe(401);
    expect(checkJobAuth(req("Bearer nope"), [JOB, CRON])?.status).toBe(401);
    expect(checkJobAuth(req(`Bearer ${CRON.slice(0, -1)}`), [JOB, CRON])?.status).toBe(401);
    expect(checkJobAuth(req(CRON), [JOB, undefined])?.status).toBe(401);
  });
});

describe("direct upload paths", () => {
  it("issues unguessable paths under content/ with the declared type's extension", () => {
    const p = newContentPath("My Car (front).PNG", UPLOAD_TYPES["image/png"].ext);
    expect(p).toMatch(/^content\/[0-9a-f-]{36}-My-Car--front-\.png$/);
    expect(isContentPath(p)).toBe(true);
    expect(newContentPath("x.html", UPLOAD_TYPES["video/mp4"].ext)).toMatch(/-x\.mp4$/);
  });

  it("only accepts paths the server could have issued", () => {
    expect(isContentPath("content/../avatars/x.png")).toBe(false);
    expect(isContentPath("avatars/123.png")).toBe(false);
    expect(isContentPath("content/not-a-uuid-file.png")).toBe(false);
    expect(isContentPath("content/123e4567-e89b-12d3-a456-426614174000-page.html")).toBe(false);
    expect(isContentPath(42)).toBe(false);
  });

  it("allows only image and video types", () => {
    expect(Object.keys(UPLOAD_TYPES).every((t) => t.startsWith("image/") || t.startsWith("video/"))).toBe(true);
    expect(UPLOAD_TYPES["text/html"]).toBeUndefined();
  });
});
