/**
 * Which deployment is live (components/site/VersionWatch.tsx asks). Vercel pins an open page's own requests to the
 * deployment it was loaded from (skew protection: Next.js sends the deployment id with them), so an app
 * left open on a phone keeps the old screens until it is reloaded. This plain fetch carries no id and is answered
 * by the live deployment: a different id means there is a newer version to load.
 * Static: written once per build, served from the CDN, no function call.
 *
 * The id is the commit the build was made from (SITE_BUILD, next.config.ts), the same in a build made by GitHub
 * Actions and in one made by Vercel. Until 2026-12-02 it was VERCEL_DEPLOYMENT_ID, which a build made in Actions does
 * not have: this route answered {"id":""} and no open page ever learned of a new version.
 */
export const dynamic = "force-static";

export function GET() {
  return Response.json({ id: process.env.SITE_BUILD ?? "" });
}
