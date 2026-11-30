// Serverless entry point for Vercel Functions (/api/*).
// Migrates and seeds /tmp/app.db once per warm instance without starting a port listener or interval timer.
import type { IncomingMessage, ServerResponse } from "node:http"
import type { Express } from "express"
import { createApp } from "./app.js"
import { purgeExpiredAuditEvents } from "./audit/retention.js"
import { config } from "./config.js"
import { db } from "./persistence/db.js"
import { setupDatabase } from "./persistence/setup.js"

let appPromise: Promise<Express> | null = null

function getApp(): Promise<Express> {
  if (!appPromise) {
    appPromise = (async () => {
      await setupDatabase(db)
      await purgeExpiredAuditEvents(db, config.auditRetention)
      return createApp({
        db,
        sessionSecret: config.sessionSecret,
        secureCookies: config.secureCookies,
        trustProxyHops: config.trustProxyHops || 1,
        purchasingLeadTimeWeeks: config.purchasingLeadTimeWeeks,
        aiMode: config.aiMode,
      })
    })().catch((error) => {
      appPromise = null
      throw error
    })
  }
  return appPromise
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp()
  app(req, res)
}
