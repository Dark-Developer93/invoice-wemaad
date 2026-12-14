/**
 * Idempotent backfill: re-host companyLogoUrl / stampsUrl onto Vercel Blob.
 *
 * Default is dry-run (prints the plan only). Pass `--apply` to download,
 * rasterize (PNG/JPEG), upload to Blob, and update User rows.
 *
 * Usage:
 *   pnpm exec tsx scripts/rehost-branding-assets.ts
 *   pnpm exec tsx scripts/rehost-branding-assets.ts --apply
 *
 * Requires DATABASE_URL and (for --apply) BLOB_READ_WRITE_TOKEN.
 * Never touches PlanConfig. Do not run --apply against production without
 * an explicit ops decision.
 */

import prisma from "../lib/db";
import {
  planBrandingRehost,
  rehostBrandingSource,
  type RehostPlanRow,
} from "../lib/brandingAssets";

function parseArgs(argv: string[]) {
  const dryRun = !argv.includes("--apply");
  return { dryRun };
}

async function main() {
  const { dryRun } = parseArgs(process.argv.slice(2));

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { companyLogoUrl: { not: null } },
        { stampsUrl: { not: null } },
      ],
    },
    select: {
      id: true,
      email: true,
      companyLogoUrl: true,
      stampsUrl: true,
    },
  });

  const plan: RehostPlanRow[] = [];
  for (const user of users) {
    const logoPlan = planBrandingRehost({
      userId: user.id,
      field: "companyLogoUrl",
      current: user.companyLogoUrl,
    });
    if (logoPlan) plan.push(logoPlan);

    const stampPlan = planBrandingRehost({
      userId: user.id,
      field: "stampsUrl",
      current: user.stampsUrl,
    });
    if (stampPlan) plan.push(stampPlan);
  }

  const toRehost = plan.filter((p) => p.action === "rehost");
  const skippedOwned = plan.filter((p) => p.action === "skip_owned");
  const skippedUnsupported = plan.filter((p) => p.action === "skip_unsupported");

  console.log(
    JSON.stringify(
      {
        mode: dryRun ? "dry-run" : "apply",
        usersScanned: users.length,
        planCount: plan.length,
        toRehost: toRehost.length,
        skippedOwned: skippedOwned.length,
        skippedUnsupported: skippedUnsupported.length,
        plan,
      },
      null,
      2
    )
  );

  if (dryRun) {
    console.log(
      "\nDry-run only. Re-run with --apply to write Blob URLs (requires BLOB_READ_WRITE_TOKEN)."
    );
    return;
  }

  let updated = 0;
  let failed = 0;

  for (const row of toRehost) {
    const user = users.find((u) => u.id === row.userId);
    if (!user) continue;
    const source =
      row.field === "companyLogoUrl" ? user.companyLogoUrl : user.stampsUrl;
    if (!source) continue;

    try {
      const result = await rehostBrandingSource({
        userId: row.userId,
        kind: row.field === "companyLogoUrl" ? "logo" : "stamp",
        source,
        previousUrl: source,
      });
      if (!result.ok) {
        failed += 1;
        console.error(`FAIL ${row.userId} ${row.field}: ${result.error}`);
        continue;
      }
      if (result.skipped) continue;

      await prisma.user.update({
        where: { id: row.userId },
        data: { [row.field]: result.url },
      });
      updated += 1;
      console.log(`OK ${row.userId} ${row.field} → ${result.url}`);
    } catch (error) {
      failed += 1;
      console.error(`FAIL ${row.userId} ${row.field}:`, error);
    }
  }

  console.log(JSON.stringify({ updated, failed }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
