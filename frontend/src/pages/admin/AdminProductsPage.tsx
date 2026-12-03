import React, { useEffect, useState } from 'react';
import { Edit2, Plus, PowerOff, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingBlock, Modal } from '@/components/ui/Feedback';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { api, extractErrorMessage } from '@/lib/api';
import type { ApiResponse, Product, ProductCategory, ProductItemType } from '@/types/api';

export const AdminProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Product form
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');
  const [itemType, setItemType] = useState<ProductItemType>('PRODUCT');
  const [imageUrl, setImageUrl] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('');
  const [requiresSerial, setRequiresSerial] = useState(false);
  const [active, setActive] = useState(true);

  const loadData = async () => {
    try {
      const [pRes, cRes] = await Promise.all([
        api.get<ApiResponse<Product[]>>('/api/admin/products'),
        api.get<ApiResponse<ProductCategory[]>>('/api/admin/product-categories'),
      ]);
      setProducts(pRes.data.data || []);
      setCategories(cRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openNewProduct = () => {
    setEditingProduct(null);
    setCategoryId(categories[0]?.id || '');
    setName('');
    setModelNumber('');
    setSku('');
    setDescription('');
    setItemType('PRODUCT');
    setImageUrl('');
    setWarrantyMonths('');
    setRequiresSerial(false);
    setActive(true);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setCategoryId(p.categoryId);
    setName(p.name);
    setModelNumber(p.modelNumber || '');
    setSku(p.sku || '');
    setDescription(p.description || '');
    setItemType(p.itemType);
    setImageUrl(p.imageUrl || '');
    setWarrantyMonths(p.defaultWarrantyMonths != null ? String(p.defaultWarrantyMonths) : '');
    setRequiresSerial(p.requiresSerialNumber);
    setActive(p.active);
    setProductModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload = {
      categoryId,
      name,
      modelNumber: modelNumber || null,
      sku: sku || null,
      description: description || null,
      itemType,
      imageUrl: imageUrl || null,
      defaultWarrantyMonths: warrantyMonths !== '' ? Number(warrantyMonths) : null,
      requiresSerialNumber: requiresSerial,
      active,
    };
    try {
      if (editingProduct) {
        await api.put(`/api/admin/products/${editingProduct.id}`, payload);
      } else {
        await api.post('/api/admin/products', payload);
      }
      setProductModalOpen(false);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const uploadProductImage = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api.post<ApiResponse<{ imageUrl: string }>>('/api/admin/products/upload-image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setImageUrl(res.data.data.imageUrl);
  };

  if (loading) return <LoadingBlock label="Loading product catalogue..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Product & Service Catalogue</h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage products, service items, categories, serial requirements, and warranty durations dynamically.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCatModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Category
          </Button>
          <Button variant="accent" onClick={openNewProduct}>
            <Plus className="h-4 w-4" /> Add Product / Service
          </Button>
        </div>
      </div>

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">{error}</div>}

      <Card>
        <CardHeader><CardTitle>All Products & Services ({products.length})</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b">
                <tr>
                  <th className="py-3 pr-3">Name</th>
                  <th className="py-3 pr-3">Category</th>
                  <th className="py-3 pr-3">Type</th>
                  <th className="py-3 pr-3">Model</th>
                  <th className="py-3 pr-3">Warranty</th>
                  <th className="py-3 pr-3">Serial Req.</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 font-semibold text-slate-900">{p.name}</td>
                    <td className="py-3 pr-3 text-slate-600">{p.categoryName}</td>
                    <td className="py-3 pr-3">{p.itemType}</td>
                    <td className="py-3 pr-3 text-slate-500">{p.modelNumber || '—'}</td>
                    <td className="py-3 pr-3">{p.defaultWarrantyMonths != null ? `${p.defaultWarrantyMonths} mo` : 'Per invoice'}</td>
                    <td className="py-3 pr-3">{p.requiresSerialNumber ? 'Yes' : 'No'}</td>
                    <td className="py-3 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${p.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                        {p.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <Button size="sm" variant="outline" onClick={() => openEditProduct(p)}>
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </Button>
                      {p.active && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await api.delete(`/api/admin/products/${p.id}`);
                            await loadData();
                          }}
                        >
                          <PowerOff className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Product Modal */}
      <Modal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        title={editingProduct ? 'Edit Product / Service' : 'Add Product / Service'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={saveProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Category *</Label>
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Item Type *</Label>
              <Select value={itemType} onChange={(e) => setItemType(e.target.value as ProductItemType)}>
                <option value="PRODUCT">Product</option>
                <option value="SERVICE">Service Item</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Name *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <Label>Model Number</Label>
              <Input value={modelNumber} onChange={(e) => setModelNumber(e.target.value)} />
            </div>
            <div>
              <Label>SKU</Label>
              <Input value={sku} onChange={(e) => setSku(e.target.value)} />
            </div>
            <div>
              <Label>Default Warranty (Months, optional)</Label>
              <Input type="number" min={0} value={warrantyMonths} onChange={(e) => setWarrantyMonths(e.target.value)} placeholder="Leave blank if per invoice" />
            </div>
            <div>
              <Label>Image URL or Upload</Label>
              <div className="flex gap-2">
                <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." />
                <label className="cursor-pointer inline-flex items-center px-3 rounded-lg border bg-slate-100 hover:bg-slate-200 text-xs font-semibold">
                  <Upload className="h-4 w-4" />
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) void uploadProductImage(e.target.files[0]);
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={requiresSerial} onChange={(e) => setRequiresSerial(e.target.checked)} />
              Serial number required
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              Active in customer portal
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setProductModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Product</Button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title="Add Product Category">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await api.post('/api/admin/product-categories', {
              name: catName,
              description: catDesc,
              displayOrder: categories.length + 1,
              active: true,
            });
            setCatName('');
            setCatDesc('');
            setCatModalOpen(false);
            await loadData();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Category Name *</Label>
            <Input value={catName} onChange={(e) => setCatName(e.target.value)} required />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCatModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Category</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
