import { NextResponse } from "next/server";
import { buildStandaloneTableauHtml } from "@/lib/export/tableau-standalone";

export async function GET() {
  const html = await buildStandaloneTableauHtml();
  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
