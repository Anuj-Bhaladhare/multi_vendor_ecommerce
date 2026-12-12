import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "@/generated/prisma/client";

export { toPlain, type Plain } from "./plain";

// ---------------------------------------------------------------------------
// Soft delete (CLAUDE.md §12.6). Reads on these models get `deletedAt: null` unless the caller
// sets `deletedAt` in `where` explicitly (e.g. `{ deletedAt: { not: null } }` for a trash view).
// Only top-level reads are filtered — nested `include`/`select` relations are not; add
// `where: { deletedAt: null }` there yourself.
// ---------------------------------------------------------------------------
type ModelsWithDeletedAt = {
  [M in Prisma.ModelName]: "deletedAt" extends keyof Prisma.TypeMap["model"][M]["payload"]["scalars"] ? M : never;
}[Prisma.ModelName];

const SOFT_DELETE_MODEL_LIST = [
  "User",
  "Store",
  "Category",
  "Brand",
  "Product",
  "ProductVariant",
  "Address",
  "SavedPaymentMethod",
  "DeliveryPartner",
  "Coupon",
  "ProductReview",
  "ReviewReply",
] as const satisfies readonly ModelsWithDeletedAt[];

// Compile-time guard: fails if a model gains a deletedAt column and isn't listed above.
type UnlistedSoftDeleteModels = Exclude<ModelsWithDeletedAt, (typeof SOFT_DELETE_MODEL_LIST)[number]>;
const softDeleteListIsComplete: [UnlistedSoftDeleteModels] extends [never] ? true : UnlistedSoftDeleteModels = true;
void softDeleteListIsComplete;

export type SoftDeleteModel = (typeof SOFT_DELETE_MODEL_LIST)[number];
export const SOFT_DELETE_MODELS: ReadonlySet<string> = new Set<string>(SOFT_DELETE_MODEL_LIST);

const FILTERED_OPERATIONS = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "aggregate",
  "groupBy",
]);

function withNotDeleted(where: unknown): Record<string, unknown> {
  const base = (where ?? {}) as Record<string, unknown>;
  return "deletedAt" in base ? base : { ...base, deletedAt: null };
}

interface SoftDeleteContext {
  $name: string;
  update(args: { where: unknown; data: { deletedAt: Date } }): Promise<unknown>;
}

const softDeleteExtension = Prisma.defineExtension({
  name: "soft-delete",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        if (model && SOFT_DELETE_MODELS.has(model) && FILTERED_OPERATIONS.has(operation)) {
          const current = (args ?? {}) as { where?: unknown };
          return query({ ...current, where: withNotDeleted(current.where) } as typeof args);
        }
        return query(args);
      },
    },
  },
  model: {
    $allModels: {
      /** Sets deletedAt = now(). Only for models with a deletedAt column; hard deletes are for the account-deletion job. */
      async softDelete<T>(
        this: T,
        where: Prisma.Args<T, "update">["where"],
      ): Promise<Prisma.Result<T, { where: Prisma.Args<T, "update">["where"] }, "update">> {
        const ctx = Prisma.getExtensionContext(this) as unknown as SoftDeleteContext;
        if (!SOFT_DELETE_MODELS.has(ctx.$name)) {
          throw new Error(`${ctx.$name} has no deletedAt column; it can't be soft-deleted.`);
        }
        return (await ctx.update({ where, data: { deletedAt: new Date() } })) as Prisma.Result<
          T,
          { where: Prisma.Args<T, "update">["where"] },
          "update"
        >;
      },
    },
  },
});

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL must be set before starting the application.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) }).$extends(softDeleteExtension);
}

export type DbClient = ReturnType<typeof createPrismaClient>;
/** Interactive-transaction client, as passed to `db.$transaction(async (tx) => …)`. */
export type Tx = Omit<DbClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;

const globalForPrisma = globalThis as unknown as { prisma?: DbClient };

// Cached on globalThis in development so HMR doesn't open a new pool on every reload.
export const db: DbClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
