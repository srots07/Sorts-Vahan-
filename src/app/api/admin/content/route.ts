import { NextRequest, NextResponse } from "next/server";
import { revalidateCatalog } from "@/lib/catalog";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import type { PublishStatus } from "@prisma/client";

const ArticleSchema = z.object({
  kind: z.enum(["NEWS", "EXPERT_REVIEW", "VIDEO"]),
  title: z.string().min(5),
  summary: z.string().min(10),
  bodyMDX: z.string().min(15),
  coverUrl: z.string().url(),
  videoUrl: z.string().optional(),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).default("PUBLISHED"),
  publishAt: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "EDITOR"]);
    const body = await req.json();
    const parsed = ArticleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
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
      data: {
        userId: session.userId,
        action: "CREATE",
        entity: "Article",
        entityId: article.id,
        diff: { title: article.title, status: article.status },
      },
    });

    revalidateCatalog("articles");
    revalidatePath("/news");
    revalidatePath("/");

    return NextResponse.json({ ok: true, article });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "EDITOR"]);
    const body = await req.json();
    const { id, title, summary, bodyMDX, status } = body;
    if (!id) return NextResponse.json({ error: "Article id required" }, { status: 400 });

    const article = await prisma.article.update({
      where: { id },
      data: {
        ...(typeof title === "string" ? { title } : {}),
        ...(typeof summary === "string" ? { summary } : {}),
        ...(typeof bodyMDX === "string" ? { bodyMDX } : {}),
        ...(typeof status === "string" ? { status: status as PublishStatus } : {}),
      },
    });

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "UPDATE", entity: "Article", entityId: article.id, diff: { title, status } },
    });

    revalidatePath("/news");
    revalidatePath("/");
    return NextResponse.json({ ok: true, article });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "EDITOR"]);
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Article id required" }, { status: 400 });

    await prisma.article.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "DELETE", entity: "Article", entityId: id },
    });

    revalidatePath("/news");
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

