import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(process.cwd(), "src");

function collectFiles(dir: string, exts = [".ts", ".tsx"]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      results.push(full);
    }
  }
  return results;
}

describe("Architecture Boundary Guards", () => {
  it("prevents presentation components and pages from importing Supabase SDK or localStorage directly", () => {
    const uiFiles = [
      ...collectFiles(path.join(ROOT, "components")),
      ...collectFiles(path.join(ROOT, "app")).filter(
        (f) => !f.includes(`${path.sep}api${path.sep}`)
      ),
    ];

    const violations: string[] = [];
    for (const file of uiFiles) {
      const content = fs.readFileSync(file, "utf-8");
      if (/from\s+["']@supabase\//.test(content)) {
        violations.push(`${path.relative(ROOT, file)}: imports @supabase/*`);
      }
      if (/\blocalStorage\.(getItem|setItem|removeItem|clear)\b/.test(content)) {
        violations.push(`${path.relative(ROOT, file)}: accesses localStorage directly`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps domain modules pure (no React, Next.js, or Supabase imports)", () => {
    const domainFiles = [
      ...collectFiles(path.join(ROOT, "modules")).filter((f) =>
        f.includes(`${path.sep}domain${path.sep}`)
      ),
      path.join(ROOT, "lib", "outfit-compatibility.ts"),
      path.join(ROOT, "lib", "size-advisor.ts"),
      path.join(ROOT, "lib", "stylist.ts"),
      path.join(ROOT, "lib", "outfit-share.ts"),
    ].filter((f) => fs.existsSync(f));

    const violations: string[] = [];
    for (const file of domainFiles) {
      const content = fs.readFileSync(file, "utf-8");
      if (/from\s+["'](react|next(\/.*)?|@supabase\/.*)["']/.test(content)) {
        violations.push(`${path.relative(ROOT, file)}: impure framework import`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("never exposes SUPABASE_SERVICE_ROLE_KEY in client components or NEXT_PUBLIC_ variables", () => {
    const allSrc = collectFiles(ROOT).filter(
      (f) => !f.includes(`${path.sep}__tests__${path.sep}`)
    );
    const violations: string[] = [];

    for (const file of allSrc) {
      const content = fs.readFileSync(file, "utf-8");
      if (content.includes("NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY")) {
        violations.push(`${path.relative(ROOT, file)}: exposes service role key via NEXT_PUBLIC_`);
      }
      const isClient =
        content.trimStart().startsWith('"use client"') ||
        content.trimStart().startsWith("'use client'");
      if (isClient && content.includes("SUPABASE_SERVICE_ROLE_KEY")) {
        violations.push(`${path.relative(ROOT, file)}: references service role key in client component`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("prevents API routes and Supabase repositories from falling back to DEV_PREVIEW_CATALOGUE", () => {
    const serverFiles = [
      ...collectFiles(path.join(ROOT, "app", "api")),
      path.join(
        ROOT,
        "modules",
        "catalogue",
        "repositories",
        "supabase-product-repository.ts"
      ),
    ].filter((f) => fs.existsSync(f));

    const violations: string[] = [];
    for (const file of serverFiles) {
      const content = fs.readFileSync(file, "utf-8");
      if (content.includes("DEV_PREVIEW_CATALOGUE")) {
        violations.push(
          `${path.relative(ROOT, file)}: imports or references DEV_PREVIEW_CATALOGUE`
        );
      }
    }

    expect(violations).toEqual([]);
  });

  it("enforces qualified table references in fit_feedback INSERT RLS (migration 0005)", () => {
    const migration = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "supabase",
        "migrations",
        "202612220005_security_and_analytics_fixes.sql"
      ),
      "utf-8"
    );
    expect(migration).toContain("oi.id = fit_feedback.order_item_id");
    expect(migration).toContain("oi.order_id = fit_feedback.order_id");
    expect(migration).toContain("oi.product_id = fit_feedback.product_id");
    expect(migration).toContain("oi.variant_id = fit_feedback.variant_id");
    expect(migration).toContain("idempotency_key");
    expect(migration).toContain("get_store_insights_detailed");
  });
});
