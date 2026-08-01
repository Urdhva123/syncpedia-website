import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getCurriculumPdf } from "@/data/curricula";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function resolvePdfPath(file: string): string | null {
  const candidates = [
    path.join(process.cwd(), "content", "curricula", file),
    path.join(process.cwd(), "web", "content", "curricula", file),
    path.join(process.cwd(), "..", "content", "curricula", file),
    path.join(process.cwd(), "..", "web", "content", "curricula", file),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

type Props = { params: Promise<{ slug: string }> };

export async function GET(_req: NextRequest, { params }: Props) {
  const { slug } = await params;
  const meta = getCurriculumPdf(slug);
  if (!meta) {
    return NextResponse.json({ error: "Curriculum not found." }, { status: 404 });
  }

  const filePath = resolvePdfPath(meta.file);
  if (!filePath) {
    return NextResponse.json({ error: "Curriculum unavailable." }, { status: 404 });
  }

  const bytes = await readFile(filePath);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="syncpedia-curriculum.pdf"',
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "same-origin",
    },
  });
}
