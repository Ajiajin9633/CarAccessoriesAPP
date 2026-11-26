import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { Product } from '../types';
import { productsApi } from '../services/api';
import { getProductVisual } from '../assets/productImages';

export const ProductMasterView: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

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
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || price <= 0) {
      alert('Please provide a valid product name and rate/price.');
      return;
    }

    try {
      setSaving(true);
      if (editingProduct) {
        await productsApi.update(editingProduct.id, {
          name,
          category,
          itemType,
          price,
          costPrice,
          stockQuantity,
          minStockAlert,
          brand,
          description,
          isActive: true,
        });
      } else {
        await productsApi.create({
          name,
          category,
          itemType,
          price,
          costPrice,
          stockQuantity,
          minStockAlert,
          brand,
          description,
        });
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
                              width: 36,
                              height: 36,
                              borderRadius: 8,
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {getProductVisual(p.name, p.category, 28)}
                          </div>
                          <div>
                            <div
                              style={{
                                fontWeight: 700,
                                color: '#0f172a',
                                fontSize: '0.85rem',
                              }}
                            >
                              {p.name}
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
                  disabled={saving}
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
    </div>
  );
};
