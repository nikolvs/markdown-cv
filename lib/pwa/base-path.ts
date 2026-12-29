/** Deployment base path (`""` at the root, `"/markdown-cv"` in production). */
export function getBasePath(): string {
  return process.env.NEXT_PUBLIC_BASE_PATH ?? "";
}
