import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileText,
  Film,
  Image as ImageIcon,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { api, extractErrorMessage } from '@/lib/api';
import { cn, COMPLAINT_CATEGORIES, formatFileSize } from '@/lib/utils';
import type {
  ApiResponse,
  ComplaintDetail,
  ComplaintPriority,
  ContactMethod,
  CustomerProfile,
  Product,
  ProductCategory,
} from '@/types/api';

const STEPS = [
  { label: 'Product Details', short: 'Product' },
  { label: 'Complaint Details', short: 'Details' },
  { label: 'Attachments', short: 'Files' },
  { label: 'Review & Submit', short: 'Review' },
];

const PRIORITIES: { value: ComplaintPriority; label: string; tone: string }[] = [
  { value: 'LOW', label: 'Low', tone: 'border-slate-300 text-slate-700 bg-white' },
  { value: 'MEDIUM', label: 'Medium', tone: 'border-blue-300 text-blue-800 bg-blue-50/70' },
  { value: 'HIGH', label: 'High', tone: 'border-orange-300 text-orange-800 bg-orange-50/70' },
  { value: 'URGENT', label: 'Urgent', tone: 'border-rose-300 text-rose-800 bg-rose-50/70' },
];

export const SubmitComplaintPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const initialType = params.get('type');
  const defaultComplaintCategory =
    initialType === 'installation'
      ? 'Installation Issue'
      : initialType === 'maintenance'
        ? 'Maintenance Request'
        : 'Camera Not Working';

  const [step, setStep] = useState(0);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [createdTicket, setCreatedTicket] = useState<ComplaintDetail | null>(null);
  const [showContactEdit, setShowContactEdit] = useState(false);

  const [idempotencyKey] = useState(() => `mpc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  // Prefilled Customer & Site Info
  const [contactName, setContactName] = useState('');
  const [contactMobile, setContactMobile] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [serviceLocation, setServiceLocation] = useState('');
  const [installationAddress, setInstallationAddress] = useState('');

  // Step 1: Product Details
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [productId, setProductId] = useState('');
  const [customProductName, setCustomProductName] = useState('');
  const [productModel, setProductModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [declaredWarrantyStatus, setDeclaredWarrantyStatus] = useState('Not Sure');

  // Step 2: Complaint Details
  const [complaintCategory, setComplaintCategory] = useState<string>(defaultComplaintCategory);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('MEDIUM');
  const [preferredServiceDate, setPreferredServiceDate] = useState('');
  const [preferredContactMethod, setPreferredContactMethod] = useState<ContactMethod>('PHONE');

  // Step 3: Attachments
  const [invoices, setInvoices] = useState<File[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const [videos, setVideos] = useState<File[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<ApiResponse<CustomerProfile>>('/api/customer/profile'),
      api.get<ApiResponse<ProductCategory[]>>('/api/product-categories'),
      api.get<ApiResponse<Product[]>>('/api/products'),
    ]).then(([profRes, catRes, prodRes]) => {
      const p = profRes.data.data;
      setContactName(p.fullName);
      setContactMobile(p.mobileNumber);
      setContactEmail(p.email);
      setServiceLocation(`${p.city}, ${p.state}`);
      setInstallationAddress(`${p.address}, ${p.city}, ${p.state} - ${p.pinCode}`);
      setCategories(catRes.data.data || []);
      setProducts(prodRes.data.data || []);
    });
  }, []);

  const filteredProducts = useMemo(() => {
    if (!selectedCategoryId) return products;
    return products.filter((p) => p.categoryId === selectedCategoryId);
  }, [products, selectedCategoryId]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productId) || null,
    [products, productId]
  );

  const selectedCategoryName = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId)?.name || '',
    [categories, selectedCategoryId]
  );

  const handleProductSelect = (id: string) => {
    setProductId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setSelectedCategoryId(prod.categoryId);
      setProductModel(prod.modelNumber || '');
    }
  };

  const validateFiles = (files: FileList | null, kind: 'invoice' | 'photo' | 'video'): File[] => {
    if (!files) return [];
    const list = Array.from(files);
    for (const f of list) {
      if (kind === 'video') {
        if (!['video/mp4', 'video/quicktime', 'video/webm'].includes(f.type)) {
          throw new Error(`Unsupported video format (${f.name}). Allowed: MP4, MOV, WEBM.`);
        }
        if (f.size > 25 * 1024 * 1024) {
          throw new Error(`Video ${f.name} exceeds 25 MB limit.`);
        }
      } else if (kind === 'invoice') {
        if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(f.type)) {
          throw new Error(`Unsupported invoice format (${f.name}). Allowed: JPG, PNG, WEBP, PDF.`);
        }
        if (f.size > 10 * 1024 * 1024) {
          throw new Error(`Invoice ${f.name} exceeds 10 MB limit.`);
        }
      } else {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
          throw new Error(`Unsupported photo format (${f.name}). Allowed: JPG, PNG, WEBP.`);
        }
        if (f.size > 10 * 1024 * 1024) {
          throw new Error(`Photo ${f.name} exceeds 10 MB limit.`);
        }
      }
    }
    return list;
  };

  const validateStep = (targetStep = step): boolean => {
    setError(null);
    if (targetStep === 0) {
      if (!productId && (!selectedCategoryName || !customProductName.trim())) {
        setError('Please select a product from the catalogue, or select a category and enter the custom product name.');
        return false;
      }
    } else if (targetStep === 1) {
      if (!complaintCategory || !title.trim() || !description.trim()) {
        setError('Please enter complaint category, title, and problem description.');
        return false;
      }
      if (!serviceLocation.trim() || !installationAddress.trim() || !contactName.trim() || !contactMobile.trim() || !contactEmail.trim()) {
        setError('Please enter service location, site address, and contact details.');
        return false;
      }
      if (/(dvr|nvr|cctv|camera|admin)\s*(password|pwd|pin)\s*[:=]/i.test(`${title} ${description}`)) {
        setError('Security warning: Please do NOT enter CCTV, DVR, NVR, or camera passwords in descriptions.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(0) || !validateStep(1)) return;
    setError(null);
    setSubmitting(true);
    setUploadProgress(0);
    try {
      const payload = {
        contactName,
        contactMobile,
        contactEmail,
        serviceLocation,
        installationAddress,
        productId: productId || null,
        customProductCategory: productId ? null : selectedCategoryName,
        customProductName: productId ? null : customProductName,
        productModel: productModel || null,
        serialNumber: serialNumber || null,
        purchaseDate: purchaseDate || null,
        invoiceNumber: invoiceNumber || null,
        declaredWarrantyStatus,
        complaintCategory,
        title,
        description,
        priority,
        preferredServiceDate: preferredServiceDate || null,
        preferredContactMethod,
        idempotencyKey,
      };

      const formData = new FormData();
      formData.append('complaint', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
      invoices.forEach((f) => formData.append('invoices', f));
      photos.forEach((f) => formData.append('photos', f));
      videos.forEach((f) => formData.append('videos', f));

      const res = await api.post<ApiResponse<ComplaintDetail>>('/api/customer/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
      setCreatedTicket(res.data.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdTicket) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card className="rounded-2xl border-emerald-200 shadow-md">
          <CardContent className="p-5 sm:p-8 text-center space-y-5">
            <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Complaint Registered Successfully
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-navy font-mono mt-1.5">
                {createdTicket.ticketId}
              </h1>
              <p className="text-sm text-slate-600 mt-2">
                Your complaint for <strong>{createdTicket.productName}</strong> has been saved and routed to the Mr. Perfect Solutions support team.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-sm space-y-1.5">
              <p><strong>Title:</strong> {createdTicket.title}</p>
              <p><strong>Category:</strong> {createdTicket.complaintCategory}</p>
              <p><strong>Priority:</strong> {createdTicket.priority}</p>
              <p><strong>Status:</strong> {createdTicket.status}</p>
              <p><strong>Attachments Saved:</strong> {createdTicket.attachments.length}</p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-1">
              <Button
                size="lg"
                className="w-full sm:w-auto min-h-[48px] rounded-xl"
                onClick={() => navigate(`/customer/complaints/${createdTicket.id}`)}
              >
                Track This Complaint
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto min-h-[48px] rounded-xl"
                onClick={() => navigate('/customer/dashboard')}
              >
                Back to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Submit Service Request</h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Step {step + 1} of {STEPS.length}: <strong className="text-brand-navy">{STEPS[step].label}</strong>
        </p>
      </div>

      {/* Mobile-First 4-Step Progress Indicator */}
      <div className="grid grid-cols-4 gap-2">
        {STEPS.map((s, idx) => {
          const isCurrent = idx === step;
          const isDone = idx < step;
          return (
            <button
              key={s.label}
              type="button"
              disabled={idx > step}
              onClick={() => {
                if (idx < step) {
                  setError(null);
                  setStep(idx);
                }
              }}
              className={cn(
                'rounded-xl px-2 py-2.5 text-center border transition-all flex flex-col items-center gap-1',
                isCurrent
                  ? 'bg-brand-navy text-white border-brand-navy shadow-sm'
                  : isDone
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 cursor-pointer'
                    : 'bg-white text-slate-400 border-slate-200 cursor-default'
              )}
            >
              <span
                className={cn(
                  'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold',
                  isCurrent ? 'bg-white text-brand-navy' : isDone ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                )}
              >
                {isDone ? <Check className="h-3 w-3" /> : idx + 1}
              </span>
              <span className="text-[11px] font-semibold leading-none">{s.short}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Card className="rounded-2xl border-slate-200/90 shadow-sm">
        <CardHeader className="px-4 sm:px-6 py-4">
          <CardTitle className="text-base sm:text-lg text-brand-navy">{STEPS[step].label}</CardTitle>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-4">
          {/* STEP 1: PRODUCT DETAILS */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="prodCategory">Product Category *</Label>
                <Select
                  id="prodCategory"
                  value={selectedCategoryId}
                  onChange={(e) => {
                    setSelectedCategoryId(e.target.value);
                    setProductId('');
                  }}
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="prodName">Product Name *</Label>
                <Select id="prodName" value={productId} onChange={(e) => handleProductSelect(e.target.value)}>
                  <option value="">-- Select Product or Specify Custom --</option>
                  {filteredProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.itemType})
                    </option>
                  ))}
                </Select>
              </div>

              {!productId && (
                <div>
                  <Label htmlFor="customProductName">Custom Product Name *</Label>
                  <Input
                    id="customProductName"
                    value={customProductName}
                    onChange={(e) => setCustomProductName(e.target.value)}
                    placeholder="Enter exact product name from invoice"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="modelNumber">Model Number</Label>
                  <Input
                    id="modelNumber"
                    value={productModel}
                    onChange={(e) => setProductModel(e.target.value)}
                    placeholder="Model number if known"
                  />
                </div>

                <div>
                  <Label htmlFor="serialNumber">
                    Serial Number {selectedProduct?.requiresSerialNumber ? '(Recommended)' : '(if available)'}
                  </Label>
                  <Input
                    id="serialNumber"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="Device serial number"
                  />
                </div>

                <div>
                  <Label htmlFor="purchaseDate">Purchase Date</Label>
                  <Input
                    id="purchaseDate"
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="invoiceNumber">Invoice Number</Label>
                  <Input
                    id="invoiceNumber"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="e.g. MPS-2026-019"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="warrantyStatus">Warranty Status (if known)</Label>
                <Select
                  id="warrantyStatus"
                  value={declaredWarrantyStatus}
                  onChange={(e) => setDeclaredWarrantyStatus(e.target.value)}
                >
                  <option value="Not Sure">Not Sure / Verify from Invoice</option>
                  <option value="Under Warranty">Under Warranty</option>
                  <option value="Out of Warranty">Out of Warranty</option>
                  <option value="AMC / Maintenance Plan">AMC / Maintenance Plan</option>
                </Select>
              </div>
            </div>
          )}

          {/* STEP 2: COMPLAINT DETAILS */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Security Notice:</strong> Never enter CCTV, DVR, NVR, or camera administrator passwords in descriptions.
                </span>
              </div>

              <div>
                <Label htmlFor="complaintCategory">Complaint Category *</Label>
                <Select
                  id="complaintCategory"
                  value={complaintCategory}
                  onChange={(e) => setComplaintCategory(e.target.value)}
                >
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="complaintTitle">Complaint Title *</Label>
                <Input
                  id="complaintTitle"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Brief summary (e.g. Bullet camera showing no video)"
                />
              </div>

              <div>
                <Label htmlFor="complaintDesc">Problem Description *</Label>
                <Textarea
                  id="complaintDesc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what happened, when it started, LED status, or affected channels..."
                />
              </div>

              <div>
                <Label>Priority *</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRIORITIES.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setPriority(p.value)}
                      className={cn(
                        'min-h-[44px] rounded-xl border px-3 text-sm font-bold transition-all',
                        priority === p.value
                          ? 'border-brand-navy bg-brand-navy text-white shadow-sm'
                          : p.tone
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="serviceLocation">Service Location *</Label>
                <Input
                  id="serviceLocation"
                  value={serviceLocation}
                  onChange={(e) => setServiceLocation(e.target.value)}
                  placeholder="e.g. Medavakkam, Chennai"
                />
              </div>

              <div>
                <Label htmlFor="installationAddress">Installation / Site Address *</Label>
                <Textarea
                  id="installationAddress"
                  rows={2}
                  value={installationAddress}
                  onChange={(e) => setInstallationAddress(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="preferredDate">Preferred Service Date</Label>
                  <Input
                    id="preferredDate"
                    type="date"
                    value={preferredServiceDate}
                    onChange={(e) => setPreferredServiceDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="contactMethod">Preferred Contact Method *</Label>
                  <Select
                    id="contactMethod"
                    value={preferredContactMethod}
                    onChange={(e) => setPreferredContactMethod(e.target.value as ContactMethod)}
                  >
                    <option value="PHONE">Phone Call</option>
                    <option value="EMAIL">Email</option>
                  </Select>
                </div>
              </div>

              {/* Optional Site Contact Override */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setShowContactEdit((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-slate-700"
                >
                  <span>
                    Site Contact: <strong className="text-slate-900">{contactName}</strong> ({contactMobile})
                  </span>
                  <ChevronDown className={cn('h-4 w-4 transition-transform', showContactEdit && 'rotate-180')} />
                </button>
                {showContactEdit && (
                  <div className="px-4 pb-4 pt-1 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-200/70">
                    <div>
                      <Label>Contact Name *</Label>
                      <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
                    </div>
                    <div>
                      <Label>Mobile Number *</Label>
                      <Input type="tel" value={contactMobile} onChange={(e) => setContactMobile(e.target.value)} />
                    </div>
                    <div>
                      <Label>Email *</Label>
                      <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: ATTACHMENTS */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-slate-600">
                Upload your purchase invoice, clear product photos, or short video evidence to help technicians resolve your issue faster.
              </p>

              <AttachmentDropGroup
                title="Upload Invoice"
                subtitle="PDF, JPG, PNG, WEBP · max 10 MB each"
                icon={<FileText className="h-5 w-5 text-brand-navy" />}
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                files={invoices}
                onAdd={(fl) => {
                  try {
                    setError(null);
                    const valid = validateFiles(fl, 'invoice');
                    setInvoices((prev) => [...prev, ...valid]);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Invalid file');
                  }
                }}
                onRemove={(idx) => setInvoices((prev) => prev.filter((_, i) => i !== idx))}
              />

              <AttachmentDropGroup
                title="Upload Product Photographs"
                subtitle="JPG, PNG, WEBP · max 10 MB each"
                icon={<ImageIcon className="h-5 w-5 text-brand-navy" />}
                accept=".jpg,.jpeg,.png,.webp"
                files={photos}
                showImagePreview
                onAdd={(fl) => {
                  try {
                    setError(null);
                    const valid = validateFiles(fl, 'photo');
                    setPhotos((prev) => [...prev, ...valid]);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Invalid file');
                  }
                }}
                onRemove={(idx) => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
              />

              <AttachmentDropGroup
                title="Upload Video"
                subtitle="MP4, MOV, WEBM · max 25 MB each"
                icon={<Film className="h-5 w-5 text-brand-navy" />}
                accept=".mp4,.mov,.webm"
                files={videos}
                onAdd={(fl) => {
                  try {
                    setError(null);
                    const valid = validateFiles(fl, 'video');
                    setVideos((prev) => [...prev, ...valid]);
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Invalid file');
                  }
                }}
                onRemove={(idx) => setVideos((prev) => prev.filter((_, i) => i !== idx))}
              />
            </div>
          )}

          {/* STEP 4: REVIEW AND SUBMIT */}
          {step === 3 && (
            <div className="space-y-4 text-sm">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h4 className="font-bold text-slate-900">1. Product Details</h4>
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-navy hover:underline"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                </div>
                <p><strong>Product:</strong> {selectedProduct?.name || customProductName}</p>
                <p><strong>Category:</strong> {selectedProduct?.categoryName || selectedCategoryName}</p>
                <p><strong>Model / Serial:</strong> {productModel || '—'} / {serialNumber || '—'}</p>
                <p><strong>Invoice / Purchase Date:</strong> {invoiceNumber || '—'} · {purchaseDate || '—'}</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h4 className="font-bold text-slate-900">2. Complaint Details</h4>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-navy hover:underline"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                </div>
                <p><strong>Issue Type:</strong> {complaintCategory} ({priority})</p>
                <p><strong>Title:</strong> {title}</p>
                <p className="text-slate-700 whitespace-pre-wrap">{description}</p>
                <p><strong>Location:</strong> {serviceLocation}</p>
                <p className="text-xs text-slate-600">{installationAddress}</p>
                <p><strong>Contact:</strong> {contactName} ({contactMobile}) · {preferredContactMethod}</p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h4 className="font-bold text-slate-900">3. Attachments</h4>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-navy hover:underline"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                </div>
                <p>Invoices: <strong>{invoices.length}</strong> · Photos: <strong>{photos.length}</strong> · Videos: <strong>{videos.length}</strong></p>
              </div>

              {submitting && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs font-semibold text-brand-navy">
                    <span>Uploading attachments & creating ticket...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-brand-navy transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sticky Touch-Friendly Action Bar */}
      <div className="sticky bottom-[66px] lg:bottom-0 z-20 bg-slate-50/95 backdrop-blur border-t border-slate-200 -mx-3.5 px-3.5 py-3 sm:mx-0 sm:px-0 sm:bg-transparent sm:border-t-0">
        <div className="flex items-center gap-3">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              className="min-h-[48px] px-4 rounded-xl shrink-0"
              disabled={submitting}
              onClick={() => {
                setError(null);
                setStep((s) => Math.max(0, s - 1));
              }}
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </Button>
          )}

          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              size="lg"
              className="flex-1 min-h-[48px] rounded-xl text-base"
              onClick={handleNext}
            >
              Continue <ChevronRight className="h-5 w-5" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="accent"
              size="lg"
              className="flex-1 min-h-[48px] rounded-xl text-base"
              disabled={submitting}
              onClick={handleSubmit}
            >
              {submitting ? 'Submitting Ticket...' : 'Submit Complaint'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

const FilePreviewThumb: React.FC<{ file: File }> = ({ file }) => {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!src) return null;
  return <img src={src} alt={file.name} className="h-11 w-11 rounded-lg object-cover border shrink-0" />;
};

const AttachmentDropGroup: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accept: string;
  files: File[];
  showImagePreview?: boolean;
  onAdd: (files: FileList | null) => void;
  onRemove: (idx: number) => void;
}> = ({ title, subtitle, icon, accept, files, showImagePreview, onAdd, onRemove }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-brand-navy/10 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900">{title}</p>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      <label className="cursor-pointer w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 px-4 py-2 text-xs font-bold text-slate-800 transition-colors">
        <Upload className="h-4 w-4" /> Choose Files
        <input
          type="file"
          multiple
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const files = e.target.files ? Array.from(e.target.files) : [];
            if (files.length > 0) {
              const dt = new DataTransfer();
              files.forEach((f) => dt.items.add(f));
              onAdd(dt.files);
            }
            e.target.value = '';
          }}
        />
      </label>
    </div>

    {files.length > 0 && (
      <div className="space-y-2">
        {files.map((f, idx) => (
          <div
            key={`${f.name}-${f.size}-${idx}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5"
          >
            <div className="flex items-center gap-3 min-w-0">
              {showImagePreview && <FilePreviewThumb file={f} />}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">{f.name}</p>
                <p className="text-[11px] text-slate-500">{formatFileSize(f.size)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRemove(idx)}
              className="h-10 w-10 shrink-0 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50"
              aria-label={`Remove ${f.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
);
