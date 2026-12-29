import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // Default Cloudflare Workers runtime config.
  // Optional: enable R2 incremental cache later by configuring `incrementalCache`.
});
