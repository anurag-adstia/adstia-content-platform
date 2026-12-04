import * as migration_20261204_163943_initial from './20261204_163943_initial';
import * as migration_20261204_164433_media_storage_fields from './20261204_164433_media_storage_fields';

export const migrations = [
  {
    up: migration_20261204_163943_initial.up,
    down: migration_20261204_163943_initial.down,
    name: '20261204_163943_initial',
  },
  {
    up: migration_20261204_164433_media_storage_fields.up,
    down: migration_20261204_164433_media_storage_fields.down,
    name: '20261204_164433_media_storage_fields'
  },
];
