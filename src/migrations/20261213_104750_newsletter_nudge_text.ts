import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`copy\` ADD \`journal_story_nudge_title\` text DEFAULT 'Enjoyed this one?';`)
  await db.run(sql`ALTER TABLE \`copy\` ADD \`journal_story_nudge_body\` text DEFAULT 'Get the next story and new trip dates by email — about twice a month.';`)
  await db.run(sql`ALTER TABLE \`copy\` ADD \`journal_story_nudge_button\` text DEFAULT 'Get the next one';`)
  await db.run(sql`ALTER TABLE \`copy\` ADD \`trips_dates_button\` text DEFAULT 'Get new dates first';`)
  await db.run(sql`ALTER TABLE \`copy\` ADD \`destinations_empty_button\` text DEFAULT 'Tell me when dates open';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`journal_story_nudge_title\`;`)
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`journal_story_nudge_body\`;`)
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`journal_story_nudge_button\`;`)
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`trips_dates_button\`;`)
  await db.run(sql`ALTER TABLE \`copy\` DROP COLUMN \`destinations_empty_button\`;`)
}
