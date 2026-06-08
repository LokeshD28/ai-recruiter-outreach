import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./lib/prisma";

async function main(): Promise<void> {
  // Verify the database connection before accepting traffic.
  await prisma.$connect();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(
      `🚀 API listening on http://localhost:${env.PORT}  (env: ${env.NODE_ENV})`,
    );
    if (!env.googleConfigured) {
      // eslint-disable-next-line no-console
      console.warn(
        "⚠️  Gmail integration disabled — set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable sending.",
      );
    }
  });

  const shutdown = async (signal: string) => {
    // eslint-disable-next-line no-console
    console.log(`\n${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("❌ Failed to start server:", err);
  process.exit(1);
});
