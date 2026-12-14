import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`home_newsletter_title\`;`)
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`home_newsletter_body\`;`)
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`journal_band_note\`;`)
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`journal_band_title\`;`)
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`journal_band_body\`;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`copy\` ADD \`home_newsletter_title\` text DEFAULT 'Trip dates land in inboxes first.';`)
  await db.run(sql`ALTER TABLE \`copy\` ADD \`home_newsletter_body\` text DEFAULT 'New trips open to the list a week before anywhere else. Plus the route notes that don’t fit on Instagram.';`)
  await db.run(sql`ALTER TABLE \`copy\` ADD \`journal_band_note\` text DEFAULT 'never miss a route';`)
  await db.run(sql`ALTER TABLE \`copy\` ADD \`journal_band_title\` text DEFAULT 'The notes that don’t fit on Instagram.';`)
  await db.run(sql`ALTER TABLE \`copy\` ADD \`journal_band_body\` text DEFAULT 'New stories, route data and trip dates — about twice a month. No spam, leave anytime.';`)
}
