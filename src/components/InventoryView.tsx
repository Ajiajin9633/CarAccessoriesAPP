import React, { useState, useEffect } from 'react';
import {
  Plus,
  AlertCircle,
  Search,
  Layers,
  PackageCheck,
  AlertTriangle,
  AlertOctagon,
} from 'lucide-react';
import { Product } from '../types';
import { inventoryApi } from '../services/api';
import { getProductVisual } from '../assets/productImages';

export const InventoryView: React.FC = () => {
  const [inventory, setInventory] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Stock In Modal
  const [showStockInModal, setShowStockInModal] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number>(0);
  const [quantityToAdd, setQuantityToAdd] = useState<number>(10);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const items = await inventoryApi.getInventory();
      setInventory(items);
      if (items.length > 0 && selectedProductId === 0) {
        setSelectedProductId(items[0].id);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStockIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quantityToAdd <= 0 || !selectedProductId) {
      alert('Please select a product and enter a valid quantity.');
      return;
    }

    try {
      setSaving(true);
      await inventoryApi.addStock({
        productId: selectedProductId,
        quantityToAdd,
        remarks: remarks || 'Restock batch delivery',
      });

      setShowStockInModal(false);
      setQuantityToAdd(10);
      setRemarks('');
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error adding stock');
    } finally {
      setSaving(false);
    }
  };

  const filtered = inventory.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase()),
  );

  const outOfStockCount = inventory.filter((p) => p.stockQuantity <= 0).length;
  const lowStockCount = inventory.filter(
    (p) => p.stockQuantity > 0 && p.stockQuantity <= p.minStockAlert,
  ).length;
  const totalAlertCount = outOfStockCount + lowStockCount;

  return (
    <div className="master-page-container">
      {/* Header */}
      <div className="master-header">
        <div className="master-title-group">
          <h2>Inventory &amp; Stock Management</h2>
          <p>
            Track on-hand stock quantities, low-stock warnings, and replenish
            stock for accessories and parts.
          </p>
        </div>
        <button
          type="button"
          className="primary-action-btn"
          onClick={() => setShowStockInModal(true)}
        >
          <Plus size={16} />
          <span>+ Add Stock / Restock</span>
        </button>
      </div>

      {/* KPI Alert Summary */}
      <div
        className="kpi-grid"
        style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}
      >
        <div
          className="kpi-card"
          style={{ background: '#ffffff', border: '1px solid #e2e8f0' }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="kpi-title">Total Products in Catalog</span>
            <Layers size={18} style={{ color: '#64748b' }} />
          </div>
          <span className="kpi-value" style={{ color: '#0f172a' }}>
            {inventory.length}
          </span>
          <span className="kpi-sub">Accessories &amp; Showroom Cars</span>
        </div>

        <div
          className="kpi-card"
          style={{ background: '#ffffff', border: '1px solid #e2e8f0' }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="kpi-title">Total Units In Stock</span>
            <PackageCheck size={18} style={{ color: '#2563eb' }} />
          </div>
          <span className="kpi-value" style={{ color: '#2563eb' }}>
            {inventory
              .reduce((sum, p) => sum + p.stockQuantity, 0)
              .toLocaleString('en-IN')}
          </span>
          <span className="kpi-sub">Across all warehouse shelves</span>
        </div>

        <div
          className="kpi-card"
          style={{
            background: '#ffffff',
            border:
              totalAlertCount > 0 ? '1px solid #fca5a5' : '1px solid #e2e8f0',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span className="kpi-title">Stock Deficit Alerts</span>
            <AlertTriangle
              size={18}
              style={{ color: totalAlertCount > 0 ? '#ef4444' : '#16a34a' }}
            />
          </div>
          <span
            className="kpi-value"
            style={{ color: totalAlertCount > 0 ? '#ef4444' : '#16a34a' }}
          >
            {totalAlertCount} Items
          </span>
          <span className="kpi-sub">
            {outOfStockCount > 0
              ? `${outOfStockCount} Out of Stock • ${lowStockCount} Low Stock`
              : lowStockCount > 0
                ? `${lowStockCount} items near replenishment threshold`
                : 'All inventory optimal'}
          </span>
        </div>
      </div>

      {/* Search & Stock Table */}
      <div className="search-box-container" style={{ width: 340 }}>
        <Search size={15} className="search-icon-pos" />
        <input
          type="text"
          className="search-input"
          placeholder="Filter inventory products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="data-table-card">
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Category</th>
                <th>Rate (₹)</th>
                <th>Stock Level</th>
                <th>Min Alert</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Quick Restock</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: 'center',
                      padding: 30,
                      color: '#94a3b8',
                    }}
                  >
                    Loading inventory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      textAlign: 'center',
                      padding: 30,
                      color: '#94a3b8',
                    }}
                  >
                    No products found.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isOut = item.stockQuantity <= 0;
                  const isLow =
                    !isOut && item.stockQuantity <= item.minStockAlert;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                          }}
                        >
                          <div
                            style={{
                              width: 42,
                              height: 42,
                              borderRadius: 10,
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              overflow: 'hidden',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                            }}
                          >
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                }}
                              />
                            ) : (
                              getProductVisual(item.name, item.category, 34)
                            )}
                          </div>
                          <div>
                            <div
                              style={{
                                fontWeight: 700,
                                color: '#0f172a',
                                fontSize: '0.86rem',
                                letterSpacing: '-0.01em',
                              }}
                            >
                              {item.name}
                            </div>
                            <div
                              style={{
                                fontSize: '0.72rem',
                                color: '#64748b',
                                marginTop: 1,
                              }}
                            >
                              {item.brand || 'AutoGear Genuine'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className="cat-pill"
                          style={{
                            padding: '3px 10px',
                            fontSize: '0.72rem',
                            background: '#f1f5f9',
                            color: '#334155',
                            border: '1px solid #e2e8f0',
                            fontWeight: 600,
                          }}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td
                        style={{
                          fontFamily: 'JetBrains Mono',
                          fontWeight: 700,
                          color: '#0f172a',
                        }}
                      >
                        ₹ {item.price.toLocaleString('en-IN')}
                      </td>
                      <td
                        style={{
                          fontFamily: 'JetBrains Mono',
                          fontWeight: 800,
                          color: isOut
                            ? '#dc2626'
                            : isLow
                              ? '#d97706'
                              : '#0f172a',
                        }}
                      >
                        {item.stockQuantity} units
                      </td>
                      <td style={{ color: '#64748b', fontSize: '0.76rem' }}>
                        {item.minStockAlert} units
                      </td>
                      <td>
                        {isOut ? (
                          <span
                            className="role-tag"
                            style={{
                              background: '#fee2e2',
                              color: '#b91c1c',
                              border: '1px solid #fca5a5',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: '0.72rem',
                              padding: '3px 8px',
                              fontWeight: 700,
                            }}
                          >
                            <AlertOctagon size={12} /> Out of Stock
                          </span>
                        ) : isLow ? (
                          <span
                            className="role-tag"
                            style={{
                              background: '#fef3c7',
                              color: '#b45309',
                              border: '1px solid #fde68a',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: '0.72rem',
                              padding: '3px 8px',
                              fontWeight: 700,
                            }}
                          >
                            <AlertCircle size={12} /> Low Stock
                          </span>
                        ) : (
                          <span
                            className="role-tag"
                            style={{
                              background: 'rgba(34, 197, 94, 0.1)',
                              color: '#16a34a',
                              border: '1px solid rgba(34, 197, 94, 0.25)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: '0.72rem',
                              padding: '3px 8px',
                              fontWeight: 600,
                            }}
                          >
                            Optimal
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="secondary-btn"
                          style={{
                            padding: '5px 12px',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            color: '#2563eb',
                            border: '1px solid #bfdbfe',
                            background: '#eff6ff',
                          }}
                          onClick={() => {
                            setSelectedProductId(item.id);
                            setShowStockInModal(true);
                          }}
                        >
                          + Add Stock
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock In Modal */}
      {showStockInModal && (
        <div className="modal-overlay">
          <div className="modal-content-card">
            <div className="modal-header">
              <h3>Stock In / Add Stocks</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowStockInModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleStockIn}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    Select Product to Restock
                  </label>
                  <select
                    className="form-select"
                    value={selectedProductId}
                    onChange={(e) =>
                      setSelectedProductId(Number(e.target.value))
                    }
                  >
                    {inventory.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Current: {p.stockQuantity} in stock)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Quantity to Add (+ Units)
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={quantityToAdd}
                    onChange={(e) => setQuantityToAdd(Number(e.target.value))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Batch Remarks / Supplier Note
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Received from Bosch Wholesale Distributor"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowStockInModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-action-btn"
                  disabled={saving}
                >
                  {saving ? 'Adding...' : 'Confirm Stock Addition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
