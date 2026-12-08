import React, { useState, useEffect } from 'react';
import {
  Truck,
  Plus,
  Search,
  Eye,
  FileText,
  CheckCircle2,
  Trash2,
  Edit2,
  Phone,
  Mail,
  MapPin,
  Building,
  Package,
  X,
  RefreshCw,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  AlertCircle,
  Calendar,
  UserCheck,
  Percent,
} from 'lucide-react';
import { Vendor, PurchaseOrder, Product } from '../types';
import { vendorsApi, purchaseOrdersApi, productsApi } from '../services/api';

// Plain-language labels and colours for purchase order status
const PO_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  Ordered: { label: 'Waiting for goods', color: '#b45309', bg: '#fffbeb' },
  PartiallyReceived: { label: 'Partly received', color: '#1d4ed8', bg: '#eff6ff' },
  Received: { label: 'Received · in stock', color: '#16a34a', bg: '#f0fdf4' },
  Cancelled: { label: 'Cancelled', color: '#64748b', bg: '#f1f5f9' },
};
const PAY_STATUS: Record<string, { label: string; color: string }> = {
  Unpaid: { label: 'Not paid', color: '#b91c1c' },
  PartlyPaid: { label: 'Part paid', color: '#b45309' },
  Paid: { label: 'Paid', color: '#16a34a' },
};

interface PoItemRow {
  productId?: number;
  itemName: string;
  itemType: string;
  quantity: number;
  unitCostPrice: number;
  originalCostPrice?: number;
  currentSellingPrice?: number;
  newSellingPrice?: number;
  updateCatalogSellingPrice?: boolean;
}

export const PurchasesVendorsView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<'orders' | 'vendors'>('orders');

  // Purchase Orders State
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Vendors State
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorsLoading, setVendorsLoading] = useState(true);
  const [vendorSearch, setVendorSearch] = useState('');

  // Products catalog for PO line item selection
  const [products, setProducts] = useState<Product[]>([]);

  // Create PO Modal State
  const [showPoModal, setShowPoModal] = useState(false);
  const [poVendorId, setPoVendorId] = useState<number>(0);
  const [poOrderDate, setPoOrderDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  );
  const [poStaffName, setPoStaffName] = useState('Ajin (Admin)');
  const [poNotes, setPoNotes] = useState('');
  const [shippingCharges, setShippingCharges] = useState<number>(0);
  const [otherCharges, setOtherCharges] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  const [poItems, setPoItems] = useState<PoItemRow[]>([
    {
      productId: undefined,
      itemName: '',
      itemType: 'Accessory',
      quantity: 10,
      unitCostPrice: 0,
      originalCostPrice: 0,
      currentSellingPrice: 0,
      newSellingPrice: 0,
      updateCatalogSellingPrice: false,
    },
  ]);
  const [poSubmitting, setPoSubmitting] = useState(false);
  // Goods are already here (bought at the counter / delivered with the bill): add to stock now
  const [poReceiveNow, setPoReceiveNow] = useState(false);

  // Actions inside the PO details window
  const [receiveQty, setReceiveQty] = useState<Record<number, number>>({});
  const [poPayAmount, setPoPayAmount] = useState('');
  const [poActionBusy, setPoActionBusy] = useState(false);
  const [poActionMsg, setPoActionMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // View PO Details Modal State
  const [viewingPo, setViewingPo] = useState<PurchaseOrder | null>(null);

  // Vendor Add/Edit Modal State
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [vendorName, setVendorName] = useState('');
  const [vendorContact, setVendorContact] = useState('');
  const [vendorPhone, setVendorPhone] = useState('');
  const [vendorEmail, setVendorEmail] = useState('');
  const [vendorAddress, setVendorAddress] = useState('');
  const [vendorGst, setVendorGst] = useState('');
  const [vendorSubmitting, setVendorSubmitting] = useState(false);

  useEffect(() => {
    loadVendors();
    loadOrders();
    loadProducts();
  }, []);

  const loadVendors = async () => {
    try {
      setVendorsLoading(true);
      const data = await vendorsApi.getAll();
      setVendors(data);
      if (data.length > 0 && poVendorId === 0) {
        setPoVendorId(data[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load vendors:', err);
    } finally {
      setVendorsLoading(false);
    }
  };

  const loadOrders = async () => {
    try {
      setOrdersLoading(true);
      const data = await purchaseOrdersApi.getAll();
      setOrders(data);
    } catch (err: any) {
      console.error('Failed to load purchase orders:', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const data = await productsApi.getAll();
      setProducts(data);
    } catch (err: any) {
      console.error('Failed to load products for PO:', err);
    }
  };

  // PO Line Items Handlers
  const handleAddPoItem = () => {
    setPoItems((prev) => [
      ...prev,
      {
        productId: undefined,
        itemName: '',
        itemType: 'Accessory',
        quantity: 5,
        unitCostPrice: 0,
        originalCostPrice: 0,
        currentSellingPrice: 0,
        newSellingPrice: 0,
        updateCatalogSellingPrice: false,
      },
    ]);
  };

  const handleRemovePoItem = (index: number) => {
    if (poItems.length <= 1) return;
    setPoItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleProductSelect = (index: number, prodIdStr: string) => {
    const prodId = Number(prodIdStr);
    const prod = products.find((p) => p.id === prodId);
    setPoItems((prev) => {
      const copy = [...prev];
      if (prod) {
        const initialCost = prod.costPrice || Math.round(prod.price * 0.6);
        copy[index] = {
          productId: prod.id,
          itemName: prod.name,
          itemType: prod.itemType || 'Accessory',
          quantity: copy[index].quantity || 1,
          unitCostPrice: initialCost,
          originalCostPrice: prod.costPrice || 0,
          currentSellingPrice: prod.price || 0,
          newSellingPrice: prod.price || 0,
          updateCatalogSellingPrice: false,
        };
      } else {
        copy[index] = {
          ...copy[index],
          productId: undefined,
          originalCostPrice: 0,
          currentSellingPrice: 0,
          newSellingPrice: 0,
          updateCatalogSellingPrice: false,
        };
      }
      return copy;
    });
  };

  const handlePoItemChange = (
    index: number,
    field: keyof PoItemRow,
    value: any,
  ) => {
    setPoItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Financial Calculations
  const calculateItemsSubtotal = () => {
    return poItems.reduce((sum, item) => {
      const qty = Number(item.quantity) || 0;
      const cost = Number(item.unitCostPrice) || 0;
      return sum + qty * cost;
    }, 0);
  };

  const calculateGrandTotal = () => {
    const sub = calculateItemsSubtotal();
    const ship = Number(shippingCharges) || 0;
    const other = Number(otherCharges) || 0;
    const disc = Number(discountAmount) || 0;
    return Math.max(0, sub + ship + other - disc);
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poVendorId) {
      alert('Please select a wholesale vendor.');
      return;
    }

    const invalidItem = poItems.find(
      (item) =>
        !item.itemName.trim() || item.quantity <= 0 || item.unitCostPrice < 0,
    );
    if (invalidItem) {
      alert(
        'Please verify all line items: valid item name, positive quantity, and cost price are required.',
      );
      return;
    }

    try {
      setPoSubmitting(true);
      await purchaseOrdersApi.create({
        vendorId: poVendorId,
        orderDate: poOrderDate,
        notes: poNotes,
        staffName: poStaffName,
        shippingCharges: Number(shippingCharges) || 0,
        otherCharges: Number(otherCharges) || 0,
        discountAmount: Number(discountAmount) || 0,
        receiveNow: poReceiveNow,
        items: poItems.map((item) => ({
          productId: item.productId,
          itemName: item.itemName,
          itemType: item.itemType,
          quantity: Number(item.quantity),
          unitCostPrice: Number(item.unitCostPrice),
          newSellingPrice:
            item.updateCatalogSellingPrice && item.newSellingPrice && item.newSellingPrice > 0
              ? Number(item.newSellingPrice)
              : undefined,
        })),
      });

      alert(
        poReceiveNow
          ? 'Purchase order saved and the goods were added to stock.'
          : 'Purchase order saved as "Waiting for goods". When the delivery arrives, open the order and tap "Receive goods" to add it to stock.',
      );
      setShowPoModal(false);
      setPoReceiveNow(false);

      // Reset form
      setPoItems([
        {
          productId: undefined,
          itemName: '',
          itemType: 'Accessory',
          quantity: 10,
          unitCostPrice: 0,
          originalCostPrice: 0,
          currentSellingPrice: 0,
          newSellingPrice: 0,
          updateCatalogSellingPrice: false,
        },
      ]);
      setShippingCharges(0);
      setOtherCharges(0);
      setDiscountAmount(0);
      setPoNotes('');

      // Reload orders and updated products catalog
      loadOrders();
      loadProducts();
    } catch (err: any) {
      alert(err.message || 'Error generating purchase order');
    } finally {
      setPoSubmitting(false);
    }
  };

  // ---- Purchase order details: receive goods / cancel / pay supplier ----
  const openPoDetails = (po: PurchaseOrder) => {
    setViewingPo(po);
    setPoActionMsg(null);
    setPoPayAmount('');
    // Default each line to what is still outstanding
    const qty: Record<number, number> = {};
    po.items?.forEach((it) => {
      if (it.id != null) qty[it.id] = Math.max(0, it.quantity - (it.receivedQuantity ?? 0));
    });
    setReceiveQty(qty);
  };

  const runPoAction = async (
    fn: () => Promise<PurchaseOrder>,
    successText: string,
  ) => {
    try {
      setPoActionBusy(true);
      setPoActionMsg(null);
      const updated = await fn();
      openPoDetails(updated);
      setPoActionMsg({ ok: true, text: successText });
      loadOrders();
      loadProducts();
    } catch (err: any) {
      setPoActionMsg({ ok: false, text: err.message || 'Something went wrong.' });
    } finally {
      setPoActionBusy(false);
    }
  };

  // Vendor Save / Update
  const openAddVendorModal = () => {
    setEditingVendor(null);
    setVendorName('');
    setVendorContact('');
    setVendorPhone('');
    setVendorEmail('');
    setVendorAddress('');
    setVendorGst('');
    setShowVendorModal(true);
  };

  const openEditVendorModal = (v: Vendor) => {
    setEditingVendor(v);
    setVendorName(v.name);
    setVendorContact(v.contactPerson || '');
    setVendorPhone(v.phoneNumber || '');
    setVendorEmail(v.email || '');
    setVendorAddress(v.address || '');
    setVendorGst(v.gstNumber || '');
    setShowVendorModal(true);
  };

  const handleSaveVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorName.trim()) {
      alert('Vendor company name is required.');
      return;
    }

    try {
      setVendorSubmitting(true);
      const payload = {
        name: vendorName.trim(),
        contactPerson: vendorContact.trim(),
        phoneNumber: vendorPhone.trim(),
        email: vendorEmail.trim(),
        address: vendorAddress.trim(),
        gstNumber: vendorGst.trim(),
        isActive: true,
      };

      if (editingVendor) {
        await vendorsApi.update(editingVendor.id, payload);
      } else {
        await vendorsApi.create(payload);
      }

      setShowVendorModal(false);
      loadVendors();
    } catch (err: any) {
      alert(err.message || 'Error saving vendor profile');
    } finally {
      setVendorSubmitting(false);
    }
  };

  const handleDeleteVendor = async (id: number) => {
    if (confirm('Are you sure you want to delete this vendor record?')) {
      try {
        await vendorsApi.delete(id);
        loadVendors();
      } catch (err: any) {
        alert(err.message || 'Error deleting vendor');
      }
    }
  };

  // Calculations for KPIs
  const totalPoSpend = orders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalUnitsProcured = orders.reduce(
    (sum, o) => sum + (o.items?.reduce((s, i) => s + i.quantity, 0) || 0),
    0,
  );

  // Selected vendor object for quick details preview in Create PO modal
  const selectedVendor = vendors.find((v) => v.id === poVendorId);

  // Filtered lists
  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.poNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.vendorName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      (o.notes && o.notes.toLowerCase().includes(orderSearch.toLowerCase()));
    if (!matchesSearch) return false;
    if (selectedStatus === 'All') return true;
    return o.status === selectedStatus;
  });

  const filteredVendors = vendors.filter((v) => {
    return (
      v.name.toLowerCase().includes(vendorSearch.toLowerCase()) ||
      (v.contactPerson &&
        v.contactPerson.toLowerCase().includes(vendorSearch.toLowerCase())) ||
      (v.phoneNumber && v.phoneNumber.includes(vendorSearch)) ||
      (v.gstNumber &&
        v.gstNumber.toLowerCase().includes(vendorSearch.toLowerCase()))
    );
  });

  return (
    <div className="master-page-container">
      {/* Top Header */}
      <div className="master-header">
        <div className="master-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: '#fef2f2',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Truck size={20} />
            </div>
            <div>
              <h2>Procurement &amp; Vendor Management</h2>
              <p>
                Wholesale purchase orders with dynamic price change adjustments,
                automatic stock replenishment, and vendor ledger.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {activeSubTab === 'orders' ? (
            <button
              type="button"
              className="primary-action-btn"
              onClick={() => setShowPoModal(true)}
            >
              <Plus size={16} />
              <span>+ Create Purchase Order</span>
            </button>
          ) : (
            <button
              type="button"
              className="primary-action-btn"
              onClick={openAddVendorModal}
            >
              <Plus size={16} />
              <span>+ Add New Vendor</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab Switcher Capsule Bar */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <div className="category-filter-bar">
          <button
            type="button"
            className={`cat-pill ${activeSubTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('orders')}
          >
            <FileText size={14} />
            <span>Purchase Orders ({orders.length})</span>
          </button>
          <button
            type="button"
            className={`cat-pill ${activeSubTab === 'vendors' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('vendors')}
          >
            <Building size={14} />
            <span>Wholesale Vendors ({vendors.length})</span>
          </button>
        </div>

        <button
          type="button"
          className="refresh-btn"
          style={{ marginLeft: 'auto' }}
          onClick={() => {
            loadOrders();
            loadVendors();
            loadProducts();
          }}
          title="Refresh Data"
        >
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-title">Total Purchase Orders</span>
          <span className="kpi-value">{orders.length}</span>
          <span className="kpi-sub">Inward Stock Invoices</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title">Procured Stock Spend</span>
          <span className="kpi-value" style={{ color: '#0f172a' }}>
            ₹ {totalPoSpend.toLocaleString('en-IN')}
          </span>
          <span className="kpi-sub">Wholesale Purchase Value</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title">Units Added to Stock</span>
          <span className="kpi-value" style={{ color: '#16a34a' }}>
            {totalUnitsProcured} Units
          </span>
          <span className="kpi-sub">Auto-Added to Inventory</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title">Registered Suppliers</span>
          <span className="kpi-value" style={{ color: '#ef4444' }}>
            {vendors.length} Vendors
          </span>
          <span className="kpi-sub">Verified Wholesale Partners</span>
        </div>
      </div>

      {/* ===================== TAB 1: PURCHASE ORDERS ===================== */}
      {activeSubTab === 'orders' && (
        <div>
          {/* Filter Bar */}
          <div
            style={{
              display: 'flex',
              gap: 12,
              alignItems: 'center',
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <div className="search-box-container" style={{ width: 340 }}>
              <Search size={14} className="search-icon-pos" />
              <input
                type="text"
                className="search-input"
                placeholder="Search PO #, vendor or notes..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              {['All', 'Ordered', 'PartiallyReceived', 'Received', 'Cancelled'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`cat-pill ${selectedStatus === st ? 'active' : ''}`}
                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  onClick={() => setSelectedStatus(st)}
                >
                  <span>{st === 'All' ? 'All' : PO_STATUS[st].label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Orders Data Table */}
          <div className="data-table-card">
            <div className="table-responsive">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>PO #</th>
                    <th>Date</th>
                    <th>Vendor / Supplier</th>
                    <th>Items Ordered</th>
                    <th>Total Units</th>
                    <th>Total Spend (₹)</th>
                    <th>Status</th>
                    <th>Created By</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {ordersLoading ? (
                    <tr>
                      <td
                        colSpan={9}
                        style={{
                          textAlign: 'center',
                          padding: 30,
                          color: '#94a3b8',
                        }}
                      >
                        Loading purchase orders...
                      </td>
                    </tr>
                  ) : filteredOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        style={{
                          textAlign: 'center',
                          padding: 30,
                          color: '#94a3b8',
                        }}
                      >
                        No purchase orders found. Click "+ Create Purchase Order"
                        to replenish stock!
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((po) => {
                      const totalUnits =
                        po.items?.reduce((s, i) => s + i.quantity, 0) || 0;
                      return (
                        <tr key={po.id}>
                          <td>
                            <span style={{ fontWeight: 700, color: '#ef4444' }}>
                              {po.poNumber}
                            </span>
                          </td>
                          <td style={{ color: '#64748b', fontSize: '0.85rem' }}>
                            {new Date(po.orderDate).toLocaleDateString(
                              'en-IN',
                              {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              },
                            )}
                          </td>
                          <td>
                            <div
                              style={{ fontWeight: 600, color: '#0f172a' }}
                            >
                              {po.vendorName}
                            </div>
                          </td>
                          <td>
                            <div
                              style={{ fontSize: '0.82rem', color: '#475569' }}
                            >
                              {po.items && po.items.length > 0 ? (
                                <span>
                                  {po.items[0].itemName}
                                  {po.items.length > 1 && (
                                    <span style={{ color: '#94a3b8' }}>
                                      {' '}
                                      +{po.items.length - 1} more items
                                    </span>
                                  )}
                                </span>
                              ) : (
                                '-'
                              )}
                            </div>
                          </td>
                          <td>
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>
                              {totalUnits} units
                            </span>
                          </td>
                          <td>
                            <span style={{ fontWeight: 700, color: '#0f172a' }}>
                              ₹ {po.totalAmount.toLocaleString('en-IN')}
                            </span>
                          </td>
                          <td>
                            {(() => {
                              const st = PO_STATUS[po.status] || PO_STATUS.Received;
                              const pay = PAY_STATUS[po.paymentStatus || 'Unpaid'];
                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      background: st.bg,
                                      color: st.color,
                                      padding: '3px 8px',
                                      borderRadius: 12,
                                      fontSize: '0.75rem',
                                      fontWeight: 600,
                                      width: 'fit-content',
                                    }}
                                  >
                                    {po.status === 'Received' && <CheckCircle2 size={12} />}
                                    {st.label}
                                  </span>
                                  {po.status !== 'Cancelled' && pay && (
                                    <span style={{ fontSize: '0.72rem', color: pay.color, fontWeight: 600 }}>
                                      {pay.label}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td style={{ color: '#64748b', fontSize: '0.82rem' }}>
                            {po.createdByStaff || 'Admin'}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="view-action-btn"
                              onClick={() => openPoDetails(po)}
                              title={
                                po.status === 'Ordered' || po.status === 'PartiallyReceived'
                                  ? 'Open to receive goods'
                                  : 'View full PO details'
                              }
                            >
                              <Eye size={14} />
                              <span>
                                {po.status === 'Ordered' || po.status === 'PartiallyReceived'
                                  ? 'Receive'
                                  : 'View'}
                              </span>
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
        </div>
      )}

      {/* ===================== TAB 2: VENDORS MASTER ===================== */}
      {activeSubTab === 'vendors' && (
        <div>
          {/* Filter Bar */}
          <div
            style={{
              display: 'flex',
              gap: 12,
              alignItems: 'center',
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <div className="search-box-container" style={{ width: 340 }}>
              <Search size={14} className="search-icon-pos" />
              <input
                type="text"
                className="search-input"
                placeholder="Search vendor name, phone, GST..."
                value={vendorSearch}
                onChange={(e) => setVendorSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Vendors Data Table */}
          <div className="data-table-card">
            <div className="table-responsive">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Vendor Name</th>
                    <th>Contact Person</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>GSTIN</th>
                    <th>Address</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendorsLoading ? (
                    <tr>
                      <td
                        colSpan={8}
                        style={{
                          textAlign: 'center',
                          padding: 30,
                          color: '#94a3b8',
                        }}
                      >
                        Loading vendors...
                      </td>
                    </tr>
                  ) : filteredVendors.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        style={{
                          textAlign: 'center',
                          padding: 30,
                          color: '#94a3b8',
                        }}
                      >
                        No vendors found. Click "+ Add New Vendor" to create
                        one.
                      </td>
                    </tr>
                  ) : (
                    filteredVendors.map((v) => (
                      <tr key={v.id}>
                        <td>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <div
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 8,
                                background: '#fef2f2',
                                color: '#ef4444',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 700,
                                fontSize: '0.85rem',
                              }}
                            >
                              {v.name.charAt(0).toUpperCase()}
                            </div>
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>
                              {v.name}
                            </span>
                          </div>
                        </td>
                        <td style={{ color: '#475569' }}>
                          {v.contactPerson || '-'}
                        </td>
                        <td>
                          {v.phoneNumber ? (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 4,
                                color: '#0f172a',
                              }}
                            >
                              <Phone size={12} style={{ color: '#64748b' }} />
                              <span>{v.phoneNumber}</span>
                            </div>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>
                          {v.email ? (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 4,
                                color: '#0f172a',
                              }}
                            >
                              <Mail size={12} style={{ color: '#64748b' }} />
                              <span>{v.email}</span>
                            </div>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>
                          {v.gstNumber ? (
                            <span
                              style={{
                                fontFamily: 'monospace',
                                background: '#f1f5f9',
                                padding: '2px 6px',
                                borderRadius: 4,
                                fontSize: '0.8rem',
                              }}
                            >
                              {v.gstNumber}
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td
                          style={{
                            color: '#64748b',
                            fontSize: '0.82rem',
                            maxWidth: 200,
                          }}
                        >
                          {v.address ? (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <MapPin
                                size={12}
                                style={{ color: '#64748b', flexShrink: 0 }}
                              />
                              <span
                                style={{
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {v.address}
                              </span>
                            </div>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 8px',
                              borderRadius: 12,
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              background: '#f0fdf4',
                              color: '#16a34a',
                            }}
                          >
                            Active
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              type="button"
                              className="view-action-btn"
                              onClick={() => openEditVendorModal(v)}
                              title="Edit Vendor Details"
                            >
                              <Edit2 size={13} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="view-action-btn"
                              style={{
                                color: '#ef4444',
                                borderColor: '#fca5a5',
                              }}
                              onClick={() => handleDeleteVendor(v.id)}
                              title="Delete Vendor"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================== LUXURY CREATE PURCHASE ORDER MODAL ===================== */}
      {showPoModal && (
        <div className="modal-overlay" onClick={() => setShowPoModal(false)}>
          <div
            className="modal-content"
            style={{
              maxWidth: 960,
              maxHeight: '92vh',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Luxury Header */}
            <div
              className="modal-header"
              style={{
                background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                color: '#ffffff',
                padding: '16px 24px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Truck size={22} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '1.25rem',
                        fontWeight: 700,
                        color: '#ffffff',
                      }}
                    >
                      New Purchase Order &amp; Stock Inward
                    </h3>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        background: '#ef4444',
                        color: '#ffffff',
                        padding: '2px 8px',
                        borderRadius: 9999,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                      }}
                    >
                      Live Pricing Engine
                    </span>
                  </div>
                  <p
                    style={{
                      margin: '3px 0 0',
                      fontSize: '0.8rem',
                      color: '#94a3b8',
                    }}
                  >
                    Adjust unit wholesale costs, track price inflation/savings,
                    set selling margins, and record additional freight charges.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                style={{
                  color: '#94a3b8',
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '50%',
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 'none',
                  cursor: 'pointer',
                }}
                onClick={() => setShowPoModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreatePo}>
              <div
                className="modal-body"
                style={{
                  maxHeight: 'calc(92vh - 150px)',
                  overflowY: 'auto',
                  padding: '20px 24px',
                  background: '#f8fafc',
                }}
              >
                {/* Section 1: Order Metadata & Vendor Card */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.8fr 1fr 1fr',
                    gap: 14,
                    background: '#ffffff',
                    padding: '14px 16px',
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    marginBottom: 16,
                  }}
                >
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label
                      className="form-label"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 700,
                      }}
                    >
                      <Building size={14} style={{ color: '#ef4444' }} />
                      <span>Wholesale Vendor / Supplier *</span>
                    </label>
                    <select
                      className="form-select"
                      value={poVendorId}
                      onChange={(e) => setPoVendorId(Number(e.target.value))}
                      required
                      style={{ fontWeight: 600 }}
                    >
                      {vendors.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} {v.contactPerson ? `• ${v.contactPerson}` : ''}
                        </option>
                      ))}
                    </select>

                    {selectedVendor && (
                      <div
                        style={{
                          fontSize: '0.73rem',
                          color: '#64748b',
                          marginTop: 4,
                          display: 'flex',
                          gap: 12,
                          flexWrap: 'wrap',
                        }}
                      >
                        {selectedVendor.phoneNumber && (
                          <span>📞 {selectedVendor.phoneNumber}</span>
                        )}
                        {selectedVendor.gstNumber && (
                          <span>GSTIN: {selectedVendor.gstNumber}</span>
                        )}
                        {selectedVendor.address && (
                          <span>📍 {selectedVendor.address}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label
                      className="form-label"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 700,
                      }}
                    >
                      <Calendar size={14} style={{ color: '#64748b' }} />
                      <span>Purchase Order Date</span>
                    </label>
                    <input
                      type="date"
                      className="form-input"
                      value={poOrderDate}
                      onChange={(e) => setPoOrderDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label
                      className="form-label"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 700,
                      }}
                    >
                      <UserCheck size={14} style={{ color: '#64748b' }} />
                      <span>Inward Staff Name</span>
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      value={poStaffName}
                      onChange={(e) => setPoStaffName(e.target.value)}
                    />
                  </div>
                </div>

                {/* Section 2: Interactive Line Items Builder with Price Adjustments */}
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    padding: '16px',
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 12,
                      paddingBottom: 10,
                      borderBottom: '1px solid #f1f5f9',
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: '0.95rem',
                          color: '#0f172a',
                        }}
                      >
                        Procured Products &amp; Price Change Calculator
                      </span>
                      <p
                        style={{
                          margin: '2px 0 0',
                          fontSize: '0.75rem',
                          color: '#64748b',
                        }}
                      >
                        Adjust unit cost prices if wholesale rates fluctuated.
                        Check 'Update Catalog Rate' to sync customer selling
                        prices.
                      </p>
                    </div>

                    <button
                      type="button"
                      className="cat-pill"
                      style={{
                        padding: '6px 14px',
                        fontSize: '0.8rem',
                        background: '#fef2f2',
                        color: '#ef4444',
                        borderColor: '#fca5a5',
                        fontWeight: 700,
                      }}
                      onClick={handleAddPoItem}
                    >
                      <Plus size={14} />
                      <span>+ Add Line Item</span>
                    </button>
                  </div>

                  <div
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: 10,
                      overflow: 'hidden',
                    }}
                  >
                    <table className="custom-table" style={{ margin: 0 }}>
                      <thead>
                        <tr style={{ background: '#f8fafc' }}>
                          <th style={{ width: '30%' }}>
                            Product / Item Name
                          </th>
                          <th style={{ width: '12%' }}>Type</th>
                          <th style={{ width: '12%' }}>Quantity</th>
                          <th style={{ width: '18%' }}>
                            Unit Cost (₹) &amp; Variance
                          </th>
                          <th style={{ width: '18%' }}>
                            Selling Price &amp; Margin
                          </th>
                          <th style={{ width: '10%', textAlign: 'right' }}>
                            Line Total (₹)
                          </th>
                          <th style={{ width: '4%' }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {poItems.map((item, idx) => {
                          const lineTotal =
                            (Number(item.quantity) || 0) *
                            (Number(item.unitCostPrice) || 0);

                          // Calculate price fluctuation vs existing cost price
                          const origCost = item.originalCostPrice || 0;
                          const currentCost = Number(item.unitCostPrice) || 0;
                          const costDiff = currentCost - origCost;
                          const costDiffPct =
                            origCost > 0
                              ? Math.round((costDiff / origCost) * 100)
                              : 0;

                          // Margin calculation
                          const sellRate =
                            Number(item.newSellingPrice) ||
                            item.currentSellingPrice ||
                            0;
                          const marginAmt = sellRate - currentCost;
                          const marginPct =
                            sellRate > 0
                              ? Math.round((marginAmt / sellRate) * 100)
                              : 0;

                          return (
                            <tr
                              key={idx}
                              style={{
                                background: idx % 2 === 1 ? '#fafafa' : '#ffffff',
                              }}
                            >
                              {/* Product Selector / Name */}
                              <td>
                                <select
                                  className="form-select"
                                  style={{
                                    padding: '5px 8px',
                                    fontSize: '0.8rem',
                                    marginBottom: 4,
                                    borderColor: item.productId
                                      ? '#cbd5e1'
                                      : '#fca5a5',
                                  }}
                                  value={item.productId || ''}
                                  onChange={(e) =>
                                    handleProductSelect(idx, e.target.value)
                                  }
                                >
                                  <option value="">
                                    -- Select Existing Catalog Product --
                                  </option>
                                  {products.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name} (Stock: {p.stockQuantity} | Cost:
                                      ₹{p.costPrice} | Rate: ₹{p.price})
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="text"
                                  className="form-input"
                                  style={{
                                    padding: '5px 8px',
                                    fontSize: '0.8rem',
                                  }}
                                  placeholder="Or enter custom item name"
                                  value={item.itemName}
                                  onChange={(e) =>
                                    handlePoItemChange(
                                      idx,
                                      'itemName',
                                      e.target.value,
                                    )
                                  }
                                  required
                                />
                              </td>

                              {/* Item Type */}
                              <td>
                                <select
                                  className="form-select"
                                  style={{
                                    padding: '5px 6px',
                                    fontSize: '0.78rem',
                                  }}
                                  value={item.itemType}
                                  onChange={(e) =>
                                    handlePoItemChange(
                                      idx,
                                      'itemType',
                                      e.target.value,
                                    )
                                  }
                                >
                                  <option value="Accessory">Accessory</option>
                                  <option value="UsedCar">Used Car</option>
                                </select>
                              </td>

                              {/* Quantity Stepper */}
                              <td>
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 3,
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePoItemChange(
                                        idx,
                                        'quantity',
                                        Math.max(1, (item.quantity || 1) - 1),
                                      )
                                    }
                                    style={{
                                      width: 24,
                                      height: 28,
                                      border: '1px solid #cbd5e1',
                                      background: '#f1f5f9',
                                      borderRadius: 4,
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <Minus size={11} />
                                  </button>
                                  <input
                                    type="number"
                                    min="1"
                                    className="form-input"
                                    style={{
                                      padding: '5px 6px',
                                      fontSize: '0.82rem',
                                      textAlign: 'center',
                                      fontWeight: 600,
                                      width: 50,
                                    }}
                                    value={item.quantity}
                                    onChange={(e) =>
                                      handlePoItemChange(
                                        idx,
                                        'quantity',
                                        Number(e.target.value),
                                      )
                                    }
                                    required
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePoItemChange(
                                        idx,
                                        'quantity',
                                        (item.quantity || 1) + 1,
                                      )
                                    }
                                    style={{
                                      width: 24,
                                      height: 28,
                                      border: '1px solid #cbd5e1',
                                      background: '#f1f5f9',
                                      borderRadius: 4,
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <Plus size={11} />
                                  </button>
                                </div>
                              </td>

                              {/* Unit Cost Price with Variance Indicator */}
                              <td>
                                <div
                                  style={{
                                    position: 'relative',
                                    marginBottom: 3,
                                  }}
                                >
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    className="form-input"
                                    style={{
                                      padding: '5px 8px',
                                      fontSize: '0.85rem',
                                      fontWeight: 700,
                                      color: '#0f172a',
                                      borderColor:
                                        costDiff > 0
                                          ? '#f59e0b'
                                          : costDiff < 0
                                            ? '#10b981'
                                            : '#cbd5e1',
                                    }}
                                    value={item.unitCostPrice}
                                    onChange={(e) =>
                                      handlePoItemChange(
                                        idx,
                                        'unitCostPrice',
                                        Number(e.target.value),
                                      )
                                    }
                                    required
                                  />
                                </div>

                                {/* Price Increase or Decrease Indicator Chip */}
                                {origCost > 0 && (
                                  <div style={{ fontSize: '0.7rem' }}>
                                    {costDiff > 0 ? (
                                      <span
                                        style={{
                                          color: '#b45309',
                                          background: '#fef3c7',
                                          padding: '1px 5px',
                                          borderRadius: 4,
                                          fontWeight: 700,
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 2,
                                        }}
                                        title={`Wholesale cost increased by ₹${costDiff} from ₹${origCost}`}
                                      >
                                        <TrendingUp size={10} /> +₹{costDiff} (+
                                        {costDiffPct}%)
                                      </span>
                                    ) : costDiff < 0 ? (
                                      <span
                                        style={{
                                          color: '#047857',
                                          background: '#d1fae5',
                                          padding: '1px 5px',
                                          borderRadius: 4,
                                          fontWeight: 700,
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 2,
                                        }}
                                        title={`Wholesale cost decreased by ₹${Math.abs(costDiff)} from ₹${origCost}`}
                                      >
                                        <TrendingDown size={10} /> -₹
                                        {Math.abs(costDiff)} ({costDiffPct}%)
                                      </span>
                                    ) : (
                                      <span
                                        style={{
                                          color: '#64748b',
                                          fontSize: '0.68rem',
                                        }}
                                      >
                                        Same as current cost (₹{origCost})
                                      </span>
                                    )}
                                  </div>
                                )}
                              </td>

                              {/* Selling Price Adjustment & Margin */}
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  className="form-input"
                                  style={{
                                    padding: '5px 8px',
                                    fontSize: '0.85rem',
                                    marginBottom: 3,
                                  }}
                                  placeholder="Selling Rate"
                                  value={item.newSellingPrice || ''}
                                  onChange={(e) =>
                                    handlePoItemChange(
                                      idx,
                                      'newSellingPrice',
                                      Number(e.target.value),
                                    )
                                  }
                                />

                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    fontSize: '0.7rem',
                                  }}
                                >
                                  {sellRate > 0 && (
                                    <span
                                      style={{
                                        color: marginPct >= 20 ? '#15803d' : '#ca8a04',
                                        background:
                                          marginPct >= 20 ? '#f0fdf4' : '#fefce8',
                                        padding: '1px 5px',
                                        borderRadius: 4,
                                        fontWeight: 700,
                                      }}
                                    >
                                      {marginPct}% Margin
                                    </span>
                                  )}

                                  {item.productId && (
                                    <label
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 3,
                                        cursor: 'pointer',
                                        color: '#475569',
                                        fontSize: '0.68rem',
                                      }}
                                      title="Update this selling price in the store product catalog"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={
                                          item.updateCatalogSellingPrice || false
                                        }
                                        onChange={(e) =>
                                          handlePoItemChange(
                                            idx,
                                            'updateCatalogSellingPrice',
                                            e.target.checked,
                                          )
                                        }
                                      />
                                      <span>Sync Rate</span>
                                    </label>
                                  )}
                                </div>
                              </td>

                              {/* Line Total */}
                              <td
                                style={{
                                  textAlign: 'right',
                                  fontWeight: 700,
                                  color: '#0f172a',
                                  fontSize: '0.88rem',
                                }}
                              >
                                ₹ {lineTotal.toLocaleString('en-IN')}
                              </td>

                              {/* Remove Line Item */}
                              <td style={{ textAlign: 'center' }}>
                                {poItems.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemovePoItem(idx)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#94a3b8',
                                      cursor: 'pointer',
                                      padding: 4,
                                      borderRadius: 4,
                                    }}
                                    title="Remove this line item"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 3: Bottom Split Area - Order Charges & Grand Total Breakdown */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.2fr 1fr',
                    gap: 16,
                  }}
                >
                  {/* Left Column: Delivery Notes & Inventory Auto-sync Banner */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {/* Auto Sync Feature Card */}
                    <div
                      style={{
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        borderRadius: 10,
                        padding: '12px 14px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          color: '#166534',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          marginBottom: 4,
                        }}
                      >
                        <Sparkles size={15} style={{ color: '#16a34a' }} />
                        <span>Automatic Inventory &amp; Rate Synchronization</span>
                      </div>
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: '#166534',
                          lineHeight: 1.45,
                        }}
                      >
                        &bull; <strong>Stock Quantities:</strong> Immediately
                        incremented for each catalog item upon saving.
                        <br />
                        &bull; <strong>Cost Price:</strong> Updated to the newly
                        entered unit wholesale cost.
                        <br />
                        &bull; <strong>Catalog Selling Rate:</strong> Auto-updated
                        for items with "Sync Rate" checked.
                      </div>
                    </div>

                    {/* Order Notes */}
                    <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
                      <label
                        className="form-label"
                        style={{ fontSize: '0.8rem', fontWeight: 600 }}
                      >
                        Delivery Remarks / Invoice Memo (Optional)
                      </label>
                      <textarea
                        className="form-textarea"
                        rows={3}
                        placeholder="e.g. Inward batch verified at warehouse; freight charges included; invoice #8820."
                        value={poNotes}
                        onChange={(e) => setPoNotes(e.target.value)}
                        style={{ fontSize: '0.8rem' }}
                      />
                    </div>
                  </div>

                  {/* Right Column: Financial Charges & Grand Total Card */}
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: 12,
                      padding: '16px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        color: '#0f172a',
                        display: 'block',
                        marginBottom: 10,
                        paddingBottom: 6,
                        borderBottom: '1px solid #f1f5f9',
                      }}
                    >
                      Cost &amp; Freight Breakdown
                    </span>

                    {/* Items Subtotal */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.83rem',
                        marginBottom: 8,
                        color: '#475569',
                      }}
                    >
                      <span>Line Items Subtotal:</span>
                      <strong style={{ color: '#0f172a' }}>
                        ₹ {calculateItemsSubtotal().toLocaleString('en-IN')}
                      </strong>
                    </div>

                    {/* Shipping / Freight Charges (+ / -) */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.83rem',
                        marginBottom: 8,
                      }}
                    >
                      <label
                        style={{
                          color: '#475569',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <span>(+) Shipping &amp; Freight:</span>
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ color: '#94a3b8' }}>₹</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="form-input"
                          style={{
                            width: 100,
                            padding: '4px 8px',
                            textAlign: 'right',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                          }}
                          value={shippingCharges}
                          onChange={(e) =>
                            setShippingCharges(Number(e.target.value))
                          }
                        />
                      </div>
                    </div>

                    {/* Handling / Packaging Charges */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.83rem',
                        marginBottom: 8,
                      }}
                    >
                      <label style={{ color: '#475569' }}>
                        (+) Handling &amp; Packaging:
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ color: '#94a3b8' }}>₹</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="form-input"
                          style={{
                            width: 100,
                            padding: '4px 8px',
                            textAlign: 'right',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                          }}
                          value={otherCharges}
                          onChange={(e) =>
                            setOtherCharges(Number(e.target.value))
                          }
                        />
                      </div>
                    </div>

                    {/* Vendor Discount / Concession (-) */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.83rem',
                        marginBottom: 12,
                      }}
                    >
                      <label style={{ color: '#16a34a', fontWeight: 600 }}>
                        (-) Vendor Discount / Concession:
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ color: '#16a34a' }}>- ₹</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          className="form-input"
                          style={{
                            width: 100,
                            padding: '4px 8px',
                            textAlign: 'right',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            borderColor: '#86efac',
                            color: '#16a34a',
                          }}
                          value={discountAmount}
                          onChange={(e) =>
                            setDiscountAmount(Number(e.target.value))
                          }
                        />
                      </div>
                    </div>

                    {/* Net Grand Total Banner */}
                    <div
                      style={{
                        background:
                          'linear-gradient(135deg, #fef2f2 0%, #fff1f2 100%)',
                        border: '1px solid #fecdd3',
                        borderRadius: 10,
                        padding: '10px 14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: '0.78rem',
                            color: '#9f1239',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            display: 'block',
                          }}
                        >
                          Net Payable PO Total
                        </span>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                          Includes all items &amp; freight
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '1.45rem',
                          fontWeight: 800,
                          color: '#e11d48',
                          letterSpacing: '-0.02em',
                        }}
                      >
                        ₹ {calculateGrandTotal().toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Action Buttons Footer */}
              <div
                className="modal-footer"
                style={{
                  background: '#ffffff',
                  padding: '14px 24px',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.8rem',
                    color: '#0f172a',
                    cursor: 'pointer',
                  }}
                  title="Tick this if the goods are already in the shop. Otherwise the order waits until you receive it."
                >
                  <input
                    type="checkbox"
                    checked={poReceiveNow}
                    onChange={(e) => setPoReceiveNow(e.target.checked)}
                  />
                  Goods already received: add to stock now
                </label>

                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  Total Items: <strong>{poItems.length} lines</strong> &bull; Total
                  Units:{' '}
                  <strong>
                    {poItems.reduce((s, i) => s + (Number(i.quantity) || 0), 0)}{' '}
                    units
                  </strong>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setShowPoModal(false)}
                    style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="primary-action-btn"
                    disabled={poSubmitting}
                    style={{
                      padding: '8px 22px',
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                      boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                    }}
                  >
                    {poSubmitting
                      ? 'Saving...'
                      : poReceiveNow
                        ? '✓ Save & add to stock'
                        : '✓ Save purchase order'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== VIEW PO DETAILS MODAL ===================== */}
      {viewingPo && (
        <div className="modal-overlay" onClick={() => setViewingPo(null)}>
          <div
            className="modal-content"
            style={{ maxWidth: 700, borderRadius: 14, overflow: 'hidden' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="modal-header"
              style={{
                background: '#0f172a',
                color: '#ffffff',
                padding: '16px 20px',
              }}
            >
              <div>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.2rem',
                    fontWeight: 700,
                    color: '#ffffff',
                  }}
                >
                  Purchase Order #{viewingPo.poNumber}
                </h3>
                <p
                  style={{
                    margin: '2px 0 0',
                    fontSize: '0.8rem',
                    color: '#94a3b8',
                  }}
                >
                  Ordered on{' '}
                  {new Date(viewingPo.orderDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}{' '}
                  &bull; Vendor: {viewingPo.vendorName}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                style={{ color: '#ffffff' }}
                onClick={() => setViewingPo(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ padding: '20px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  background: '#f8fafc',
                  borderRadius: 8,
                  marginBottom: 16,
                  fontSize: '0.85rem',
                  border: '1px solid #e2e8f0',
                }}
              >
                <div>
                  <span style={{ color: '#64748b' }}>Status: </span>
                  <strong style={{ color: (PO_STATUS[viewingPo.status] || PO_STATUS.Received).color }}>
                    {(PO_STATUS[viewingPo.status] || PO_STATUS.Received).label}
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>Recorded By: </span>
                  <strong>{viewingPo.createdByStaff || 'Admin'}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>Supplier payment: </span>
                  <strong style={{ color: PAY_STATUS[viewingPo.paymentStatus || 'Unpaid'].color }}>
                    {PAY_STATUS[viewingPo.paymentStatus || 'Unpaid'].label}
                    {(viewingPo.amountPaid ?? 0) > 0 &&
                      viewingPo.paymentStatus !== 'Paid' &&
                      ` (₹ ${(viewingPo.amountPaid ?? 0).toLocaleString('en-IN')} paid)`}
                  </strong>
                </div>
              </div>

              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Item Description</th>
                    <th>Type</th>
                    <th>Ordered</th>
                    <th>Received</th>
                    <th>Unit Cost</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {viewingPo.items?.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600 }}>{item.itemName}</td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '2px 6px',
                            borderRadius: 4,
                            background:
                              item.itemType === 'UsedCar'
                                ? '#fef2f2'
                                : '#f1f5f9',
                            color:
                              item.itemType === 'UsedCar'
                                ? '#ef4444'
                                : '#475569',
                          }}
                        >
                          {item.itemType}
                        </span>
                      </td>
                      <td>{item.quantity} units</td>
                      <td
                        style={{
                          color:
                            (item.receivedQuantity ?? 0) >= item.quantity
                              ? '#16a34a'
                              : '#b45309',
                          fontWeight: 600,
                        }}
                      >
                        {item.receivedQuantity ?? 0} / {item.quantity}
                      </td>
                      <td>
                        ₹ {(item.unitCostPrice || 0).toLocaleString('en-IN')}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        ₹{' '}
                        {(
                          item.totalCost ??
                          item.quantity * item.unitCostPrice
                        ).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Financial Charges Breakdown */}
              <div
                style={{
                  marginTop: 16,
                  padding: '12px 16px',
                  background: '#f8fafc',
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                }}
              >
                {viewingPo.subtotal && viewingPo.subtotal > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.83rem',
                      marginBottom: 4,
                      color: '#64748b',
                    }}
                  >
                    <span>Line Items Subtotal:</span>
                    <span>₹ {viewingPo.subtotal.toLocaleString('en-IN')}</span>
                  </div>
                ) : null}

                {viewingPo.shippingCharges && viewingPo.shippingCharges > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.83rem',
                      marginBottom: 4,
                      color: '#64748b',
                    }}
                  >
                    <span>(+) Shipping &amp; Freight:</span>
                    <span>
                      ₹ {viewingPo.shippingCharges.toLocaleString('en-IN')}
                    </span>
                  </div>
                ) : null}

                {viewingPo.otherCharges && viewingPo.otherCharges > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.83rem',
                      marginBottom: 4,
                      color: '#64748b',
                    }}
                  >
                    <span>(+) Handling / Packaging:</span>
                    <span>
                      ₹ {viewingPo.otherCharges.toLocaleString('en-IN')}
                    </span>
                  </div>
                ) : null}

                {viewingPo.discountAmount && viewingPo.discountAmount > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.83rem',
                      marginBottom: 4,
                      color: '#16a34a',
                    }}
                  >
                    <span>(-) Vendor Discount:</span>
                    <span>
                      - ₹ {viewingPo.discountAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                ) : null}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 8,
                    paddingTop: 8,
                    borderTop: '1px solid #e2e8f0',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      color: '#0f172a',
                    }}
                  >
                    Grand Total Cost:
                  </span>
                  <span
                    style={{
                      fontSize: '1.4rem',
                      fontWeight: 800,
                      color: '#ef4444',
                    }}
                  >
                    ₹ {viewingPo.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {viewingPo.notes && (
                <div
                  style={{
                    marginTop: 14,
                    fontSize: '0.82rem',
                    color: '#64748b',
                    background: '#f1f5f9',
                    padding: '8px 12px',
                    borderRadius: 6,
                  }}
                >
                  <strong>Notes / Remarks:</strong> {viewingPo.notes}
                </div>
              )}

              {/* Receive goods */}
              {(viewingPo.status === 'Ordered' || viewingPo.status === 'PartiallyReceived') && (
                <div
                  style={{
                    marginTop: 16,
                    padding: '12px 16px',
                    border: '1px solid #fcd34d',
                    background: '#fffbeb',
                    borderRadius: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    fontSize: '0.83rem',
                  }}
                >
                  <strong>Goods arrived? Enter how many of each came in:</strong>
                  {viewingPo.items?.map((item) => {
                    const left = item.quantity - (item.receivedQuantity ?? 0);
                    if (item.id == null || left <= 0) return null;
                    return (
                      <label key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <input
                          type="number"
                          min={0}
                          max={left}
                          className="form-input"
                          style={{ width: 80, padding: '4px 6px' }}
                          value={receiveQty[item.id] ?? 0}
                          onChange={(e) =>
                            setReceiveQty((q) => ({
                              ...q,
                              [item.id as number]: Math.max(0, Math.min(left, Number(e.target.value) || 0)),
                            }))
                          }
                        />
                        <span>
                          of {left} still due &times; {item.itemName}
                        </span>
                      </label>
                    );
                  })}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="primary-action-btn"
                      disabled={
                        poActionBusy ||
                        Object.values(receiveQty).every((q) => !q)
                      }
                      onClick={() =>
                        runPoAction(
                          () =>
                            purchaseOrdersApi.receive(
                              viewingPo.id,
                              Object.entries(receiveQty)
                                .filter(([, q]) => q > 0)
                                .map(([id, q]) => ({ itemId: Number(id), quantity: q })),
                            ),
                          'Goods received and added to stock.',
                        )
                      }
                    >
                      {poActionBusy ? 'Saving...' : 'Receive goods & add to stock'}
                    </button>
                    {viewingPo.status === 'Ordered' && (
                      <button
                        type="button"
                        className="secondary-btn"
                        style={{ color: '#b91c1c' }}
                        disabled={poActionBusy}
                        onClick={() =>
                          runPoAction(
                            () => purchaseOrdersApi.cancel(viewingPo.id),
                            'Order cancelled.',
                          )
                        }
                      >
                        Cancel order
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Pay supplier */}
              {viewingPo.status !== 'Cancelled' &&
                viewingPo.paymentStatus !== 'Paid' && (
                  <div
                    style={{
                      marginTop: 12,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: '0.83rem',
                    }}
                  >
                    <span>Paid the supplier? Amount ₹</span>
                    <input
                      type="number"
                      min={0}
                      className="form-input"
                      style={{ width: 120, padding: '4px 6px' }}
                      value={poPayAmount}
                      placeholder={String(
                        Math.max(0, viewingPo.totalAmount - (viewingPo.amountPaid ?? 0)),
                      )}
                      onChange={(e) => setPoPayAmount(e.target.value)}
                    />
                    <button
                      type="button"
                      className="secondary-btn"
                      disabled={poActionBusy || !(Number(poPayAmount) > 0)}
                      onClick={() =>
                        runPoAction(
                          () =>
                            purchaseOrdersApi.recordPayment(
                              viewingPo.id,
                              Number(poPayAmount),
                            ),
                          'Supplier payment recorded.',
                        )
                      }
                    >
                      Record payment
                    </button>
                  </div>
                )}

              {poActionMsg && (
                <div
                  style={{
                    marginTop: 10,
                    fontSize: '0.82rem',
                    color: poActionMsg.ok ? '#15803d' : '#b91c1c',
                  }}
                >
                  {poActionMsg.text}
                </div>
              )}
            </div>

            <div className="modal-footer" style={{ padding: '12px 20px' }}>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setViewingPo(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== ADD / EDIT VENDOR MODAL ===================== */}
      {showVendorModal && (
        <div className="modal-overlay" onClick={() => setShowVendorModal(false)}>
          <div
            className="modal-content"
            style={{ maxWidth: 540 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>
                  {editingVendor
                    ? 'Edit Vendor Details'
                    : 'Add New Wholesale Vendor'}
                </h3>
                <p
                  style={{
                    margin: '2px 0 0',
                    fontSize: '0.8rem',
                    color: '#64748b',
                  }}
                >
                  Suppliers of genuine car accessories, spare parts, and
                  pre-owned showroom cars.
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowVendorModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveVendor}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Vendor Company Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Bosch Automotive Wholesale India"
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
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
                    <label className="form-label">Contact Person</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Ramesh Kumar"
                      value={vendorContact}
                      onChange={(e) => setVendorContact(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 9845012345"
                      value={vendorPhone}
                      onChange={(e) => setVendorPhone(e.target.value)}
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
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      className="form-input"
                      placeholder="e.g. sales@vendor.com"
                      value={vendorEmail}
                      onChange={(e) => setVendorEmail(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">GSTIN / Tax ID</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. 29ABCDE1234F1Z5"
                      value={vendorGst}
                      onChange={(e) => setVendorGst(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Office / Warehouse Address</label>
                  <textarea
                    className="form-textarea"
                    rows={2}
                    placeholder="Plot / Street, City, State, PIN"
                    value={vendorAddress}
                    onChange={(e) => setVendorAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowVendorModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-action-btn"
                  disabled={vendorSubmitting}
                >
                  {vendorSubmitting
                    ? 'Saving...'
                    : editingVendor
                      ? 'Update Vendor'
                      : 'Create Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
