import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_b_carrier_cards_card_grid" AS ENUM('1', '2', '3', '4');
  CREATE TYPE "payload"."enum_pages_b_carrier_cards_text_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum___pages_v_b_carrier_cards_v_card_grid" AS ENUM('1', '2', '3', '4');
  CREATE TYPE "payload"."enum___pages_v_b_carrier_cards_v_text_align" AS ENUM('left', 'center', 'right');
  ALTER TABLE "payload"."pages_b_carrier_cards" ADD COLUMN "card_grid" "payload"."enum_pages_b_carrier_cards_card_grid";
  ALTER TABLE "payload"."pages_b_carrier_cards" ADD COLUMN "text_align" "payload"."enum_pages_b_carrier_cards_text_align";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" ADD COLUMN "card_grid" "payload"."enum___pages_v_b_carrier_cards_v_card_grid";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" ADD COLUMN "text_align" "payload"."enum___pages_v_b_carrier_cards_v_text_align";`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_b_carrier_cards" DROP COLUMN "card_grid";
  ALTER TABLE "payload"."pages_b_carrier_cards" DROP COLUMN "text_align";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" DROP COLUMN "card_grid";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" DROP COLUMN "text_align";
  DROP TYPE "payload"."enum_pages_b_carrier_cards_card_grid";
  DROP TYPE "payload"."enum_pages_b_carrier_cards_text_align";
  DROP TYPE "payload"."enum___pages_v_b_carrier_cards_v_card_grid";
  DROP TYPE "payload"."enum___pages_v_b_carrier_cards_v_text_align";`);
}
