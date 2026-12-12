const ASSET_VERSION = process.env.NEXT_PUBLIC_ASSET_VERSION || '1'

/**
 * Appends a deployment-scoped version query string to static public assets
 * (such as logos and brand marks) so browsers/CDNs can cache them immutably
 * within a deployment and automatically fetch fresh assets on new deployments.
 */
export function assetUrl(path: string): string {
  return `${path}?v=${ASSET_VERSION}`
}
