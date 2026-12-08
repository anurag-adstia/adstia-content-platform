import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "payload"."enum_pages_b_carrier_cards_card_grid" ADD VALUE 'auto' BEFORE '1';
  ALTER TYPE "payload"."enum___pages_v_b_carrier_cards_v_card_grid" ADD VALUE 'auto' BEFORE '1';`);
}

// Down: blocks set to Auto go back to empty (one column) first; 'auto' has no place in the old type.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_b_carrier_cards" ALTER COLUMN "card_grid" SET DATA TYPE text;
  UPDATE "payload"."pages_b_carrier_cards" SET "card_grid" = NULL WHERE "card_grid" = 'auto';
  DROP TYPE "payload"."enum_pages_b_carrier_cards_card_grid";
  CREATE TYPE "payload"."enum_pages_b_carrier_cards_card_grid" AS ENUM('1', '2', '3', '4');
  ALTER TABLE "payload"."pages_b_carrier_cards" ALTER COLUMN "card_grid" SET DATA TYPE "payload"."enum_pages_b_carrier_cards_card_grid" USING "card_grid"::"payload"."enum_pages_b_carrier_cards_card_grid";
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" ALTER COLUMN "card_grid" SET DATA TYPE text;
  UPDATE "payload"."__pages_v_b_carrier_cards_v" SET "card_grid" = NULL WHERE "card_grid" = 'auto';
  DROP TYPE "payload"."enum___pages_v_b_carrier_cards_v_card_grid";
  CREATE TYPE "payload"."enum___pages_v_b_carrier_cards_v_card_grid" AS ENUM('1', '2', '3', '4');
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" ALTER COLUMN "card_grid" SET DATA TYPE "payload"."enum___pages_v_b_carrier_cards_v_card_grid" USING "card_grid"::"payload"."enum___pages_v_b_carrier_cards_v_card_grid";`);
}
