import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft, MessageSquareText, PackageX, Search, Star, Store, Video } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { PageSkeleton } from "@/components/data/TableSkeleton";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { requireAdmin } from "@/features/auth/session";
import { getProduct, getStore, listCategories, queueOf } from "@/features/catalog/api";
import { ModerationActions } from "@/features/catalog/components/ModerationActions";
import type { Product, ProductInput } from "@/features/catalog/types";
import { listSubOrders } from "@/features/orders/api";
import { listProductReviews } from "@/features/reviews/api";
import { fmtDate, fmtDateTime, money, num } from "@/lib/format";

export const metadata = { title: "Product details · Admin" };

const QUEUE_LABEL = { new: "New product requests", update: "Update requests", approved: "Approved products", denied: "Denied products" } as const;

export default function AdminProductDetailPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/products/[id]">["params"] }) {
  const [, { id }] = await Promise.all([requireAdmin(), params]);
  const p = await getProduct(id);
  if (!p) {
    return (
      <Card>
        <EmptyState icon={PackageX} title="This product no longer exists" description="The seller withdrew the request or it was deleted by another admin." action={<ButtonLink href="/admin/vendor-products" size="sm">Back to vendor products</ButtonLink>} />
      </Card>
    );
  }
  const [store, rows, reviews, categories] = await Promise.all([getStore(p.storeId), listSubOrders({ storeId: p.storeId }), listProductReviews(p.id), listCategories()]);
  const withItem = rows.filter((r) => r.items.some((it) => it.productId === p.id));
  const orderValue = withItem.reduce((a, r) => a + r.items.filter((it) => it.productId === p.id).reduce((x, it) => x + it.unitPrice * it.qty, 0), 0);
  const cat = categories.find((c) => c.slug === p.categorySlug);
  const queue = queueOf(p);
  const isInHouse = !!store?.isInHouse;
  const back = isInHouse ? { href: "/admin/products", label: "In-house products" } : { href: `/admin/vendor-products?status=${queue}`, label: QUEUE_LABEL[queue] };
  const statusLabel = p.approval === "Pending" && p.requestKind === "update" ? "Update pending" : p.approval;

  return (
    <>
      <Link href={back.href} className="inline-flex w-max items-center gap-1 text-[13.5px] font-semibold text-fg-muted hover:text-fg"><ChevronLeft className="size-4" aria-hidden />{back.label}</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="flex flex-wrap items-center gap-2 text-h2">Product details<StatusBadge status={statusLabel} tone={p.approval === "Approved" ? "success" : p.approval === "Denied" ? "error" : "warning"} /></h1>
          <p className="text-[14.5px] text-fg-muted">#{p.sku} · {p.requestKind === "update" && p.approval !== "Approved" ? "update submitted" : "submitted"} {fmtDateTime(p.updatedAt)} by {p.seller}</p>
        </div>
        <ModerationActions id={p.id} name={p.name} seller={p.seller} isPending={p.approval === "Pending"} isApproved={p.approval === "Approved" || p.requestKind === "update"} isPublished={p.isPublished} isFeatured={p.isFeatured} backHref={back.href} />
      </div>
      {p.approval === "Denied" && p.denyReason && <Alert title="Denied">{p.denyReason}</Alert>}
      {p.pendingUpdate && <ProposedChanges p={p} next={p.pendingUpdate} />}

      <div className="grid grid-cols-1 items-start gap-6 @min-[1000px]/main:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <div className="grid grid-cols-1 gap-6 @min-[640px]/main:grid-cols-[240px_minmax(0,1fr)]">
            <ProductImage label={p.imgLabel} ratio="1/1" className="rounded-md" />
            <div className="flex min-w-0 flex-col gap-3">
              <nav aria-label="Category" className="text-[13px] text-fg-muted">{cat?.name ?? p.categorySlug} › {p.kind}</nav>
              <span className="inline-flex items-center gap-1 text-[13px] text-fg-muted"><Star className="size-3.5 fill-current text-accent-500" aria-hidden />{p.rating.toFixed(1)} · {num(p.reviewCount)} reviews</span>
              <h2 className="text-h3">{p.name}</h2>
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="font-display text-price-lg font-semibold tabular-nums">{money(p.price)}</span>
                {p.compareAt && <s className="text-fg-subtle tabular-nums">{money(p.compareAt)}</s>}
                {p.shippingCost ? <span className="text-small text-fg-muted">+ {money(p.shippingCost)} shipping {p.multiplyShipping ? "per item" : "per order"}</span> : null}
              </p>
              <p className="text-[14px] whitespace-pre-line text-pretty">{p.description}</p>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-md bg-surface-muted p-4 text-[13.5px]">
                {([["Type", p.productType], ["SKU", p.sku], ["Brand", p.brand], ["Stock", p.stock === null ? "Digital" : num(p.stock)], ["Unit", p.unit ?? "pc"], ["Min. order", String(p.minQty ?? 1)], ...p.variants.map((v) => [v.name, v.values.join(", ")] as [string, string])] as [string, string][]).map(([k, v]) => (
                  <div key={k} className="min-w-0"><dt className="text-fg-muted">{k}</dt><dd className="truncate font-semibold">{v}</dd></div>
                ))}
              </dl>
              {p.tags?.length ? <div className="flex flex-wrap gap-1.5">{p.tags.map((t) => <Badge key={t}>{t}</Badge>)}</div> : null}
            </div>
          </div>
        </Card>
        <div className="flex flex-col gap-6">
          <Card>
            <div className="flex items-center gap-3">
              <Avatar name={p.seller} label={store?.initials} size={44} />
              <span className="flex min-w-0 flex-col"><span className="font-semibold">{p.seller}</span><span className="text-[12.5px] text-fg-muted">{num(store?.productCount ?? 0)} products · ★ {store?.rating.toFixed(1)} · seller since {store?.since}</span></span>
            </div>
            {store && store.status === "Active" && <ButtonLink href={`/stores/${store.slug}`} variant="secondary" size="sm" className="mt-4 w-full"><Store className="size-4" aria-hidden />Visit shop</ButtonLink>}
            <dl className="mt-4 grid grid-cols-2 gap-3 text-[13.5px]">
              <div className="rounded-md bg-surface-muted p-3"><dt className="text-fg-muted">Total orders</dt><dd className="font-display text-[20px] font-semibold tabular-nums">{withItem.length}</dd></div>
              <div className="rounded-md bg-surface-muted p-3"><dt className="text-fg-muted">Order value</dt><dd className="font-display text-[20px] font-semibold tabular-nums">{money(orderValue)}</dd></div>
            </dl>
          </Card>
          <Card>
            <CardHeader icon={Search} title="Product SEO & meta data" />
            <p className="text-[14px] font-semibold text-info-700">{p.metaTitle ?? `${p.name} | ${p.seller}`}</p>
            <p className="text-[13px] text-fg-muted">{p.metaDescription ?? p.description.slice(0, 160)}</p>
          </Card>
          <Card>
            <CardHeader icon={Video} title="Product video" />
            {p.videoUrl ? <a href={p.videoUrl} className="text-[13.5px] break-all text-primary hover:underline" rel="noopener noreferrer" target="_blank">{p.videoUrl}</a> : <p className="text-small text-fg-muted">No video added. The seller didn’t include a YouTube embed link.</p>}
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader icon={MessageSquareText} title="Reviews" count={reviews.length} actions={reviews.length ? <Link href="/admin/reviews" className="text-[13.5px] font-semibold text-primary hover:underline">Moderate reviews</Link> : undefined} />
        {reviews.length ? (
          <ul className="flex flex-col">
            {reviews.slice(0, 6).map((r) => (
              <li key={r.id} className="flex gap-3 py-3 divider-b last:shadow-none">
                <Avatar name={r.customerName} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[13.5px]"><b>{r.customerName}</b><span className="inline-flex items-center gap-0.5 tabular-nums"><Star className="size-3.5 fill-current text-accent-500" aria-hidden />{r.rating}</span><span className="text-fg-subtle">{fmtDate(r.date)}</span></p>
                  <p className="text-[13.5px] text-pretty text-fg-muted">{r.body}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={MessageSquareText} title="No reviews yet" description="Customers can review this product after their first delivered order." />
        )}
      </Card>
    </>
  );
}

function ProposedChanges({ p, next }: { p: Product; next: ProductInput }) {
  const fields: [string, string, string][] = [
    ["Name", p.name, next.name],
    ["Price", money(p.price), money(next.price)],
    ["Compare-at price", p.compareAt ? money(p.compareAt) : "—", next.compareAt ? money(next.compareAt) : "—"],
    ["Stock", p.stock === null ? "Digital" : String(p.stock), next.stock === null ? "Digital" : String(next.stock)],
    ["Category", `${p.categorySlug} › ${p.kind}`, `${next.categorySlug} › ${next.kind}`],
    ["Brand", p.brand, next.brand],
    ["SKU", p.sku, next.sku],
    ["Description", p.description, next.description],
  ];
  const changed = fields.filter(([, a, b]) => a !== b);
  return (
    <Card>
      <CardHeader title="Proposed changes" description="The live listing stays as it is until you approve this update." count={changed.length} />
      {changed.length ? (
        <div className="-mx-4 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[560px] text-[13.5px]">
            <thead><tr className="bg-surface-muted text-left text-caption tracking-[0.08em] text-fg-subtle uppercase"><th scope="col" className="px-4 py-2.5 sm:pl-6">Field</th><th scope="col" className="px-3 py-2.5">Live now</th><th scope="col" className="px-3 py-2.5 sm:pr-6">Proposed</th></tr></thead>
            <tbody>{changed.map(([k, a, b]) => <tr key={k} className="align-top shadow-[inset_0_-1px_0_var(--border)]"><th scope="row" className="px-4 py-3 text-left font-semibold sm:pl-6">{k}</th><td className="max-w-[320px] px-3 py-3 text-fg-muted line-through decoration-error-500/60">{a}</td><td className="max-w-[320px] px-3 py-3 font-medium sm:pr-6">{b}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="text-small text-fg-muted">Only details like tags, variations or SEO changed.</p>}
    </Card>
  );
}
