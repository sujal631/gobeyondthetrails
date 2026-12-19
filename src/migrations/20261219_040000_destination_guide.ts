import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

// Add-only (like the other hand-written migrations): the place guide, a rich-text
// column on destinations. Places have no drafts, so there is no versions table.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`destinations\` ADD \`guide\` text;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`destinations\` DROP COLUMN \`guide\`;`)
}
