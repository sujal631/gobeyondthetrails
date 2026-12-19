import * as migration_20261213_041925_initial from './20261213_041925_initial';
import * as migration_20261213_053910_socials_and_limits from './20261213_053910_socials_and_limits';
import * as migration_20261213_061417_trip_steps from './20261213_061417_trip_steps';
import * as migration_20261213_062328_destination_pins from './20261213_062328_destination_pins';
import * as migration_20261213_064019_page_text from './20261213_064019_page_text';
import * as migration_20261213_103621_footer_text from './20261213_103621_footer_text';
import * as migration_20261213_104749_remove_newsletter_sections from './20261213_104749_remove_newsletter_sections';
import * as migration_20261213_104750_newsletter_nudge_text from './20261213_104750_newsletter_nudge_text';
import * as migration_20261213_162851_prayer_flags_controls from './20261213_162851_prayer_flags_controls';
import * as migration_20261213_190450_spacing_controls from './20261213_190450_spacing_controls';
import * as migration_20261213_192932_photo_zoom from './20261213_192932_photo_zoom';
import * as migration_20261213_205426_page_covers from './20261213_205426_page_covers';
import * as migration_20261214_015102_section_order from './20261214_015102_section_order';
import * as migration_20261214_052610_storage_key from './20261214_052610_storage_key';
import * as migration_20261215_000455_phone_framing from './20261215_000455_phone_framing';
import * as migration_20261215_043457_profile_photo_and_visits from './20261215_043457_profile_photo_and_visits';
import * as migration_20261215_045314_hide_places from './20261215_045314_hide_places';
import * as migration_20261215_045902_visit_gaps from './20261215_045902_visit_gaps';
import * as migration_20261215_050524_profile_photo_position from './20261215_050524_profile_photo_position';
import * as migration_20261219_040000_destination_guide from './20261219_040000_destination_guide';

export const migrations = [
  {
    up: migration_20261213_041925_initial.up,
    down: migration_20261213_041925_initial.down,
    name: '20261213_041925_initial',
  },
  {
    up: migration_20261213_053910_socials_and_limits.up,
    down: migration_20261213_053910_socials_and_limits.down,
    name: '20261213_053910_socials_and_limits',
  },
  {
    up: migration_20261213_061417_trip_steps.up,
    down: migration_20261213_061417_trip_steps.down,
    name: '20261213_061417_trip_steps',
  },
  {
    up: migration_20261213_062328_destination_pins.up,
    down: migration_20261213_062328_destination_pins.down,
    name: '20261213_062328_destination_pins',
  },
  {
    up: migration_20261213_064019_page_text.up,
    down: migration_20261213_064019_page_text.down,
    name: '20261213_064019_page_text',
  },
  {
    up: migration_20261213_103621_footer_text.up,
    down: migration_20261213_103621_footer_text.down,
    name: '20261213_103621_footer_text',
  },
  {
    up: migration_20261213_104749_remove_newsletter_sections.up,
    down: migration_20261213_104749_remove_newsletter_sections.down,
    name: '20261213_104749_remove_newsletter_sections',
  },
  {
    up: migration_20261213_104750_newsletter_nudge_text.up,
    down: migration_20261213_104750_newsletter_nudge_text.down,
    name: '20261213_104750_newsletter_nudge_text',
  },
  {
    up: migration_20261213_162851_prayer_flags_controls.up,
    down: migration_20261213_162851_prayer_flags_controls.down,
    name: '20261213_162851_prayer_flags_controls',
  },
  {
    up: migration_20261213_190450_spacing_controls.up,
    down: migration_20261213_190450_spacing_controls.down,
    name: '20261213_190450_spacing_controls',
  },
  {
    up: migration_20261213_192932_photo_zoom.up,
    down: migration_20261213_192932_photo_zoom.down,
    name: '20261213_192932_photo_zoom',
  },
  {
    up: migration_20261213_205426_page_covers.up,
    down: migration_20261213_205426_page_covers.down,
    name: '20261213_205426_page_covers',
  },
  {
    up: migration_20261214_015102_section_order.up,
    down: migration_20261214_015102_section_order.down,
    name: '20261214_015102_section_order',
  },
  {
    up: migration_20261214_052610_storage_key.up,
    down: migration_20261214_052610_storage_key.down,
    name: '20261214_052610_storage_key',
  },
  {
    up: migration_20261215_000455_phone_framing.up,
    down: migration_20261215_000455_phone_framing.down,
    name: '20261215_000455_phone_framing',
  },
  {
    up: migration_20261215_043457_profile_photo_and_visits.up,
    down: migration_20261215_043457_profile_photo_and_visits.down,
    name: '20261215_043457_profile_photo_and_visits',
  },
  {
    up: migration_20261215_045314_hide_places.up,
    down: migration_20261215_045314_hide_places.down,
    name: '20261215_045314_hide_places',
  },
  {
    up: migration_20261215_045902_visit_gaps.up,
    down: migration_20261215_045902_visit_gaps.down,
    name: '20261215_045902_visit_gaps',
  },
  {
    up: migration_20261215_050524_profile_photo_position.up,
    down: migration_20261215_050524_profile_photo_position.down,
    name: '20261215_050524_profile_photo_position'
  },
  {
    up: migration_20261219_040000_destination_guide.up,
    down: migration_20261219_040000_destination_guide.down,
    name: '20261219_040000_destination_guide',
  },
];
