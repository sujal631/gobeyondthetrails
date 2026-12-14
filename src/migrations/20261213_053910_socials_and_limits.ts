import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_settings\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`site_name\` text DEFAULT 'Beyond the Trails' NOT NULL,
  	\`author_name\` text DEFAULT 'Your Name',
  	\`tagline\` text DEFAULT 'Trekking notes from the Himalaya to the Andes',
  	\`contact_email\` text,
  	\`socials_instagram\` text,
  	\`socials_facebook\` text,
  	\`socials_youtube\` text,
  	\`socials_tiktok\` text,
  	\`socials_pinterest\` text,
  	\`socials_strava\` text,
  	\`socials_komoot\` text,
  	\`socials_x\` text,
  	\`hero_headline\` text DEFAULT 'Walk further than the map.',
  	\`hero_sub\` text DEFAULT 'Honest trek guides and small-group trips through the mountains I grew up in and the ones I fell for.',
  	\`hero_note\` text DEFAULT 'boots on?',
  	\`hero_image_id\` integer,
  	\`hero_video_url\` text,
  	\`portrait_id\` integer,
  	\`about_short\` text,
  	\`manifesto\` text,
  	\`about_story\` text,
  	\`voice_profile\` text,
  	\`writing_rules\` text,
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`hero_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`portrait_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  // Copy only the columns the old table has; the new social links start empty.
  await db.run(sql`INSERT INTO \`__new_settings\`("id", "site_name", "author_name", "tagline", "contact_email", "socials_instagram", "socials_tiktok", "socials_youtube", "socials_pinterest", "hero_headline", "hero_sub", "hero_note", "hero_image_id", "hero_video_url", "portrait_id", "about_short", "manifesto", "about_story", "voice_profile", "writing_rules", "updated_at", "created_at") SELECT "id", "site_name", "author_name", "tagline", "contact_email", "socials_instagram", "socials_tiktok", "socials_youtube", "socials_pinterest", "hero_headline", "hero_sub", "hero_note", "hero_image_id", "hero_video_url", "portrait_id", "about_short", "manifesto", "about_story", "voice_profile", "writing_rules", "updated_at", "created_at" FROM \`settings\`;`)
  await db.run(sql`DROP TABLE \`settings\`;`)
  await db.run(sql`ALTER TABLE \`__new_settings\` RENAME TO \`settings\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`settings_hero_image_idx\` ON \`settings\` (\`hero_image_id\`);`)
  await db.run(sql`CREATE INDEX \`settings_portrait_idx\` ON \`settings\` (\`portrait_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_settings\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`site_name\` text DEFAULT 'Two Ranges' NOT NULL,
  	\`author_name\` text DEFAULT 'Your Name',
  	\`tagline\` text DEFAULT 'Trekking notes from the Himalaya to the Andes',
  	\`contact_email\` text,
  	\`socials_instagram\` text,
  	\`socials_tiktok\` text,
  	\`socials_youtube\` text,
  	\`socials_pinterest\` text,
  	\`hero_headline\` text DEFAULT 'Walk further than the map.',
  	\`hero_sub\` text DEFAULT 'Honest trek guides and small-group trips through the mountains I grew up in and the ones I fell for.',
  	\`hero_note\` text DEFAULT 'boots on?',
  	\`hero_image_id\` integer,
  	\`hero_video_url\` text,
  	\`portrait_id\` integer,
  	\`about_short\` text,
  	\`manifesto\` text,
  	\`about_story\` text,
  	\`voice_profile\` text,
  	\`writing_rules\` text,
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`hero_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`portrait_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_settings\`("id", "site_name", "author_name", "tagline", "contact_email", "socials_instagram", "socials_tiktok", "socials_youtube", "socials_pinterest", "hero_headline", "hero_sub", "hero_note", "hero_image_id", "hero_video_url", "portrait_id", "about_short", "manifesto", "about_story", "voice_profile", "writing_rules", "updated_at", "created_at") SELECT "id", "site_name", "author_name", "tagline", "contact_email", "socials_instagram", "socials_tiktok", "socials_youtube", "socials_pinterest", "hero_headline", "hero_sub", "hero_note", "hero_image_id", "hero_video_url", "portrait_id", "about_short", "manifesto", "about_story", "voice_profile", "writing_rules", "updated_at", "created_at" FROM \`settings\`;`)
  await db.run(sql`DROP TABLE \`settings\`;`)
  await db.run(sql`ALTER TABLE \`__new_settings\` RENAME TO \`settings\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`settings_hero_image_idx\` ON \`settings\` (\`hero_image_id\`);`)
  await db.run(sql`CREATE INDEX \`settings_portrait_idx\` ON \`settings\` (\`portrait_id\`);`)
}
