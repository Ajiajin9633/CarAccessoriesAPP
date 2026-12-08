import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Upload,
  Star,
  X,
  Camera,
  CheckCircle2,
  Folder,
} from 'lucide-react';
import { Product } from '../types';
import { productsApi, uploadsApi, getFullImageUrl } from '../services/api';
import { getProductVisual } from '../assets/productImages';
import { optimizeImages } from '../utils/imageOptimizer';
import { ProductGalleryModal } from './ProductGalleryModal';

export const ProductMasterView: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Gallery Viewer Lightbox State
  const [galleryProduct, setGalleryProduct] = useState<Product | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Interior');
  const [itemType, setItemType] = useState<'Accessory' | 'UsedCar'>(
    'Accessory',
  );
  const [price, setPrice] = useState<number>(0);
  const [costPrice, setCostPrice] = useState<number>(0);
  const [stockQuantity, setStockQuantity] = useState<number>(10);
  const [minStockAlert, setMinStockAlert] = useState<number>(5);
  const [brand, setBrand] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  // Multiple Image Upload State
  const [images, setImages] = useState<
    {
      id: string;
      dataUrl: string;
      fileName: string;
      sizeKb: number;
      width?: number;
      height?: number;
    }[]
  >([]);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationMessage, setOptimizationMessage] = useState<string | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await productsApi.getAll();
      setProducts(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setCategory('Interior');
    setItemType('Accessory');
    setPrice(499);
    setCostPrice(250);
    setStockQuantity(10);
    setMinStockAlert(3);
    setBrand('');
    setDescription('');
    setImages([]);
    setOptimizationMessage(null);
    setShowModal(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setCategory(p.category);
    setItemType(p.itemType);
    setPrice(p.price);
    setCostPrice(p.costPrice);
    setStockQuantity(p.stockQuantity);
    setMinStockAlert(p.minStockAlert);
    setBrand(p.brand || '');
    setDescription(p.description || '');

    // Load existing product / car images
    const existing =
      p.imageUrls && p.imageUrls.length > 0
        ? p.imageUrls
        : p.imageUrl
          ? [p.imageUrl]
          : [];

    setImages(
      existing.map((url, i) => ({
        id: `existing-${i}`,
        dataUrl: url,
        fileName: i === 0 ? 'Cover Photo' : `Angle View ${i + 1}`,
        sizeKb: Math.round((url.length * 0.75) / 1024),
      })),
    );
    setOptimizationMessage(null);
    setShowModal(true);
  };

  // Image Upload & Auto-resizing to Standard Dimensions
  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    try {
      setIsOptimizing(true);
      setOptimizationMessage(
        'Optimizing & resizing images to standard 800×800 dimensions...',
      );

      const results = await optimizeImages(fileList, {
        maxWidth: 800,
        maxHeight: 800,
        quality: 0.85,
      });

      if (results.length > 0) {
        setImages((prev) => [
          ...prev,
          ...results.map((r) => ({
            id: r.id,
            dataUrl: r.dataUrl,
            fileName: r.fileName,
            sizeKb: r.optimizedSizeKb,
            width: r.width,
            height: r.height,
          })),
        ]);

        const totalSaved = results.reduce(
          (sum, r) => sum + Math.max(0, r.originalSizeKb - r.optimizedSizeKb),
          0,
        );

        setOptimizationMessage(
          `✓ ${results.length} ${results.length === 1 ? 'image' : 'images'} converted to 800×800 standard (${totalSaved > 0 ? `Saved ~${totalSaved} KB` : 'Optimized'})`,
        );
      }
    } catch (err: any) {
      alert(`Image processing failed: ${err.message}`);
    } finally {
      setIsOptimizing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleMakeCover = (index: number) => {
    if (index === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [target] = copy.splice(index, 1);
      copy.unshift(target);
      return copy;
    });
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || price <= 0) {
      alert('Please provide a valid product name and rate/price.');
      return;
    }

    try {
      setSaving(true);
      const folderType =
        itemType === 'UsedCar' || category === 'Used Cars'
          ? 'UsedCars'
          : 'Products';

      // Upload newly added images to Disk C: folder-wise
      const processedPaths: string[] = [];
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        if (img.dataUrl && img.dataUrl.startsWith('data:')) {
          try {
            const uploadRes = await uploadsApi.uploadBase64(
              img.dataUrl,
              folderType,
              img.fileName,
            );
            // Store the disk path (e.g. C:\CarAccessories\Uploads\...) in database
            processedPaths.push(uploadRes.diskPath || uploadRes.url);
          } catch (uploadErr) {
            console.warn(
              'Upload to local disk C: failed, preserving base64:',
              uploadErr,
            );
            processedPaths.push(img.dataUrl);
          }
        } else {
          // Already an uploaded disk path or url
          processedPaths.push(img.dataUrl);
        }
      }

      const primaryImageUrl = processedPaths[0] || undefined;

      const payload = {
        name,
        category,
        itemType,
        price,
        costPrice,
        stockQuantity,
        minStockAlert,
        brand,
        description,
        imageUrl: primaryImageUrl,
        imageUrls: processedPaths.length > 0 ? processedPaths : undefined,
      };

      if (editingProduct) {
        await productsApi.update(editingProduct.id, {
          ...payload,
          isActive: true,
        });
      } else {
        await productsApi.create(payload);
      }

      setShowModal(false);
      loadProducts();
    } catch (err: any) {
      alert(err.message || 'Error saving product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this product?')) {
      try {
        await productsApi.delete(id);
        loadProducts();
      } catch (err: any) {
        alert(err.message || 'Error deleting product');
      }
    }
  };

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.brand && p.brand.toLowerCase().includes(search.toLowerCase()));
    if (!matchesSearch) return false;
    if (selectedCategory === 'All') return true;
    return p.category === selectedCategory;
  });

  const totalCatalogValue = products.reduce(
    (sum, p) => sum + p.price * p.stockQuantity,
    0,
  );
  const lowStockCount = products.filter(
    (p) => p.stockQuantity <= p.minStockAlert,
  ).length;
  const usedCarsCount = products.filter((p) => p.itemType === 'UsedCar').length;

  return (
    <div className="master-page-container">
      {/* Header */}
      <div className="master-header">
        <div className="master-title-group">
          <h2>Product &amp; Rate Master</h2>
          <p>
            Configure accessories, used cars, set pricing/rates, and manage
            catalog margins.
          </p>
        </div>
        <button
          type="button"
          className="primary-action-btn"
          onClick={openAddModal}
        >
          <Plus size={16} />
          <span>Add New Product / Rate</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-title">Catalog Items</span>
          <span className="kpi-value">{products.length}</span>
          <span className="kpi-sub">Active Products &amp; Cars</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title">Total Catalog Value</span>
          <span className="kpi-value" style={{ color: '#0f172a' }}>
            ₹ {totalCatalogValue.toLocaleString('en-IN')}
          </span>
          <span className="kpi-sub">Stock Valuation at Selling Rate</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title">Used Cars Available</span>
          <span className="kpi-value" style={{ color: '#ef4444' }}>
            {usedCarsCount} Cars
          </span>
          <span className="kpi-sub">Ready for Showroom Sale</span>
        </div>

        <div
          className="kpi-card"
          style={{ borderColor: lowStockCount > 0 ? '#fca5a5' : undefined }}
        >
          <span className="kpi-title">Low Stock Warnings</span>
          <span
            className="kpi-value"
            style={{ color: lowStockCount > 0 ? '#ef4444' : '#16a34a' }}
          >
            {lowStockCount} Items
          </span>
          <span className="kpi-sub">Below Minimum Alert Threshold</span>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          display: 'flex',
          gap: 12,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <div className="search-box-container" style={{ width: 340 }}>
          <Search size={14} className="search-icon-pos" />
          <input
            type="text"
            className="search-input"
            placeholder="Search by product name, category or brand..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
          {[
            'All',
            'Interior',
            'Exterior',
            'Electronics',
            'Lighting',
            'Safety',
            'Used Cars',
            'Others',
          ].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-pill ${selectedCategory === cat ? 'active' : ''}`}
              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
              onClick={() => setSelectedCategory(cat)}
            >
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="data-table-card">
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Product Name</th>
                <th>Category</th>
                <th>Type</th>
                <th>Selling Rate (₹)</th>
                <th>Cost Price (₹)</th>
                <th>Margin</th>
                <th>Stock Quantity</th>
                <th>Brand</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={10}
                    style={{
                      textAlign: 'center',
                      padding: 30,
                      color: '#94a3b8',
                    }}
                  >
                    Loading product masters...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    style={{
                      textAlign: 'center',
                      padding: 30,
                      color: '#94a3b8',
                    }}
                  >
                    No products found matching criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const marginPercent =
                    p.price > 0 && p.costPrice > 0
                      ? Math.round(((p.price - p.costPrice) / p.price) * 100)
                      : 0;
                  return (
                    <tr key={p.id}>
                      <td style={{ color: '#64748b', fontFamily: 'monospace' }}>
                        #{p.id}
                      </td>
                      <td>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 8,
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              position: 'relative',
                              overflow: 'hidden',
                              cursor: p.imageUrl ? 'pointer' : 'default',
                            }}
                            onClick={() => {
                              if (
                                p.imageUrl ||
                                (p.imageUrls && p.imageUrls.length > 0)
                              ) {
                                setGalleryProduct(p);
                              }
                            }}
                            title={
                              p.imageUrl
                                ? `View ${p.imageUrls?.length || 1} high-res photos`
                                : p.name
                            }
                          >
                            {p.imageUrl ? (
                              <img
                                src={getFullImageUrl(p.imageUrl)}
                                alt={p.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                }}
                              />
                            ) : (
                              getProductVisual(p.name, p.category, 28)
                            )}
                          </div>
                          <div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              <span
                                style={{
                                  fontWeight: 700,
                                  color: '#0f172a',
                                  fontSize: '0.85rem',
                                }}
                              >
                                {p.name}
                              </span>
                              {p.imageUrls && p.imageUrls.length > 1 && (
                                <button
                                  type="button"
                                  className="table-gallery-tag"
                                  onClick={() => setGalleryProduct(p)}
                                  title={`View all ${p.imageUrls.length} photos`}
                                >
                                  <Camera size={10} />
                                  <span>{p.imageUrls.length}</span>
                                </button>
                              )}
                            </div>
                            <div
                              style={{ fontSize: '0.71rem', color: '#64748b' }}
                            >
                              {p.brand || 'AutoGear'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className="cat-pill"
                          style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        >
                          {p.category}
                        </span>
                      </td>
                      <td>
                        <span
                          className="role-tag"
                          style={{
                            background:
                              p.itemType === 'UsedCar'
                                ? 'rgba(217, 119, 6, 0.12)'
                                : 'rgba(37, 99, 235, 0.1)',
                            color:
                              p.itemType === 'UsedCar' ? '#d97706' : '#2563eb',
                            border:
                              p.itemType === 'UsedCar'
                                ? '1px solid rgba(217, 119, 6, 0.25)'
                                : '1px solid rgba(37, 99, 235, 0.2)',
                            fontSize: '0.7rem',
                            padding: '2px 8px',
                          }}
                        >
                          {p.itemType === 'UsedCar' ? 'Used Car' : 'Accessory'}
                        </span>
                      </td>
                      <td
                        style={{
                          fontFamily: 'JetBrains Mono',
                          fontWeight: 800,
                          color: '#0f172a',
                        }}
                      >
                        ₹ {p.price.toLocaleString('en-IN')}
                      </td>
                      <td
                        style={{
                          fontFamily: 'JetBrains Mono',
                          color: '#64748b',
                        }}
                      >
                        ₹ {p.costPrice.toLocaleString('en-IN')}
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            color: marginPercent > 20 ? '#16a34a' : '#d97706',
                          }}
                        >
                          {marginPercent > 0 ? `+${marginPercent}%` : '-'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`product-stock-tag ${
                            p.stockQuantity <= p.minStockAlert
                              ? 'stock-low'
                              : 'stock-healthy'
                          }`}
                          style={{ position: 'static' }}
                        >
                          {p.stockQuantity} units
                        </span>
                      </td>
                      <td style={{ color: '#64748b' }}>{p.brand || '-'}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            type="button"
                            className="secondary-btn"
                            style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                            onClick={() => openEditModal(p)}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            className="secondary-btn"
                            style={{
                              padding: '4px 8px',
                              fontSize: '0.75rem',
                              color: '#ef4444',
                            }}
                            onClick={() => handleDelete(p.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content-card">
            <div className="modal-header">
              <h3>
                {editingProduct
                  ? 'Edit Product & Rate'
                  : 'Create Product & Rate Master'}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Product / Vehicle Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 7D All Weather Floor Mat"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 12,
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="form-select"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="Interior">Interior</option>
                      <option value="Exterior">Exterior</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Lighting">Lighting</option>
                      <option value="Safety">Safety</option>
                      <option value="Used Cars">Used Cars</option>
                      <option value="Others">Others</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Item Type</label>
                    <select
                      className="form-select"
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value as any)}
                    >
                      <option value="Accessory">Car Accessory</option>
                      <option value="UsedCar">Used Car for Sale</option>
                    </select>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 12,
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">Selling Rate (₹ INR)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={price}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Cost Price (₹ INR)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={costPrice}
                      onChange={(e) => setCostPrice(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 12,
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">Current Stock Quantity</label>
                    <input
                      type="number"
                      className="form-input"
                      value={stockQuantity}
                      onChange={(e) => setStockQuantity(Number(e.target.value))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Low Stock Alert Level</label>
                    <input
                      type="number"
                      className="form-input"
                      value={minStockAlert}
                      onChange={(e) => setMinStockAlert(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Brand / Manufacturer</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Bosch / AutoGrip / Maruti"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                  />
                </div>

                {/* Showroom Multi-Photo Adding Section with Auto-Size Conversion */}
                <div className="form-group" style={{ marginTop: 6 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <label
                      className="form-label"
                      style={{
                        marginBottom: 0,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 700,
                      }}
                    >
                      <Camera size={14} style={{ color: '#ef4444' }} />
                      <span>
                        {itemType === 'UsedCar'
                          ? 'Used Car Multi-Angle Showroom Photos'
                          : 'Product & Accessory Multi-Angle Photos'}
                      </span>
                    </label>
                    <span className="auto-size-badge">
                      ⚡ Auto-converted to 800×800 showroom size
                    </span>
                  </div>

                  {/* Photography Tips for Used Cars vs Accessories */}
                  <div className="photo-tips-box">
                    {itemType === 'UsedCar' ? (
                      <span>
                        💡 <strong>Used Car Photo Suggestions:</strong> Add
                        multiple angles (Front View, Rear Angle, Interior Cabin,
                        Odometer/Dashboard, Engine). First photo is set as the
                        main showroom cover.
                      </span>
                    ) : (
                      <span>
                        💡 <strong>Product Photo Suggestions:</strong> Add
                        product unit, packaging box, and installed in-car view.
                        Photos from phones are automatically resized &amp;
                        compressed.
                      </span>
                    )}
                  </div>

                  {/* Disk C: Target Storage Folder Banner */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '0.76rem',
                      color: '#475569',
                      background: '#f8fafc',
                      padding: '6px 10px',
                      borderRadius: 6,
                      border: '1px solid #e2e8f0',
                      marginTop: 8,
                      marginBottom: 8,
                    }}
                  >
                    <Folder
                      size={14}
                      style={{ color: '#0284c7', flexShrink: 0 }}
                    />
                    <span>Target Folder on Disk C:</span>
                    <code
                      style={{
                        color: '#0f172a',
                        fontWeight: 700,
                        background: '#e2e8f0',
                        padding: '1px 5px',
                        borderRadius: 4,
                      }}
                    >
                      C:\CarAccessories\Uploads\
                      {itemType === 'UsedCar' || category === 'Used Cars'
                        ? 'UsedCars'
                        : 'Products'}
                      \
                    </code>
                    <span style={{ color: '#94a3b8', marginLeft: 'auto' }}>
                      (Path stored in database)
                    </span>
                  </div>

                  {/* Hidden Multi-file input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />

                  {/* Drag & Drop / Upload Trigger Box */}
                  <div
                    className="image-dropzone-box"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleFilesSelected(e.dataTransfer.files);
                    }}
                  >
                    <div className="dropzone-inner">
                      <div className="dropzone-icon-circle">
                        <Upload size={20} />
                      </div>
                      <div className="dropzone-text">
                        <strong>Click to add multiple photos</strong> or drag
                        &amp; drop files here
                      </div>
                      <div className="dropzone-sub">
                        Supports JPG, PNG, WebP &bull; Huge mobile camera photos
                        auto-scaled to 800×800
                      </div>
                    </div>
                  </div>

                  {/* Optimization Progress or Success Message */}
                  {isOptimizing && (
                    <div className="optimizing-progress-pill">
                      <span>
                        Resizing and converting photos to 800×800 standard...
                      </span>
                    </div>
                  )}

                  {optimizationMessage && !isOptimizing && (
                    <div className="optimization-success-pill">
                      <CheckCircle2 size={13} style={{ color: '#16a34a' }} />
                      <span>{optimizationMessage}</span>
                    </div>
                  )}

                  {/* Uploaded Photos Gallery Grid */}
                  {images.length > 0 && (
                    <div className="uploaded-photos-grid">
                      {images.map((img, idx) => (
                        <div
                          key={img.id || idx}
                          className={`uploaded-photo-card ${idx === 0 ? 'is-cover' : ''}`}
                        >
                          <img
                            src={getFullImageUrl(img.dataUrl)}
                            alt={img.fileName}
                            className="uploaded-photo-thumb"
                          />

                          {idx === 0 ? (
                            <span className="photo-cover-tag">
                              <Star size={10} fill="#ffffff" /> Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="photo-make-cover-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMakeCover(idx);
                              }}
                              title="Set as Main Cover Photo"
                            >
                              Make Cover
                            </button>
                          )}

                          <button
                            type="button"
                            className="photo-remove-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveImage(idx);
                            }}
                            title="Delete this photo"
                          >
                            <X size={12} />
                          </button>

                          <div className="photo-info-bar">
                            <span>{idx === 0 ? 'Cover' : `#${idx + 1}`}</span>
                            {img.sizeKb > 0 && <span>{img.sizeKb} KB</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Description / Features</label>
                  <textarea
                    className="form-textarea"
                    rows={2}
                    placeholder="Detailed specifications or condition report..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-action-btn"
                  disabled={saving || isOptimizing}
                >
                  {saving
                    ? 'Saving...'
                    : editingProduct
                      ? 'Update Rate Master'
                      : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* High-Resolution Showroom Gallery Modal Lightbox */}
      <ProductGalleryModal
        product={galleryProduct}
        onClose={() => setGalleryProduct(null)}
      />
    </div>
  );
};
