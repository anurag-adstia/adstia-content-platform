import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_b_small_card_grid_card_grid" AS ENUM('auto', '1', '2', '3', '4');
  CREATE TYPE "payload"."enum_pages_b_small_card_grid_gap" AS ENUM('small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_small_card_grid_items_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum_pages_b_carrier_cards_gap" AS ENUM('small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_carrier_cards_items_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum___pages_v_b_small_card_grid_v_card_grid" AS ENUM('auto', '1', '2', '3', '4');
  CREATE TYPE "payload"."enum___pages_v_b_small_card_grid_v_gap" AS ENUM('small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_small_card_grid_v_items_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum___pages_v_b_carrier_cards_v_gap" AS ENUM('small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_carrier_cards_v_items_align" AS ENUM('left', 'center', 'right');
  ALTER TABLE "payload"."pages_b_small_card_grid" ADD COLUMN "card_grid" "payload"."enum_pages_b_small_card_grid_card_grid";
  ALTER TABLE "payload"."pages_b_small_card_grid" ADD COLUMN "gap" "payload"."enum_pages_b_small_card_grid_gap";
  ALTER TABLE "payload"."pages_b_small_card_grid" ADD COLUMN "items_align" "payload"."enum_pages_b_small_card_grid_items_align";
  ALTER TABLE "payload"."pages_b_carrier_cards" ADD COLUMN "gap" "payload"."enum_pages_b_carrier_cards_gap";
  ALTER TABLE "payload"."pages_b_carrier_cards" ADD COLUMN "items_align" "payload"."enum_pages_b_carrier_cards_items_align";
  ALTER TABLE "payload"."__pages_v_b_small_card_grid_v" ADD COLUMN "card_grid" "payload"."enum___pages_v_b_small_card_grid_v_card_grid";
  ALTER TABLE "payload"."__pages_v_b_small_card_grid_v" ADD COLUMN "gap" "payload"."enum___pages_v_b_small_card_grid_v_gap";
  ALTER TABLE "payload"."__pages_v_b_small_card_grid_v" ADD COLUMN "items_align" "payload"."enum___pages_v_b_small_card_grid_v_items_align";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" ADD COLUMN "gap" "payload"."enum___pages_v_b_carrier_cards_v_gap";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" ADD COLUMN "items_align" "payload"."enum___pages_v_b_carrier_cards_v_items_align";`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_b_small_card_grid" DROP COLUMN "card_grid";
  ALTER TABLE "payload"."pages_b_small_card_grid" DROP COLUMN "gap";
  ALTER TABLE "payload"."pages_b_small_card_grid" DROP COLUMN "items_align";
  ALTER TABLE "payload"."pages_b_carrier_cards" DROP COLUMN "gap";
  ALTER TABLE "payload"."pages_b_carrier_cards" DROP COLUMN "items_align";
  ALTER TABLE "payload"."__pages_v_b_small_card_grid_v" DROP COLUMN "card_grid";
  ALTER TABLE "payload"."__pages_v_b_small_card_grid_v" DROP COLUMN "gap";
  ALTER TABLE "payload"."__pages_v_b_small_card_grid_v" DROP COLUMN "items_align";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" DROP COLUMN "gap";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" DROP COLUMN "items_align";
  DROP TYPE "payload"."enum_pages_b_small_card_grid_card_grid";
  DROP TYPE "payload"."enum_pages_b_small_card_grid_gap";
  DROP TYPE "payload"."enum_pages_b_small_card_grid_items_align";
  DROP TYPE "payload"."enum_pages_b_carrier_cards_gap";
  DROP TYPE "payload"."enum_pages_b_carrier_cards_items_align";
  DROP TYPE "payload"."enum___pages_v_b_small_card_grid_v_card_grid";
  DROP TYPE "payload"."enum___pages_v_b_small_card_grid_v_gap";
  DROP TYPE "payload"."enum___pages_v_b_small_card_grid_v_items_align";
  DROP TYPE "payload"."enum___pages_v_b_carrier_cards_v_gap";
  DROP TYPE "payload"."enum___pages_v_b_carrier_cards_v_items_align";`);
}
