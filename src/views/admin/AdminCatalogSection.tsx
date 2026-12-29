'use client';

import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { formatLkr, formatTyreSize } from '../../lib/domain';
import type { Brand, Category, InventoryTransaction, Product } from '../../types/index';

const PRESET_IMAGES = [
  { label: 'Car / Sedan Tyre', url: '/assets/images/tyre_car_sedan_1796804204247.jpg' },
  { label: 'SUV All-Terrain Tyre', url: '/assets/images/tyre_suv_allterrain_1796804206806.jpg' },
  { label: 'Motorcycle Sport Tyre', url: '/assets/images/tyre_motorcycle_sport_1796804226212.jpg' },
  { label: 'Commercial / Truck Tyre', url: '/assets/images/tyre_commercial_truck_1796804204946.jpg' },
];

export function AdminProductsPage() {
  const { authFetch } = useAuth();
  const { notify, refreshBootstrap } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const emptyForm = {
    name: '',
    model: '',
    sku: '',
    brandId: '',
    categoryId: '',
    description: '',
    regularPrice: 32000,
    discountPrice: '',
    stock: 10,
    lowStockThreshold: 5,
    available: true,
    featured: false,
    bestSeller: false,
    imageUrl: PRESET_IMAGES[0].url,
    width: 205,
    aspectRatio: 55,
    rimDiameter: 16,
    loadIndex: '91',
    speedRating: 'V',
    tyreType: 'Tubeless' as Product['spec']['tyreType'],
    vehicleCompatibility: 'Toyota Corolla, Honda Civic',
    seasonality: 'All-Season' as Product['spec']['seasonality'],
    warrantyMonths: 36,
  };
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    const res = await authFetch<{ products: Product[]; brands: Brand[]; categories: Category[] }>(
      '/api/admin/products'
    );
    setProducts(res.products);
    setBrands(res.brands);
    setCategories(res.categories);
    if (!form.brandId && res.brands[0] && res.categories[0]) {
      setForm((f) => ({ ...f, brandId: res.brands[0].id, categoryId: res.categories[0].id }));
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      brandId: brands[0]?.id || '',
      categoryId: categories[0]?.id || '',
    });
    setShowForm(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      model: p.model,
      sku: p.sku,
      brandId: p.brandId,
      categoryId: p.categoryId,
      description: p.description,
      regularPrice: p.regularPrice,
      discountPrice: p.discountPrice ? String(p.discountPrice) : '',
      stock: p.stock,
      lowStockThreshold: p.lowStockThreshold,
      available: p.available,
      featured: p.featured,
      bestSeller: p.bestSeller,
      imageUrl: p.images[0] || PRESET_IMAGES[0].url,
      width: p.spec.width,
      aspectRatio: p.spec.aspectRatio,
      rimDiameter: p.spec.rimDiameter,
      loadIndex: p.spec.loadIndex,
      speedRating: p.spec.speedRating,
      tyreType: p.spec.tyreType,
      vehicleCompatibility: p.spec.vehicleCompatibility,
      seasonality: p.spec.seasonality,
      warrantyMonths: p.spec.warrantyMonths,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      model: form.model,
      sku: form.sku,
      brandId: form.brandId,
      categoryId: form.categoryId,
      description: form.description,
      regularPrice: Number(form.regularPrice),
      discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
      stock: Number(form.stock),
      lowStockThreshold: Number(form.lowStockThreshold),
      available: form.available,
      featured: form.featured,
      bestSeller: form.bestSeller,
      imageUrl: form.imageUrl,
      spec: {
        width: Number(form.width),
        aspectRatio: Number(form.aspectRatio),
        rimDiameter: Number(form.rimDiameter),
        loadIndex: form.loadIndex,
        speedRating: form.speedRating,
        tyreType: form.tyreType,
        vehicleCompatibility: form.vehicleCompatibility,
        seasonality: form.seasonality,
        warrantyMonths: Number(form.warrantyMonths),
      },
    };
    try {
      if (editingId) {
        await authFetch(`/api/admin/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Product updated.', 'success');
      } else {
        await authFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('New tyre added to catalogue.', 'success');
      }
      setShowForm(false);
      await loadData();
      await refreshBootstrap();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      notify(`Deleted ${name}.`, 'info');
      await loadData();
      await refreshBootstrap();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brandName.toLowerCase().includes(q) ||
      formatTyreSize(p.spec).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
            Product Management
          </h1>
          <p className="text-sm text-[#6B6B6B]">
            Add, edit, price, and feature tyres across your storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4" />
          Add New Tyre
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white border border-[#292929] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929]">
              {editingId ? 'Edit Tyre Product' : 'Create New Tyre Product'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-[#6B6B6B] hover:text-[#292929]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Product Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4]"
            />
            <input
              type="text"
              required
              placeholder="Model"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4]"
            />
            <input
              type="text"
              required
              placeholder="SKU (e.g. BS-2055516)"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4] font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <select
              value={form.brandId}
              onChange={(e) => setForm({ ...form, brandId: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
            >
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
            >
              {PRESET_IMAGES.map((img) => (
                <option key={img.url} value={img.url}>
                  Image: {img.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div>
              <label className="block text-[11px] text-[#6B6B6B] mb-1">Regular LKR</label>
              <input
                type="number"
                required
                value={form.regularPrice}
                onChange={(e) => setForm({ ...form, regularPrice: Number(e.target.value) })}
                className="w-full px-2.5 py-2 text-sm border border-[#E5E4E4] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#6B6B6B] mb-1">Discount LKR</label>
              <input
                type="number"
                placeholder="Optional"
                value={form.discountPrice}
                onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                className="w-full px-2.5 py-2 text-sm border border-[#E5E4E4] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#6B6B6B] mb-1">Stock</label>
              <input
                type="number"
                required
                min={0}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                className="w-full px-2.5 py-2 text-sm border border-[#E5E4E4] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#6B6B6B] mb-1">Width</label>
              <input
                type="number"
                required
                value={form.width}
                onChange={(e) => setForm({ ...form, width: Number(e.target.value) })}
                className="w-full px-2.5 py-2 text-sm border border-[#E5E4E4] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#6B6B6B] mb-1">Aspect</label>
              <input
                type="number"
                required
                value={form.aspectRatio}
                onChange={(e) => setForm({ ...form, aspectRatio: Number(e.target.value) })}
                className="w-full px-2.5 py-2 text-sm border border-[#E5E4E4] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#6B6B6B] mb-1">Rim (R)</label>
              <input
                type="number"
                required
                value={form.rimDiameter}
                onChange={(e) => setForm({ ...form, rimDiameter: Number(e.target.value) })}
                className="w-full px-2.5 py-2 text-sm border border-[#E5E4E4] font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Load Index (e.g. 91)"
              value={form.loadIndex}
              onChange={(e) => setForm({ ...form, loadIndex: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4]"
            />
            <input
              type="text"
              required
              placeholder="Speed Rating (e.g. V)"
              value={form.speedRating}
              onChange={(e) => setForm({ ...form, speedRating: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4]"
            />
            <input
              type="text"
              required
              placeholder="Vehicle Compatibility"
              value={form.vehicleCompatibility}
              onChange={(e) => setForm({ ...form, vehicleCompatibility: e.target.value })}
              className="px-3 py-2 text-sm border border-[#E5E4E4]"
            />
          </div>

          <textarea
            rows={2}
            required
            placeholder="Product description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
          />

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) => setForm({ ...form, available: e.target.checked })}
                className="accent-[#E83339]"
              />
              Available for Sale
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#E83339]"
              />
              Feature on Homepage
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.bestSeller}
                onChange={(e) => setForm({ ...form, bestSeller: e.target.checked })}
                className="accent-[#E83339]"
              />
              Best Seller
            </label>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-xs font-semibold"
          >
            {editingId ? 'Save Product Changes' : 'Create Product'}
          </button>
        </form>
      )}

      <div className="bg-white border border-[#E5E4E4] p-4">
        <input
          type="search"
          placeholder="Search products by name, brand, SKU, or size..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md px-3.5 py-2 text-sm border border-[#E5E4E4] mb-4"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E4E4] text-[#6B6B6B]">
                <th className="py-2.5 pr-3">Product</th>
                <th className="py-2.5 pr-3">Size</th>
                <th className="py-2.5 pr-3">Brand / Category</th>
                <th className="py-2.5 pr-3 text-right">Price</th>
                <th className="py-2.5 pr-3 text-right">Stock</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E4E4]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#F7F7F7]">
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-[#292929]">{p.name}</p>
                    <p className="font-mono text-[#6B6B6B]">{p.sku}</p>
                  </td>
                  <td className="py-3 pr-3 font-mono font-semibold text-[#292929]">
                    {formatTyreSize(p.spec)}
                  </td>
                  <td className="py-3 pr-3 text-[#6B6B6B]">
                    {p.brandName} · {p.categoryName}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono font-semibold tabular-nums">
                    {formatLkr(p.discountPrice ?? p.regularPrice)}
                  </td>
                  <td
                    className={`py-3 pr-3 text-right font-mono font-bold tabular-nums ${
                      p.stock <= p.lowStockThreshold ? 'text-[#E83339]' : 'text-[#292929]'
                    }`}
                  >
                    {p.stock}
                  </td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="p-1.5 border border-[#E5E4E4] hover:border-[#292929] text-[#292929]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id, p.name)}
                      aria-label={`Delete ${p.name}`}
                      className="p-1.5 border border-[#E5E4E4] hover:border-[#E83339] text-[#E83339]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminBrandsPage() {
  const { authFetch } = useAuth();
  const { notify, refreshBootstrap } = useStore();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [description, setDescription] = useState('');

  const load = () => authFetch<{ brands: Brand[] }>('/api/admin/brands').then((r) => setBrands(r.brands));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await authFetch('/api/admin/brands', {
      method: 'POST',
      body: JSON.stringify({ name, country, description, visible: true, featured: true }),
    });
    setName('');
    setCountry('');
    setDescription('');
    notify('Brand added.', 'success');
    await load();
    await refreshBootstrap();
  };

  const toggleVisible = async (b: Brand) => {
    await authFetch(`/api/admin/brands/${b.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...b, visible: !b.visible }),
    });
    await load();
    await refreshBootstrap();
  };

  const remove = async (id: string) => {
    await authFetch(`/api/admin/brands/${id}`, { method: 'DELETE' });
    notify('Brand removed.', 'info');
    await load();
    await refreshBootstrap();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
        Brand Management
      </h1>
      <form onSubmit={handleAdd} className="bg-white border border-[#E5E4E4] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input
          type="text"
          required
          placeholder="Brand Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="px-3 py-2 text-sm border border-[#E5E4E4]"
        />
        <input
          type="text"
          required
          placeholder="Country"
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="px-3 py-2 text-sm border border-[#E5E4E4]"
        />
        <input
          type="text"
          required
          placeholder="Short description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="px-3 py-2 text-sm border border-[#E5E4E4]"
        />
        <button type="submit" className="px-4 py-2 bg-[#E83339] text-white text-xs font-semibold">
          Add Brand
        </button>
      </form>
      <div className="bg-white border border-[#E5E4E4] divide-y divide-[#E5E4E4]">
        {brands.map((b) => (
          <div key={b.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-bold text-sm text-[#292929]">
                {b.name} <span className="font-normal text-xs text-[#6B6B6B]">· {b.country}</span>
              </p>
              <p className="text-xs text-[#6B6B6B] mt-0.5">{b.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void toggleVisible(b)}
                className="px-3 py-1.5 text-xs font-semibold border border-[#E5E4E4] hover:border-[#292929]"
              >
                {b.visible ? 'Visible' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => void remove(b.id)}
                className="px-3 py-1.5 text-xs font-semibold text-[#E83339] border border-[#E5E4E4] hover:border-[#E83339]"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCategoriesPage() {
  const { authFetch } = useAuth();
  const { notify, refreshBootstrap } = useStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(PRESET_IMAGES[0].url);

  const load = () =>
    authFetch<{ categories: Category[] }>('/api/admin/categories').then((r) => setCategories(r.categories));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await authFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({
        name,
        description,
        imageUrl,
        visible: true,
        displayOrder: categories.length + 1,
      }),
    });
    setName('');
    setDescription('');
    notify('Category created.', 'success');
    await load();
    await refreshBootstrap();
  };

  const toggleVisible = async (c: Category) => {
    await authFetch(`/api/admin/categories/${c.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...c, visible: !c.visible }),
    });
    await load();
    await refreshBootstrap();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
        Category Management
      </h1>
      <form onSubmit={handleAdd} className="bg-white border border-[#E5E4E4] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input
          type="text"
          required
          placeholder="Category Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="px-3 py-2 text-sm border border-[#E5E4E4]"
        />
        <input
          type="text"
          required
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="px-3 py-2 text-sm border border-[#E5E4E4]"
        />
        <select
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          className="px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
        >
          {PRESET_IMAGES.map((img) => (
            <option key={img.url} value={img.url}>
              {img.label}
            </option>
          ))}
        </select>
        <button type="submit" className="px-4 py-2 bg-[#E83339] text-white text-xs font-semibold">
          Create Category
        </button>
      </form>

      <div className="bg-white border border-[#E5E4E4] divide-y divide-[#E5E4E4]">
        {categories.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="font-bold text-sm text-[#292929]">{c.name}</p>
              <p className="text-xs text-[#6B6B6B]">{c.description}</p>
            </div>
            <button
              type="button"
              onClick={() => void toggleVisible(c)}
              className={`px-3 py-1.5 text-xs font-semibold border ${
                c.visible
                  ? 'border-[#292929] text-[#292929]'
                  : 'border-[#E5E4E4] text-[#9E9A9A]'
              }`}
            >
              {c.visible ? 'Visible on Storefront' : 'Hidden'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminInventoryPage() {
  const { authFetch } = useAuth();
  const { notify, refreshBootstrap } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [delta, setDelta] = useState(10);
  const [reference, setReference] = useState('Supplier Restock');

  const load = async () => {
    const res = await authFetch<{ products: Product[]; transactions: InventoryTransaction[] }>(
      '/api/admin/inventory'
    );
    setProducts(res.products);
    setTransactions(res.transactions);
    if (!selectedProductId && res.products[0]) setSelectedProductId(res.products[0].id);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authFetch('/api/admin/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({
          productId: selectedProductId,
          delta: Number(delta),
          reason: Number(delta) > 0 ? 'RESTOCK' : 'MANUAL_ADJUSTMENT',
          reference,
        }),
      });
      notify('Inventory updated.', 'success');
      await load();
      await refreshBootstrap();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Stock adjustment failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
        Inventory & Stock Ledger
      </h1>

      <form onSubmit={handleAdjust} className="bg-white border border-[#E5E4E4] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-[#292929] mb-1">Tyre Product</label>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.stock} in stock)
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#292929] mb-1">
            Quantity Delta (+/-)
          </label>
          <input
            type="number"
            required
            value={delta}
            onChange={(e) => setDelta(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-[#E5E4E4] font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#292929] mb-1">Reference / Note</label>
          <input
            type="text"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
          />
        </div>
        <button type="submit" className="px-4 py-2.5 bg-[#E83339] text-white text-xs font-semibold">
          Apply Stock Change
        </button>
      </form>

      <div className="bg-white border border-[#E5E4E4] p-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929] mb-4">
          Recent Stock Transactions
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E4E4] text-[#6B6B6B]">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Reason</th>
                <th className="py-2 pr-3 text-right">Delta</th>
                <th className="py-2 pr-3 text-right">New Stock</th>
                <th className="py-2">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E4E4]">
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-2.5 pr-3 font-mono text-[#6B6B6B]">{tx.createdAt.slice(0, 10)}</td>
                  <td className="py-2.5 pr-3 font-semibold text-[#292929]">{tx.productName}</td>
                  <td className="py-2.5 pr-3 text-[#6B6B6B]">
                    {tx.reason.replace(/_/g, ' ')} {tx.reference ? `(${tx.reference})` : ''}
                  </td>
                  <td
                    className={`py-2.5 pr-3 text-right font-mono font-bold tabular-nums ${
                      tx.delta > 0 ? 'text-[#15803D]' : 'text-[#E83339]'
                    }`}
                  >
                    {tx.delta > 0 ? `+${tx.delta}` : tx.delta}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{tx.newStock}</td>
                  <td className="py-2.5 text-[#6B6B6B]">{tx.performedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
