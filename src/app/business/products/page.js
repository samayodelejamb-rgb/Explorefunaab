"use client";

import { useState } from "react";
import { Package, Plus, X, Pencil, Trash2, UploadCloud, CheckCircle2 } from "lucide-react";
import { BusinessShell } from "@/components/business/business-shell";
import { PageHeader } from "@/components/page-header";
import { Photo } from "@/components/photo";
import { formatNaira, useBusinessPortal } from "@/lib/business-portal-context";
import { resolveBusinessImage, resolveProductImage } from "@/lib/media-utils";

const EMPTY_FORM = {
  name: "",
  category: "",
  priceNaira: "",
  stock: "",
  description: "",
  imageKey: "",
  imageUrl: "",
};

function ProductCatalogContent() {
  const { business, products, loading, error, createProduct, updateProduct, deleteProduct, uploadBusinessImage } =
    useBusinessPortal();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  function openAddForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    setFormError(null);
    setShowForm(true);
  }

  function openEditForm(product) {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      category: product.category || "",
      priceNaira: String(Math.round((product.price_kobo || 0) / 100)),
      stock: String(product.stock_quantity ?? 0),
      description: product.description || "",
      imageKey: product.image_key || "",
      imageUrl: product.image_url || "",
    });
    setSelectedFile(null);
    setFormError(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setSelectedFile(null);
    setFormError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const numericPrice = Number(form.priceNaira);
    if (!form.name.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setFormError("Please provide a product name and a valid price in Naira.");
      return;
    }

    setSaving(true);
    setFormError(null);
    setNotice(null);

    try {
      let imageKey = form.imageKey;
      if (selectedFile) {
        const uploaded = await uploadBusinessImage(selectedFile);
        imageKey = uploaded.key;
      }

      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        price_kobo: Math.round(numericPrice * 100),
        stock_quantity: Math.max(0, Math.round(Number(form.stock) || 0)),
        image_key: imageKey,
      };

      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        setNotice(`Updated "${updated.name}".`);
      } else {
        const created = await createProduct({ ...payload, is_available: true });
        setNotice(`Added "${created.name}" to your live catalog.`);
      }
      closeForm();
    } catch (err) {
      setFormError(err?.message || "Could not save product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleAvailability(product) {
    setBusyId(product.id);
    setFormError(null);
    setNotice(null);
    try {
      const updated = await updateProduct(product.id, { is_available: !product.is_available });
      setNotice(`"${updated.name}" is now ${updated.is_available ? "available" : "paused"} on Marketplace.`);
    } catch (err) {
      setFormError(err?.message || "Could not update availability.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id) {
    setBusyId(id);
    setFormError(null);
    setNotice(null);
    try {
      await deleteProduct(id);
      setConfirmDeleteId(null);
      setNotice("Product removed from catalog.");
    } catch (err) {
      setFormError(err?.message || "Could not remove product.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="p-4 lg:p-6">
      {notice && (
        <div role="status" aria-live="polite" className="mb-4 flex items-center gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}
      {(error || formError) && (
        <div role="alert" aria-live="assertive" className="mb-4 rounded-2xl bg-tagred-bg px-4 py-3 text-sm text-tagred-text">
          {formError || error}
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          {loading ? "Loading catalog…" : `${products.length} item${products.length === 1 ? "" : "s"}`}
        </p>
        <button
          type="button"
          onClick={() => (showForm ? closeForm() : openAddForm())}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Close Form" : "Add Product"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          aria-labelledby="product-form-heading"
          className="card mb-6 flex flex-col gap-4 p-5"
        >
          <h2 id="product-form-heading" className="font-display text-base font-semibold text-ink">
            {editingId ? "Edit Product" : "Add a New Product or Service"}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="prod-name" className="text-xs font-medium text-ink-soft">
                Product or service name <span aria-hidden="true">*</span>
              </label>
              <input
                id="prod-name"
                name="name"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Special Jollof & Chicken"
                className="min-h-12 rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-category" className="text-xs font-medium text-ink-soft">
                Menu group / category
              </label>
              <input
                id="prod-category"
                name="category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g. Mains, Drinks, Accessories"
                className="min-h-12 rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-price" className="text-xs font-medium text-ink-soft">
                Price (₦ Naira) <span aria-hidden="true">*</span>
              </label>
              <input
                id="prod-price"
                name="price_naira"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                required
                value={form.priceNaira}
                onChange={(e) => setForm((f) => ({ ...f, priceNaira: e.target.value }))}
                placeholder="2500"
                className="min-h-12 rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-stock" className="text-xs font-medium text-ink-soft">
                Available stock
              </label>
              <input
                id="prod-stock"
                name="stock_quantity"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={form.stock}
                onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                placeholder="20"
                className="min-h-12 rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="prod-description" className="text-xs font-medium text-ink-soft">
              Short description
            </label>
            <textarea
              id="prod-description"
              name="description"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Portion size, delivery notes, or options…"
              className="rounded-xl border border-line bg-bg px-3 py-2 text-base text-ink focus:border-brand-500 focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="prod-image" className="text-xs font-medium text-ink-soft">
              Product photo (optional, JPG/PNG/WebP up to 5 MB)
            </label>
            <label
              htmlFor="prod-image"
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line bg-bg/60 px-4 py-3 text-sm text-ink-soft transition hover:border-brand-400"
            >
              <UploadCloud className="h-5 w-5 shrink-0 text-brand-600" />
              <span className="truncate">
                {selectedFile
                  ? `Selected: ${selectedFile.name}`
                  : form.imageUrl
                    ? "Replace current photo"
                    : "Choose a product photo"}
              </span>
              <input
                id="prod-image"
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="flex min-h-12 items-center justify-center rounded-full bg-brand-600 px-6 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? "Saving…" : editingId ? "Save Changes" : "Save Product"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="flex min-h-12 items-center justify-center rounded-full border border-line px-5 py-2 text-sm font-medium text-ink-soft hover:border-brand-300"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
        {products.map((p) => (
          <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Photo
                src={resolveProductImage(p, resolveBusinessImage(business), business?.category)}
                alt={p.name}
                icon={Package}
                compact
                className="h-12 w-12 shrink-0 rounded-xl bg-brand-50"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                <p className="truncate text-xs text-ink-faint">
                  {p.category || "General"} · {p.stock_quantity} in stock
                </p>
                {p.description && <p className="mt-0.5 line-clamp-1 text-xs text-ink-soft">{p.description}</p>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <p className="mr-2 text-sm font-semibold text-ink">{formatNaira(p.price_kobo)}</p>

              <button
                type="button"
                disabled={busyId === p.id}
                onClick={() => handleToggleAvailability(p)}
                className={`min-h-10 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                  p.is_available
                    ? "bg-brand-50 text-brand-700 hover:bg-tagred-bg hover:text-tagred-text"
                    : "bg-tagred-bg text-tagred-text hover:bg-brand-50 hover:text-brand-700"
                }`}
              >
                {p.is_available ? "Available" : "Paused"}
              </button>

              <button
                type="button"
                onClick={() => openEditForm(p)}
                aria-label={`Edit ${p.name}`}
                className="flex min-h-10 items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>

              {confirmDeleteId === p.id ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => handleDelete(p.id)}
                    className="min-h-10 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="min-h-10 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(p.id)}
                  aria-label={`Remove ${p.name}`}
                  className="flex min-h-10 items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              )}
            </div>
          </div>
        ))}

        {!loading && products.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <Package className="h-8 w-8 text-ink-faint" />
            <p className="text-sm font-medium text-ink">No products in your catalog yet</p>
            <p className="max-w-xs text-xs text-ink-faint">
              Click &ldquo;Add Product&rdquo; above to list your meals, goods, or services for FUNAAB students.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BusinessProductsPage() {
  return (
    <BusinessShell>
      <PageHeader title="Products & Services" subtitle="Manage what students see in the Campus Marketplace" />
      <ProductCatalogContent />
    </BusinessShell>
  );
}
