// Migrates the database and seeds demo data. Used by `npm run db:setup` and on server start.
import { existsSync } from "node:fs"
import { resolve } from "node:path"
import { migrate } from "drizzle-orm/libsql/migrator"
import type { Db } from "./db.js"
import { seed } from "./seed.js"

function resolveMigrationsFolder(): string {
  const candidates = [
    resolve(import.meta.dirname, "../../drizzle"),
    resolve(process.cwd(), "apps/api/drizzle"),
    resolve(process.cwd(), "drizzle"),
  ]
  return candidates.find((dir) => existsSync(resolve(dir, "meta/_journal.json"))) ?? "./drizzle"
}

export async function setupDatabase(db: Db) {
  await migrate(db, { migrationsFolder: resolveMigrationsFolder() })
  const seeded = await seed(db)
  console.log(seeded ? "Database migrated and seeded" : "Database migrated (seed data already present)")
}

