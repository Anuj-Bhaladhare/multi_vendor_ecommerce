-- Sequences (CLAUDE.md §12.5, doc §9). Idempotent.

-- Human order numbers start at #100000 (START WITH also survives `migrate reset`).
ALTER SEQUENCE "orders_order_number_seq" START WITH 100000 RESTART WITH 100000;

-- Support tickets: "TK-20418". Prisma schema mirrors this default with @default(dbgenerated(...)).
CREATE SEQUENCE IF NOT EXISTS "support_ticket_number_seq" START WITH 20000;
ALTER SEQUENCE "support_ticket_number_seq" OWNED BY "support_tickets"."ticket_number";
ALTER TABLE "support_tickets"
  ALTER COLUMN "ticket_number" SET DEFAULT ('TK-'::text || nextval('support_ticket_number_seq'::regclass));
