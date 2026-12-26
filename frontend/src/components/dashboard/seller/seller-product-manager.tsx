"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { Category, Product } from "@/types";
import { createSellerProduct, updateSellerProduct } from "@/lib/api/dashboards";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { DashboardTable } from "@/components/dashboard/dashboard-table";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { NotificationBanner } from "@/components/feedback/notification-banner";

export function SellerProductManager({
  products,
  categories,
  onChanged,
}: {
  products: Product[];
  categories: Category[];
  onChanged: () => void;
}) {
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [description, setDescription] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await createSellerProduct({
        name,
        categoryId: categoryId || categories[0]?.id || "1",
        price,
        stock: Number(stock) || 0,
        description,
      });
      setName("");
      setPrice("");
      setStock("10");
      setDescription("");
      setImagePreview(null);
      onChanged();
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRestock = async (product: Product) => {
    await updateSellerProduct(product.slug, {
      stock: product.stock + 5,
      isAvailable: true,
    });
    onChanged();
  };

  return (
    <section aria-labelledby="seller-products-heading" className="space-y-4">
      <h2 id="seller-products-heading" className="text-base font-semibold">
        Product &amp; Inventory Management ({products.length})
      </h2>

      {error ? <NotificationBanner variant="error" title="Product action failed" message={error} /> : null}

      <form
        onSubmit={(e) => void handleCreate(e)}
        className="rounded-xl border border-border bg-surface p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
      >
        <FormField id="sp-name" label="Product Name" required className="lg:col-span-2">
          <Input id="sp-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <div className="space-y-1.5">
          <label htmlFor="sp-cat" className="block text-sm font-medium">Category</label>
          <select
            id="sp-cat"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <FormField id="sp-price" label="Price (ETB)" required>
          <Input id="sp-price" type="number" min="0.01" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />
        </FormField>
        <FormField id="sp-stock" label="Stock" required>
          <Input id="sp-stock" type="number" min="0" required value={stock} onChange={(e) => setStock(e.target.value)} />
        </FormField>
        <div className="flex items-end">
          <Button type="submit" isLoading={loading} className="w-full">
            Add Product
          </Button>
        </div>
        <FormField id="sp-desc" label="Description" className="sm:col-span-2 lg:col-span-4">
          <Input id="sp-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </FormField>
        <FormField id="sp-img" label="Product Image (Preview)" className="sm:col-span-2">
          <Input
            id="sp-img"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setImagePreview(file ? file.name : null);
            }}
          />
          {imagePreview ? <p className="text-[11px] text-muted-foreground">Selected: {imagePreview}</p> : null}
        </FormField>
      </form>

      <DashboardTable
        caption="Seller product inventory"
        rows={products}
        rowKey={(p) => p.id}
        emptyMessage="No products listed in your storefront yet."
        columns={[
          {
            key: "name",
            header: "Product",
            render: (p) => (
              <Link href={`/products/${p.slug}`} className="font-semibold text-primary hover:underline">
                {p.name}
              </Link>
            ),
          },
          {
            key: "price",
            header: "Price",
            render: (p) => formatMoney(p.price, p.currency),
          },
          {
            key: "stock",
            header: "Stock",
            render: (p) => (
              <Badge variant={p.stock <= 5 ? "accent" : "success"}>
                {p.stock} units
              </Badge>
            ),
          },
          {
            key: "actions",
            header: "Quick Restock",
            align: "right",
            render: (p) => (
              <Button variant="outline" size="sm" onClick={() => void handleQuickRestock(p)}>
                +5 Stock
              </Button>
            ),
          },
        ]}
      />
    </section>
  );
}
