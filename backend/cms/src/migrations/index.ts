import * as migration_20261206_061705_initial from './20261206_061705_initial';

export const migrations = [
  {
    up: migration_20261206_061705_initial.up,
    down: migration_20261206_061705_initial.down,
    name: '20261206_061705_initial'
  },
];
