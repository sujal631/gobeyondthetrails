import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`media\` ADD \`phone_x\` numeric;`)
  await db.run(sql`ALTER TABLE \`media\` ADD \`phone_y\` numeric;`)
  await db.run(sql`ALTER TABLE \`media\` ADD \`phone_zoom\` numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`media\` DROP COLUMN \`phone_x\`;`)
  await db.run(sql`ALTER TABLE \`media\` DROP COLUMN \`phone_y\`;`)
  await db.run(sql`ALTER TABLE \`media\` DROP COLUMN \`phone_zoom\`;`)
}
