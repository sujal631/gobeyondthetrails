import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

// Add-only on purpose: the generated version rebuilt the settings table, and
// dropping it inside a transaction cascades into the stats and trip steps.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`settings\` ADD \`about_hero_id\` integer REFERENCES media(id) ON UPDATE no action ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`settings_about_hero_idx\` ON \`settings\` (\`about_hero_id\`);`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`work_hero_id\` integer REFERENCES media(id) ON UPDATE no action ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`settings_work_hero_idx\` ON \`settings\` (\`work_hero_id\`);`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`journal_hero_id\` integer REFERENCES media(id) ON UPDATE no action ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`settings_journal_hero_idx\` ON \`settings\` (\`journal_hero_id\`);`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`trips_hero_id\` integer REFERENCES media(id) ON UPDATE no action ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`settings_trips_hero_idx\` ON \`settings\` (\`trips_hero_id\`);`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`destinations_hero_id\` integer REFERENCES media(id) ON UPDATE no action ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`settings_destinations_hero_idx\` ON \`settings\` (\`destinations_hero_id\`);`)
  await db.run(sql`ALTER TABLE \`settings\` ADD \`signoff_image_id\` integer REFERENCES media(id) ON UPDATE no action ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`settings_signoff_image_idx\` ON \`settings\` (\`signoff_image_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX \`settings_about_hero_idx\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`about_hero_id\`;`)
  await db.run(sql`DROP INDEX \`settings_work_hero_idx\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`work_hero_id\`;`)
  await db.run(sql`DROP INDEX \`settings_journal_hero_idx\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`journal_hero_id\`;`)
  await db.run(sql`DROP INDEX \`settings_trips_hero_idx\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`trips_hero_id\`;`)
  await db.run(sql`DROP INDEX \`settings_destinations_hero_idx\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`destinations_hero_id\`;`)
  await db.run(sql`DROP INDEX \`settings_signoff_image_idx\`;`)
  await db.run(sql`ALTER TABLE \`settings\` DROP COLUMN \`signoff_image_id\`;`)
}
