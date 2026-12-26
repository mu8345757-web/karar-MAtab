import React, { useState } from 'react';
import {
  Barcode,
  Download,
  Film,
  ImagePlus,
  Layers,
  Link2,
  Plus,
  Star,
  Tag,
  Trash2,
} from 'lucide-react';
import { Product, ProductType, ProductVariation } from '../types';

export interface ProductAdvancedValues {
  productType: ProductType;
  subcategory: string;
  sku: string;
  barcode: string;
  tags: string[];
  relatedProductIds: string[];
  galleryUrls: string[];
  videoUrls: string[];
  variations: ProductVariation[];
  isFeatured: boolean;
  isDigital: boolean;
  digitalFileName: string;
  digitalDownloadUrl: string;
}

interface AdminProductAdvancedFieldsProps {
  values: ProductAdvancedValues;
  allProducts: Product[];
  excludeProductId?: string;
  onChange: (next: ProductAdvancedValues) => void;
}

export const AdminProductAdvancedFields: React.FC<
  AdminProductAdvancedFieldsProps
> = ({ values, allProducts, excludeProductId, onChange }) => {
  const [newTag, setNewTag] = useState('');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');

  const update = (patch: Partial<ProductAdvancedValues>) => {
    onChange({ ...values, ...patch });
  };

  const handleAddTag = () => {
    const clean = newTag.trim();
    if (!clean) return;
    if (!values.tags.includes(clean)) {
      update({ tags: [...values.tags, clean] });
    }
    setNewTag('');
  };

  const handleRemoveTag = (tag: string) => {
    update({ tags: values.tags.filter((t) => t !== tag) });
  };

  const handleAddGalleryUrl = () => {
    const clean = newGalleryUrl.trim();
    if (!clean) return;
    if (!values.galleryUrls.includes(clean)) {
      update({ galleryUrls: [...values.galleryUrls, clean] });
    }
    setNewGalleryUrl('');
  };

  const handleAddVideoUrl = () => {
    const clean = newVideoUrl.trim();
    if (!clean) return;
    if (!values.videoUrls.includes(clean)) {
      update({ videoUrls: [...values.videoUrls, clean] });
    }
    setNewVideoUrl('');
  };

  const handleAddVariation = () => {
    const nextVar: ProductVariation = {
      id: `var-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      size: '',
      color: '',
      price: undefined,
      stockCount: 10,
      sku: '',
    };
    update({ variations: [...values.variations, nextVar] });
  };

  const handleUpdateVariation = (
    id: string,
    patch: Partial<ProductVariation>
  ) => {
    update({
      variations: values.variations.map((v) =>
        v.id === id ? { ...v, ...patch } : v
      ),
    });
  };

  const handleRemoveVariation = (id: string) => {
    update({ variations: values.variations.filter((v) => v.id !== id) });
  };

  const toggleRelatedProduct = (productId: string) => {
    const exists = values.relatedProductIds.includes(productId);
    update({
      relatedProductIds: exists
        ? values.relatedProductIds.filter((id) => id !== productId)
        : [...values.relatedProductIds, productId],
    });
  };

  const candidateRelated = allProducts.filter(
    (p) => p.id !== excludeProductId
  );

  return (
    <div className="flex flex-col gap-4 pt-3 border-t border-[#e4f0e8]">
      {/* Product Type & Subcategory */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="font-bold text-[#101f16] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#054223]" />
            <span>Product Type</span>
          </label>
          <select
            value={values.productType}
            onChange={(e) => {
              const type = e.target.value as ProductType;
              update({
                productType: type,
                isDigital: type === 'digital',
              });
            }}
            className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223] bg-white"
          >
            <option value="simple">Simple Product</option>
            <option value="variable">Variable Product (Size / Color)</option>
            <option value="digital">Digital Product (Downloadable)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-bold text-[#101f16]">Subcategory</label>
          <input
            type="text"
            value={values.subcategory}
            onChange={(e) => update({ subcategory: e.target.value })}
            placeholder="e.g. Majoon / Syrups / Immunity Drops"
            className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
          />
        </div>
      </div>

      {/* SKU & Barcode */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="font-bold text-[#101f16]">SKU</label>
          <input
            type="text"
            value={values.sku}
            onChange={(e) => update({ sku: e.target.value })}
            placeholder="e.g. KM-MAJ-250"
            className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-bold text-[#101f16] flex items-center gap-1.5">
            <Barcode className="w-3.5 h-3.5 text-[#054223]" />
            <span>Barcode</span>
          </label>
          <input
            type="text"
            value={values.barcode}
            onChange={(e) => update({ barcode: e.target.value })}
            placeholder="e.g. 8964001234567"
            className="px-3 py-2 rounded-xl border border-[#cbd5ce] text-sm focus:outline-none focus:border-[#054223]"
          />
        </div>
      </div>

      {/* Featured & Digital Toggles */}
      <div className="flex flex-wrap items-center gap-5 rounded-xl bg-[#f4faf6] border border-[#dce6de] px-3.5 py-2.5">
        <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-[#101f16] select-none">
          <input
            type="checkbox"
            checked={values.isFeatured}
            onChange={(e) => update({ isFeatured: e.target.checked })}
            className="w-4 h-4 rounded border-[#cbd5ce] text-[#054223] focus:ring-[#054223]"
          />
          <Star className="w-3.5 h-3.5 text-[#d99b18]" />
          <span>Featured Product</span>
        </label>

        <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-[#101f16] select-none">
          <input
            type="checkbox"
            checked={values.isDigital}
            onChange={(e) =>
              update({
                isDigital: e.target.checked,
                productType: e.target.checked
                  ? 'digital'
                  : values.productType === 'digital'
                  ? 'simple'
                  : values.productType,
              })
            }
            className="w-4 h-4 rounded border-[#cbd5ce] text-[#054223] focus:ring-[#054223]"
          />
          <Download className="w-3.5 h-3.5 text-[#054223]" />
          <span>Digital Product</span>
        </label>
      </div>

      {/* Digital Product Fields */}
      {values.isDigital || values.productType === 'digital' ? (
        <div className="rounded-xl border border-[#cbe5d5] bg-[#f4faf6] p-3 flex flex-col gap-2.5">
          <div className="font-extrabold text-[#054223] flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Digital Download Settings</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={values.digitalFileName}
              onChange={(e) => update({ digitalFileName: e.target.value })}
              placeholder="File Name (e.g. Hikmat-Guide.pdf)"
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
            />
            <input
              type="url"
              value={values.digitalDownloadUrl}
              onChange={(e) => update({ digitalDownloadUrl: e.target.value })}
              placeholder="Download URL (https://...)"
              className="px-3 py-2 rounded-lg border border-[#cbd5ce] bg-white text-xs focus:outline-none focus:border-[#054223]"
            />
          </div>
        </div>
      ) : null}

      {/* Variable Product Variations (Size, Color) */}
      {values.productType === 'variable' ? (
        <div className="rounded-xl border border-[#dce6de] bg-[#fafcfa] p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-[#101f16]">
              Product Variations (Size, Color, Price &amp; Stock)
            </span>
            <button
              type="button"
              onClick={handleAddVariation}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#054223] text-white text-[11px] font-bold hover:bg-[#032e18]"
            >
              <Plus className="w-3 h-3" />
              <span>Add Variation</span>
            </button>
          </div>

          {values.variations.length === 0 ? (
            <p className="text-[11px] text-[#707971]">
              No variations added yet. Click &ldquo;Add Variation&rdquo; for Size/Color options.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {values.variations.map((v) => (
                <div
                  key={v.id}
                  className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center bg-white p-2 rounded-lg border border-[#e4f0e8]"
                >
                  <input
                    type="text"
                    value={v.size || ''}
                    onChange={(e) =>
                      handleUpdateVariation(v.id, { size: e.target.value })
                    }
                    placeholder="Size (e.g. 250g)"
                    className="px-2 py-1.5 rounded-md border border-[#cbd5ce] text-[11px]"
                  />
                  <input
                    type="text"
                    value={v.color || ''}
                    onChange={(e) =>
                      handleUpdateVariation(v.id, { color: e.target.value })
                    }
                    placeholder="Color / Pack"
                    className="px-2 py-1.5 rounded-md border border-[#cbd5ce] text-[11px]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={v.price ?? ''}
                    onChange={(e) =>
                      handleUpdateVariation(v.id, {
                        price: e.target.value
                          ? parseInt(e.target.value, 10)
                          : undefined,
                      })
                    }
                    placeholder="Price (Rs.)"
                    className="px-2 py-1.5 rounded-md border border-[#cbd5ce] text-[11px]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={v.stockCount}
                    onChange={(e) =>
                      handleUpdateVariation(v.id, {
                        stockCount: Math.max(
                          0,
                          parseInt(e.target.value, 10) || 0
                        ),
                      })
                    }
                    placeholder="Stock"
                    className="px-2 py-1.5 rounded-md border border-[#cbd5ce] text-[11px]"
                  />
                  <input
                    type="text"
                    value={v.sku || ''}
                    onChange={(e) =>
                      handleUpdateVariation(v.id, { sku: e.target.value })
                    }
                    placeholder="Var SKU"
                    className="px-2 py-1.5 rounded-md border border-[#cbd5ce] text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveVariation(v.id)}
                    aria-label="Remove variation"
                    className="p-1.5 rounded-md text-[#ba1a1a] hover:bg-[#fff2f2] flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Multiple Product Images */}
      <div className="flex flex-col gap-2">
        <label className="font-bold text-[#101f16] flex items-center gap-1.5">
          <ImagePlus className="w-3.5 h-3.5 text-[#054223]" />
          <span>Additional Product Images</span>
        </label>
        <div className="flex gap-2">
          <input
            type="url"
            value={newGalleryUrl}
            onChange={(e) => setNewGalleryUrl(e.target.value)}
            placeholder="https://... extra image URL"
            className="flex-1 px-3 py-2 rounded-xl border border-[#cbd5ce] text-xs focus:outline-none focus:border-[#054223]"
          />
          <button
            type="button"
            onClick={handleAddGalleryUrl}
            className="px-3 py-2 rounded-xl bg-[#eef6f1] hover:bg-[#dceee3] text-[#054223] font-bold text-xs shrink-0"
          >
            Add
          </button>
        </div>
        {values.galleryUrls.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {values.galleryUrls.map((url, idx) => (
              <span
                key={`${url}-${idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f4faf6] border border-[#cbe5d5] text-[11px] max-w-full"
              >
                <span className="truncate max-w-[180px]">{url}</span>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      galleryUrls: values.galleryUrls.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-[#ba1a1a] hover:opacity-75 font-bold"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Product Video Gallery */}
      <div className="flex flex-col gap-2">
        <label className="font-bold text-[#101f16] flex items-center gap-1.5">
          <Film className="w-3.5 h-3.5 text-[#054223]" />
          <span>Product Video Gallery (MP4 / YouTube URLs)</span>
        </label>
        <div className="flex gap-2">
          <input
            type="url"
            value={newVideoUrl}
            onChange={(e) => setNewVideoUrl(e.target.value)}
            placeholder="https://youtube.com/... or https://.../video.mp4"
            className="flex-1 px-3 py-2 rounded-xl border border-[#cbd5ce] text-xs focus:outline-none focus:border-[#054223]"
          />
          <button
            type="button"
            onClick={handleAddVideoUrl}
            className="px-3 py-2 rounded-xl bg-[#eef6f1] hover:bg-[#dceee3] text-[#054223] font-bold text-xs shrink-0"
          >
            Add
          </button>
        </div>
        {values.videoUrls.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {values.videoUrls.map((url, idx) => (
              <span
                key={`${url}-${idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#fff8e6] border border-[#ebd08a] text-[11px] max-w-full"
              >
                <span className="truncate max-w-[180px]">{url}</span>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      videoUrls: values.videoUrls.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-[#ba1a1a] hover:opacity-75 font-bold"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Product Tags */}
      <div className="flex flex-col gap-2">
        <label className="font-bold text-[#101f16] flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-[#054223]" />
          <span>Product Tags</span>
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            placeholder="e.g. Organic, Bestseller, Sugar-Free"
            className="flex-1 px-3 py-2 rounded-xl border border-[#cbd5ce] text-xs focus:outline-none focus:border-[#054223]"
          />
          <button
            type="button"
            onClick={handleAddTag}
            className="px-3 py-2 rounded-xl bg-[#eef6f1] hover:bg-[#dceee3] text-[#054223] font-bold text-xs shrink-0"
          >
            Add
          </button>
        </div>
        {values.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {values.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e8f4ec] text-[#054223] font-bold text-[11px]"
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="hover:text-[#ba1a1a]"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Related Products */}
      {candidateRelated.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <label className="font-bold text-[#101f16] flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#054223]" />
            <span>
              Related Products ({values.relatedProductIds.length} selected)
            </span>
          </label>
          <div className="max-h-32 overflow-y-auto rounded-xl border border-[#dce6de] bg-[#fafcfa] p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {candidateRelated.slice(0, 24).map((p) => {
              const checked = values.relatedProductIds.includes(p.id);
              return (
                <label
                  key={p.id}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[#e3f1e6] text-[#054223] font-bold'
                      : 'hover:bg-white text-[#404942]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRelatedProduct(p.id)}
                    className="w-3.5 h-3.5 rounded border-[#cbd5ce] text-[#054223]"
                  />
                  <span className="truncate">{p.title}</span>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
};
