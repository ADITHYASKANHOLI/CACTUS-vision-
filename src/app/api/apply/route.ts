import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";
import { z } from "zod";
import { CONTRIBUTION_AREAS } from "@/config/brand";
import { getSupabaseServerClient } from "@/lib/supabase";

const applicationSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name (at least 2 characters).").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  organisation: z
    .string()
    .trim()
    .min(2, "Please provide your college, university, or organisation.")
    .max(160),
  githubProfile: z
    .string()
    .trim()
    .max(200)
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => {
        if (!val) return true;
        return /^(https?:\/\/(www\.)?github\.com\/[A-Za-z0-9-]+|@?[A-Za-z0-9-]{1,39})$/i.test(
          val
        );
      },
      { message: "Enter a GitHub profile URL (https://github.com/username) or handle." }
    ),
  areaOfInterest: z.enum(CONTRIBUTION_AREAS, {
    errorMap: () => ({ message: "Please select an area of interest." }),
  }),
  previousExperience: z
    .string()
    .trim()
    .min(10, "Please describe your previous technical or project experience (min 10 characters).")
    .max(2000),
  introduction: z
    .string()
    .trim()
    .min(10, "Please share a short introduction (min 10 characters).")
    .max(2000),
  // Honeypot anti-spam field — must remain empty
  website: z.string().max(0).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Silent accept on spam honeypot trigger without saving
    if (typeof body?.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json(
        {
          ok: true,
          referenceId: randomUUID(),
          storage: "filtered",
          message: "Submission processed.",
        },
        { status: 200 }
      );
    }

    const parsed = applicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: "Validation failed. Please check the highlighted fields.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const referenceId = randomUUID();

    // Safe automated validation dry-run header (never inserts synthetic rows into production DB)
    if (request.headers.get("x-cactus-test-dry-run") === "1") {
      return NextResponse.json(
        {
          ok: true,
          referenceId,
          storage: "dry-run-verified",
          message: "Schema validation passed in safe test mode (database unchanged).",
        },
        { status: 201 }
      );
    }

    const ipRaw = request.headers.get("x-forwarded-for") || "local";
    const sourceIpHash = createHash("sha256").update(ipRaw).digest("hex").slice(0, 16);
    const userAgent = (request.headers.get("user-agent") || "").slice(0, 180);

    const { client, mode } = getSupabaseServerClient();

    if (client) {
      const insertRow = {
        full_name: data.fullName,
        email: data.email.toLowerCase(),
        organisation: data.organisation,
        github_profile: data.githubProfile ? data.githubProfile : null,
        area_of_interest: data.areaOfInterest,
        previous_experience: data.previousExperience,
        introduction: data.introduction,
        status: "received",
        ...(mode === "service_role"
          ? { source_ip_hash: sourceIpHash, user_agent: userAgent }
          : {}),
      };

      const { data: inserted, error } = await client
        .from("contributor_applications")
        .insert(insertRow)
        .select("id")
        .single();

      if (error) {
        console.error("Supabase contributor insert error:", error.message);
        return NextResponse.json(
          {
            ok: false,
            error:
              "Database rejected submission. Verify supabase/schema.sql has been applied, or email cactusvisionofficial@gmail.com.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          ok: true,
          referenceId: inserted?.id ?? referenceId,
          storage: "supabase",
          message: "Application stored securely in CACTUS VISION Supabase registry.",
        },
        { status: 201 }
      );
    }

    // Production without Supabase configured should surface clear configuration error rather than silently losing data
    if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
      // Allow local production preview (`next start` locally without VERCEL) to write local queue cleanly
      if (process.env.VERCEL === "1") {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Supabase environment variables are not configured on this deployment. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY or send your application directly to cactusvisionofficial@gmail.com.",
          },
          { status: 503 }
        );
      }
    }

    // Local development / self-hosted fallback queue (gitignored)
    const dataDir = path.join(process.cwd(), "data");
    const filePath = path.join(dataDir, "applications.local.json");
    await fs.mkdir(dataDir, { recursive: true });

    let existing: Array<Record<string, unknown>> = [];
    try {
      const raw = await fs.readFile(filePath, "utf8");
      existing = JSON.parse(raw);
      if (!Array.isArray(existing)) existing = [];
    } catch {
      existing = [];
    }

    existing.push({
      id: referenceId,
      full_name: data.fullName,
      email: data.email.toLowerCase(),
      organisation: data.organisation,
      github_profile: data.githubProfile || null,
      area_of_interest: data.areaOfInterest,
      previous_experience: data.previousExperience,
      introduction: data.introduction,
      status: "received",
      created_at: new Date().toISOString(),
    });

    await fs.writeFile(filePath, JSON.stringify(existing, null, 2), "utf8");

    return NextResponse.json(
      {
        ok: true,
        referenceId,
        storage: "local-dev-queue",
        message:
          "Application recorded in local queue (configure Supabase credentials in .env.local for cloud persistence).",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Malformed request payload.",
      },
      { status: 400 }
    );
  }
}
