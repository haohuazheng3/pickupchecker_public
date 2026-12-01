/**
 * Which deployment is live (components/site/VersionWatch.tsx asks). Vercel pins an open page's own requests to the
 * deployment it was loaded from (skew protection: Next.js sends the deployment id with them), so an app
 * left open on a phone keeps the old screens until it is reloaded. This plain fetch carries no id and is answered
 * by the live deployment: a different id means there is a newer version to load.
 * Static: written once per build, served from the CDN, no function call.
 */
export const dynamic = "force-static";

export function GET() {
  return Response.json({ id: process.env.VERCEL_DEPLOYMENT_ID ?? "" });
}
