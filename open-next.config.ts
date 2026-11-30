import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default setup: no incremental cache backend. Pages that need freshness are rendered per request.
export default defineCloudflareConfig({});
