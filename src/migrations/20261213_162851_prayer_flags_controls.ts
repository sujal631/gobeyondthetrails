import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`posts\` ADD \`prayer_flags\` text DEFAULT 'auto';`)
  await db.run(sql`ALTER TABLE \`_posts_v\` ADD \`version_prayer_flags\` text DEFAULT 'auto';`)
  await db.run(sql`ALTER TABLE \`trips\` ADD \`prayer_flags\` text DEFAULT 'auto';`)
  await db.run(sql`ALTER TABLE \`_trips_v\` ADD \`version_prayer_flags\` text DEFAULT 'auto';`)
  await db.run(sql`ALTER TABLE \`destinations\` ADD \`prayer_flags\` text DEFAULT 'auto';`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`prayer_flags_home_hero\` integer DEFAULT true;`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`prayer_flags_bands\` integer DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`posts\` DROP COLUMN \`prayer_flags\`;`)
  await db.run(sql`ALTER TABLE \`_posts_v\` DROP COLUMN \`version_prayer_flags\`;`)
  await db.run(sql`ALTER TABLE \`trips\` DROP COLUMN \`prayer_flags\`;`)
  await db.run(sql`ALTER TABLE \`_trips_v\` DROP COLUMN \`version_prayer_flags\`;`)
  await db.run(sql`ALTER TABLE \`destinations\` DROP COLUMN \`prayer_flags\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`prayer_flags_home_hero\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`prayer_flags_bands\`;`)
}
