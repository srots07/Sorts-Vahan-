import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { errorResponse } from "@/lib/http-error";
import { imageRef, videoRef } from "@/lib/validation";
import { slugify } from "@/lib/utils";

const KINDS = ["NEWS", "EXPERT_REVIEW", "VIDEO"] as const;
const STATUSES = ["DRAFT", "SCHEDULED", "PUBLISHED"] as const;
const DEFAULT_COVER = "/brand/article-default.svg";

const dateInput = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid publish date");

const ArticleSchema = z.object({
  kind: z.enum(KINDS),
  title: z.string().trim().min(5),
  summary: z.string().trim().min(10),
  bodyMDX: z.string().trim().min(15),
  coverUrl: imageRef.default(DEFAULT_COVER),
  videoUrl: videoRef.optional(),
  status: z.enum(STATUSES).default("PUBLISHED"),
  publishAt: dateInput.optional(),
});

const ArticleUpdateSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(KINDS).optional(),
  title: z.string().trim().min(5).optional(),
  summary: z.string().trim().min(10).optional(),
  bodyMDX: z.string().trim().min(15).optional(),
  coverUrl: imageRef.optional(),
  videoUrl: videoRef.nullable().optional(),
  status: z.enum(STATUSES).optional(),
  publishAt: dateInput.optional(),
});

const firstIssue = (e: z.ZodError) => {
  const i = e.issues[0];
  return i ? `${i.path.join(".") || "article"}: ${i.message}` : "Invalid input";
};

/** Articles are read through the cached catalogue (news list, home rails, search, article page). */
function refreshArticles(slug?: string) {
  revalidateCatalog("articles");
  revalidatePath("/news");
  revalidatePath("/");
  if (slug) revalidatePath(`/news/${slug}`);
}

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission("content.manage");
    const parsed = ArticleSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
    const d = parsed.data;
    const slug = `${slugify(d.title)}-${Date.now().toString().slice(-4)}`;

    const article = await prisma.article.create({
      data: {
        kind: d.kind,
        title: d.title,
        slug,
        summary: d.summary,
        bodyMDX: d.bodyMDX,
        coverUrl: d.coverUrl,
        videoUrl: d.videoUrl || null,
        authorId: session.userId,
        status: d.status,
        publishAt: d.publishAt ? new Date(d.publishAt) : new Date(),
        tags: [d.kind],
        modelIds: [],
        brandIds: [],
      },
    });

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "CREATE", entity: "Article", entityId: article.id, diff: { title: article.title, status: article.status } },
    });

    refreshArticles(article.slug);
    return NextResponse.json({ ok: true, article });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requirePermission("content.manage");
    const parsed = ArticleUpdateSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
    const { id, publishAt, videoUrl, ...rest } = parsed.data;

    const article = await prisma.article.update({
      where: { id },
      data: {
        ...rest,
        ...(videoUrl !== undefined ? { videoUrl: videoUrl || null } : {}),
        ...(publishAt ? { publishAt: new Date(publishAt) } : {}),
      },
    });

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "UPDATE", entity: "Article", entityId: article.id, diff: { title: article.title, status: article.status } },
    });

    refreshArticles(article.slug);
    return NextResponse.json({ ok: true, article });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requirePermission("content.manage");
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Article id required" }, { status: 400 });

    const deleted = await prisma.article.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "DELETE", entity: "Article", entityId: id },
    });

    refreshArticles(deleted.slug);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
