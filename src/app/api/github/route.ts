import { NextRequest, NextResponse } from "next/server";
import { fetchGitHubTelemetry } from "@/lib/github";

export const revalidate = 300;

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";
  const telemetry = await fetchGitHubTelemetry({ forceRefresh });
  return NextResponse.json(telemetry, {
    headers: {
      "Cache-Control": forceRefresh
        ? "no-store"
        : "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
