"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, ImagePlus, Info, Plus, Trash2, X } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EMPTY_PRODUCT_FORM, UNITS, VARIANT_NAMES, validateProductForm, type ProductFormErrors, type ProductFormValues } from "../product-form";
import type { SaveProductResult } from "../vendor-actions";

export interface ProductFormProps {
  initial?: ProductFormValues;
  productId?: string;
  categories: { slug: string; name: string; types: string[] }[];
  brands: string[];
  skuPrefix: string;
  action: (values: ProductFormValues, id?: string) => Promise<SaveProductResult>;
  submitLabel: string;
  doneHref: string;
  /** Shown above the actions, e.g. how review works. */
  notice?: ReactNode;
}

/** Shared add/edit product form (vendor and admin). */
export function ProductForm({ initial = EMPTY_PRODUCT_FORM, productId, categories, brands, skuPrefix, action, submitLabel, doneHref, notice }: ProductFormProps) {
  const router = useRouter();
  const [v, setV] = useState<ProductFormValues>(initial);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [tag, setTag] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) => {
    setV((s) => ({ ...s, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const cat = categories.find((c) => c.slug === v.categorySlug);
  const physical = v.productType === "Physical";
  const unitCents = Math.round(Number(v.unitPrice || 0) * 100);
  const discCents = v.discountType === "Percent" ? Math.round((unitCents * Number(v.discount || 0)) / 100) : Math.round(Number(v.discount || 0) * 100);

  const submit = () => {
    const local = validateProductForm(v, categories);
    setErrors(local.errors);
    if (!local.input) {
      setFormError("Some fields need attention.");
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setFormError(null);
    start(async () => {
      const r = await action(v, productId);
      if (!r.ok) {
        setErrors(r.errors ?? {});
        setFormError(r.message);
        return;
      }
      toast(r.message, { tone: "success" });
      router.push(doneHref);
    });
  };

  const err = (k: keyof ProductFormValues) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `f-${k}-error` : undefined });

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex flex-col gap-6">
      {formError && <Alert title={formError}>{Object.values(errors).filter(Boolean).length ? "Check the fields marked in red below." : "Nothing was saved. Try again in a moment."}</Alert>}

      <Card>
        <CardHeader title="Basic setup" />
        <div className="grid grid-cols-1 gap-5 @min-[1000px]/main:grid-cols-[minmax(0,1fr)_260px]">
          <div className="flex flex-col gap-5">
            <Field label="Product name" htmlFor="f-name" required error={errors.name} counter={`${v.name.length}/120`}>
              <Input id="f-name" value={v.name} maxLength={120} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Hand-thrown Stoneware Mug, 12 oz" {...err("name")} />
            </Field>
            <Field label="Description" htmlFor="f-description" required error={errors.description}>
              <Textarea id="f-description" rows={8} value={v.description} onChange={(e) => set("description", e.target.value)} placeholder="What is it, what’s it made of, and why will someone love it?" {...err("description")} />
            </Field>
          </div>
          <UploadUnavailable label="Thumbnail" hint="JPG or PNG, 1:1, up to 2 MB" />
        </div>
      </Card>

      <Card>
        <CardHeader title="General setup" />
        <div className="grid grid-cols-1 gap-5 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-3">
          <Field label="Product type" htmlFor="f-productType" required>
            <Select id="f-productType" value={v.productType} onChange={(e) => set("productType", e.target.value as ProductFormValues["productType"])}>
              <option value="Physical">Physical</option>
              <option value="Digital">Digital</option>
            </Select>
          </Field>
          <Field label="Category" htmlFor="f-categorySlug" required error={errors.categorySlug}>
            <Select id="f-categorySlug" value={v.categorySlug} onChange={(e) => { set("categorySlug", e.target.value); set("kind", ""); }} {...err("categorySlug")}>
              <option value="">Select category</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Sub category" htmlFor="f-kind" error={errors.kind}>
            <Select id="f-kind" value={v.kind} disabled={!cat} onChange={(e) => set("kind", e.target.value)} {...err("kind")}>
              <option value="">{cat ? "Select sub category" : "Choose a category first"}</option>
              {cat?.types.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Brand" htmlFor="f-brand">
            <Input id="f-brand" list="brand-options" value={v.brand} onChange={(e) => set("brand", e.target.value)} placeholder="Unbranded" />
            <datalist id="brand-options">{brands.map((b) => <option key={b} value={b} />)}</datalist>
          </Field>
          <Field
            label="Product SKU"
            htmlFor="f-sku"
            required
            error={errors.sku}
            hint="Your own stock code. Must be unique within your store."
            labelAside={<button type="button" onClick={() => set("sku", `${skuPrefix}-${Date.now().toString(36).slice(-5).toUpperCase()}`)} className="text-[13px] font-semibold text-primary hover:underline">Generate code</button>}
          >
            <Input id="f-sku" value={v.sku} onChange={(e) => set("sku", e.target.value)} placeholder="e.g. MF-MUG-012" {...err("sku")} />
          </Field>
          {physical ? (
            <Field label="Unit" htmlFor="f-unit">
              <Select id="f-unit" value={v.unit} onChange={(e) => set("unit", e.target.value)}>{UNITS.map((u) => <option key={u}>{u}</option>)}</Select>
            </Field>
          ) : (
            <Field label="Delivery type" htmlFor="f-deliveryType" hint="Ready product downloads instantly. After sale means you send the file once it’s made.">
              <Select id="f-deliveryType" value={v.deliveryType} onChange={(e) => set("deliveryType", e.target.value as ProductFormValues["deliveryType"])}>
                <option>Ready product</option>
                <option>After sale</option>
              </Select>
            </Field>
          )}
          <Field label="Search tags" htmlFor="f-tags" hint="Words shoppers might search for. Press Enter after each tag." className="@min-[640px]/main:col-span-2 @min-[1000px]/main:col-span-3">
            <div className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-[var(--radius-sm)] bg-surface px-2.5 py-1.5 ring-field focus-within:ring-field-focus">
              {v.tags.map((t) => (
                <span key={t} className="inline-flex h-7 items-center gap-1 rounded-full bg-surface-sunken pr-1 pl-2.5 text-[13px] font-medium">
                  {t}
                  <button type="button" aria-label={`Remove tag ${t}`} onClick={() => set("tags", v.tags.filter((x) => x !== t))} className="flex size-5 items-center justify-center rounded-full hover:bg-neutral-200"><X className="size-3" aria-hidden /></button>
                </span>
              ))}
              <input
                id="f-tags"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === ",") && tag.trim()) {
                    e.preventDefault();
                    if (!v.tags.includes(tag.trim().toLowerCase()) && v.tags.length < 20) set("tags", [...v.tags, tag.trim().toLowerCase()]);
                    setTag("");
                  } else if (e.key === "Backspace" && !tag && v.tags.length) set("tags", v.tags.slice(0, -1));
                }}
                placeholder={v.tags.length ? "" : "Type a tag and press Enter"}
                className="h-8 min-w-[160px] flex-1 bg-transparent text-[14px] outline-none"
              />
            </div>
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Pricing & others" />
        <div className="grid grid-cols-1 gap-5 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-3">
          <Field label="Unit price ($)" htmlFor="f-unitPrice" required error={errors.unitPrice} hint="Price before discounts. Stoa’s fee is taken at payout.">
            <Input id="f-unitPrice" type="number" inputMode="decimal" min="0" step="0.01" value={v.unitPrice} onChange={(e) => set("unitPrice", e.target.value)} placeholder="0.00" {...err("unitPrice")} />
          </Field>
          <Field label="Minimum order qty" htmlFor="f-minQty" error={errors.minQty} hint="Smallest quantity a shopper can buy at once.">
            <Input id="f-minQty" type="number" min="1" step="1" value={v.minQty} onChange={(e) => set("minQty", e.target.value)} {...err("minQty")} />
          </Field>
          {physical && (
            <Field label="Current stock qty" htmlFor="f-stock" required error={errors.stock} hint="Shoppers see it as sold out at 0.">
              <Input id="f-stock" type="number" min="0" step="1" value={v.stock} onChange={(e) => set("stock", e.target.value)} placeholder="0" {...err("stock")} />
            </Field>
          )}
          <Field label="Discount amount" htmlFor="f-discount" error={errors.discount} hint={discCents > 0 && discCents < unitCents ? `Shoppers pay ${money(unitCents - discCents)} (shown with ${money(unitCents)} struck through).` : "Shown as a strike-through price on product cards."}>
            <div className="flex gap-2">
              <Input id="f-discount" type="number" min="0" step="0.01" value={v.discount} onChange={(e) => set("discount", e.target.value)} {...err("discount")} />
              <Select aria-label="Discount type" value={v.discountType} onChange={(e) => set("discountType", e.target.value as ProductFormValues["discountType"])} wrapperClassName="w-[140px] shrink-0">
                <option value="Flat">Flat ($)</option>
                <option value="Percent">Percent (%)</option>
              </Select>
            </div>
          </Field>
          {physical && (
            <>
              <Field label="Shipping cost ($)" htmlFor="f-shippingCost" error={errors.shippingCost}>
                <Input id="f-shippingCost" type="number" min="0" step="0.01" value={v.shippingCost} onChange={(e) => set("shippingCost", e.target.value)} placeholder="0.00" {...err("shippingCost")} />
              </Field>
              <div className="flex flex-col gap-2">
                <span className="text-[14px] font-semibold">Multiply shipping by quantity</span>
                <div className="flex h-[46px] items-center justify-between gap-3 rounded-[var(--radius-sm)] bg-surface-muted px-3.5">
                  <span className="text-[13.5px] text-fg-muted">{v.multiplyShipping ? "Charged per item" : "Charged once per order"}</span>
                  <Switch label="Multiply shipping by quantity" checked={v.multiplyShipping} onChange={(e) => set("multiplyShipping", e.target.checked)} />
                </div>
              </div>
            </>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Product variations" actions={<Switch label="Enable variations" checked={v.variationsOn} onChange={(e) => { set("variationsOn", e.target.checked); if (e.target.checked && !v.variants.length) set("variants", [{ name: "Color", values: "" }]); }} />} />
        {v.variationsOn ? (
          <div className="flex flex-col gap-3">
            {v.variants.map((row, i) => (
              <div key={i} className="grid grid-cols-1 items-end gap-3 @min-[640px]/main:grid-cols-[180px_minmax(0,1fr)_auto]">
                <Field label="Option" htmlFor={`f-vn-${i}`}>
                  <Select id={`f-vn-${i}`} value={row.name} onChange={(e) => set("variants", v.variants.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}>
                    {VARIANT_NAMES.map((n) => <option key={n}>{n}</option>)}
                  </Select>
                </Field>
                <Field label="Values (comma separated)" htmlFor={`f-vv-${i}`}>
                  <Input id={`f-vv-${i}`} value={row.values} onChange={(e) => set("variants", v.variants.map((x, j) => (j === i ? { ...x, values: e.target.value } : x)))} placeholder="e.g. Oat, Sage, Charcoal" />
                </Field>
                <Button variant="ghost-muted" size="icon" aria-label={`Remove ${row.name} option`} onClick={() => set("variants", v.variants.filter((_, j) => j !== i))}><Trash2 className="size-4" aria-hidden /></Button>
              </div>
            ))}
            {errors.variants && <p id="f-variants-error" className="flex items-center gap-1.5 text-[13px] text-error-700"><CircleAlert className="size-4" aria-hidden />{errors.variants}</p>}
            {v.variants.length < VARIANT_NAMES.length && (
              <Button variant="soft" size="sm" className="self-start" onClick={() => set("variants", [...v.variants, { name: VARIANT_NAMES.find((n) => !v.variants.some((x) => x.name === n)) ?? "Style", values: "" }])}>
                <Plus className="size-4" aria-hidden />Add option
              </Button>
            )}
          </div>
        ) : (
          <p className="text-small text-fg-muted">Turn on to sell this product in options like color or size.</p>
        )}
      </Card>

      {!physical && (
        <Card>
          <CardHeader title="File upload" />
          <UploadUnavailable label="Downloadable file" hint="The file customers receive after paying. PDF, ZIP or MP4, up to 500 MB." wide />
        </Card>
      )}

      <Card>
        <CardHeader title="Additional images" />
        <UploadUnavailable label="Gallery images" hint="Up to 8 images, JPG or PNG." wide />
      </Card>

      <Card>
        <CardHeader title="Product video" />
        <Field label="YouTube embed link (optional)" htmlFor="f-videoUrl" error={errors.videoUrl}>
          <Input id="f-videoUrl" type="url" value={v.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} placeholder="https://www.youtube.com/embed/…" {...err("videoUrl")} />
        </Field>
      </Card>

      <Card>
        <CardHeader title="SEO" />
        <div className="grid grid-cols-1 gap-5">
          <Field label="Meta title" htmlFor="f-metaTitle" error={errors.metaTitle} counter={`${v.metaTitle.length}/60`} hint="Shown as the clickable headline in search results.">
            <Input id="f-metaTitle" value={v.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} placeholder="Defaults to the product name" {...err("metaTitle")} />
          </Field>
          <Field label="Meta description" htmlFor="f-metaDescription" error={errors.metaDescription} counter={`${v.metaDescription.length}/160`} hint="Shown under the headline in search results.">
            <Textarea id="f-metaDescription" rows={3} value={v.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} placeholder="A one-sentence pitch for search results" {...err("metaDescription")} />
          </Field>
        </div>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 bg-surface/95 px-4 py-4 shadow-[0_-1px_0_var(--border)] backdrop-blur @min-[640px]/main:-mx-8 @min-[640px]/main:px-8">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <label className="flex items-center gap-2.5 text-[14px] font-medium">
            <Switch label="Show in store" checked={v.publish} onChange={(e) => set("publish", e.target.checked)} />Show in store
          </label>
          {notice && <span className="flex items-center gap-1.5 text-[13px] text-fg-muted"><Info className="size-4 shrink-0" aria-hidden />{notice}</span>}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={pending} onClick={() => { setV(initial); setErrors({}); setFormError(null); }}>Reset</Button>
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
        </div>
      </div>
    </form>
  );
}

function UploadUnavailable({ label, hint, wide }: { label: string; hint: string; wide?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[14px] font-semibold">{label}</span>
      <div aria-disabled="true" className={cn("flex flex-col items-center justify-center gap-2 rounded-md bg-surface-muted p-6 text-center shadow-[inset_0_0_0_1.5px_var(--border-strong)]", wide ? "min-h-[140px]" : "aspect-square")}>
        <ImagePlus className="size-7 text-fg-subtle" aria-hidden />
        <span className="text-[13px] font-semibold text-fg-muted">Uploads aren’t available yet</span>
        <span className="max-w-[260px] text-[12.5px] text-pretty text-fg-subtle">File storage isn’t configured, so nothing can be uploaded. {hint}</span>
      </div>
    </div>
  );
}
