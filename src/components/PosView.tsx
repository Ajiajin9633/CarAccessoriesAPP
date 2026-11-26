import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Trash2,
  Sparkles,
  LayoutGrid,
  Flame,
  Cpu,
  Armchair,
  Car,
  Droplet,
  MoreHorizontal,
  CreditCard,
  Banknote,
  QrCode,
  Globe,
  User,
  Phone,
  MapPin,
  CheckCircle,
  X,
  Search,
  Printer,
  WifiOff,
} from 'lucide-react';
import {
  Product,
  CarWashService,
  CartItem,
  Bill,
  CustomerLookupResult,
} from '../types';
import {
  productsApi,
  carWashApi,
  billingApi,
  customersApi,
} from '../services/api';
import { offlineSync, SyncState } from '../services/offlineSync';
import { getProductVisual } from '../assets/productImages';
import { SilverLuxuryCar } from '../assets/carGraphics';

interface PosViewProps {
  searchQuery: string;
  onBillGenerated: (bill: Bill) => void;
  currentUser?: {
    id?: string;
    fullName: string;
    role: string;
    phoneNumber?: string;
  } | null;
}

export const PosView: React.FC<PosViewProps> = ({
  searchQuery,
  onBillGenerated,
  currentUser,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [washServices, setWashServices] = useState<CarWashService[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  // Cart State - Initially clean & empty
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const gstPercent = 18;
  const [paymentMode, setPaymentMode] = useState<
    'Cash' | 'UPI' | 'Card' | 'Online'
  >('Cash');

  // Customer State - Clean fields
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerLookup, setCustomerLookup] =
    useState<CustomerLookupResult | null>(null);
  const [lookingUpCustomer, setLookingUpCustomer] = useState(false);

  // Billing Loading
  const [generatingBill, setGeneratingBill] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>(offlineSync.getState());

  useEffect(() => {
    loadCatalog();
    const unsub = offlineSync.subscribe((s) => setSyncState(s));
    return unsub;
  }, []);

  const loadCatalog = async () => {
    try {
      setLoading(true);
      const [prods, wash] = await Promise.all([
        productsApi.getAll(),
        carWashApi.getAll(),
      ]);
      setProducts(prods);
      setWashServices(wash);
      offlineSync.cacheCatalog(prods, wash);
    } catch (err: any) {
      console.warn(
        'API unreachable, loading cached catalog from local storage:',
        err,
      );
      const cached = offlineSync.getCachedCatalog();
      if (cached.products.length > 0 || cached.washServices.length > 0) {
        setProducts(cached.products);
        setWashServices(cached.washServices);
      }
    } finally {
      setLoading(false);
    }
  };

  // Debounced Customer Phone Lookup
  const checkCustomerPhone = useCallback(async (phone: string) => {
    const clean = phone.trim();
    if (clean.length < 10) {
      setCustomerLookup(null);
      return;
    }

    try {
      setLookingUpCustomer(true);
      const res = await customersApi.lookup(clean);
      setCustomerLookup(res);
      if (res.exists) {
        setCustomerName(res.name || 'Returning Customer');
        if (res.vehicleNumber) setVehicleNumber(res.vehicleNumber);
        if (res.address) setCustomerAddress(res.address);
      }
    } catch (err) {
      console.error('Customer lookup error:', err);
    } finally {
      setLookingUpCustomer(false);
    }
  }, []);

  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
    if (val.trim().length === 10) {
      checkCustomerPhone(val);
    }
  };

  // Add Product to Cart
  const addProductToCart = (p: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === p.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === p.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...prev,
        {
          productId: p.id,
          itemType: p.itemType === 'UsedCar' ? 'UsedCar' : 'Product',
          name: p.name,
          unitPrice: p.price,
          quantity: 1,
          category: p.category,
        },
      ];
    });
  };

  // Add Car Wash Service to Cart
  const addWashToCart = (w: CarWashService) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.carWashServiceId === w.id);
      if (existing) {
        return prev.map((item) =>
          item.carWashServiceId === w.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...prev,
        {
          carWashServiceId: w.id,
          itemType: 'CarWash',
          name: `${w.name} (${w.vehicleType})`,
          unitPrice: w.price,
          quantity: 1,
          category: 'Car Wash',
        },
      ];
    });
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart((prev) => {
      const updated = [...prev];
      const newQty = updated[index].quantity + delta;
      if (newQty <= 0) {
        return updated.filter((_, i) => i !== index);
      }
      updated[index] = { ...updated[index], quantity: newQty };
      return updated;
    });
  };

  const removeItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setCart([]);
  };

  // Calculations
  const subtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const discountAmount = Math.round(subtotal * (discountPercent / 100));
  const amountAfterDiscount = subtotal - discountAmount;
  const gstAmount = Math.round(amountAfterDiscount * (gstPercent / 100));
  const totalAmount = amountAfterDiscount + gstAmount;

  // Generate Bill
  const handleGenerateBill = async () => {
    if (cart.length === 0) {
      alert('Current bill is empty. Please add items or services.');
      return;
    }
    if (!customerPhone || !customerName) {
      alert('Please enter customer phone and name.');
      return;
    }

    try {
      setGeneratingBill(true);
      setErrorMsg(null);

      const payload = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        vehicleNumber: vehicleNumber.trim() || undefined,
        customerAddress: customerAddress.trim() || undefined,
        staffName: currentUser?.fullName || 'Staff',
        staffId: currentUser?.id,
        discountPercentage: discountPercent,
        gstPercentage: gstPercent,
        paymentMode,
        items: cart.map((c) => ({
          productId: c.productId,
          carWashServiceId: c.carWashServiceId,
          itemType: c.itemType,
          itemName: c.name,
          unitPrice: c.unitPrice,
          quantity: c.quantity,
        })),
      };

      let generatedBill: Bill;
      if (offlineSync.isOnline()) {
        try {
          generatedBill = await billingApi.createBill(payload);
        } catch (netErr: any) {
          console.warn(
            'Network bill creation failed, saving offline bill:',
            netErr,
          );
          generatedBill = offlineSync.saveOfflineBill(payload);
        }
      } else {
        generatedBill = offlineSync.saveOfflineBill(payload);
      }

      loadCatalog();
      setCart([]);
      onBillGenerated(generatedBill);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate bill.');
    } finally {
      setGeneratingBill(false);
    }
  };

  // Curated Most-Used / Fast-Moving items
  const mostUsedKeywords = [
    'holder',
    'charger',
    'steering',
    'led',
    'bulb',
    'perfume',
    'mat',
    'dash cam',
    'seat cover',
  ];

  // Filtering
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      searchQuery === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedCategory === 'All') return true;

    if (selectedCategory === 'Most Used') {
      if (searchQuery.trim().length > 0) return true;
      return mostUsedKeywords.some((kw) => p.name.toLowerCase().includes(kw));
    }

    if (selectedCategory === 'Car Wash') return false;
    return p.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  const filteredWash = washServices.filter((w) => {
    const matchesSearch =
      searchQuery === '' ||
      w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.vehicleType.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (selectedCategory === 'All') return true;

    if (selectedCategory === 'Most Used') {
      if (searchQuery.trim().length > 0) return true;
      return (
        w.name.toLowerCase().includes('foam') && w.vehicleType === 'Hatchback'
      );
    }

    return selectedCategory === 'Car Wash';
  });

  const categories = [
    { id: 'All', label: 'All', icon: LayoutGrid },
    { id: 'Most Used', label: 'Most Used', icon: Flame },
    { id: 'Electronics', label: 'Electronics', icon: Cpu },
    { id: 'Interior', label: 'Interior', icon: Armchair },
    { id: 'Exterior', label: 'Exterior', icon: Car },
    { id: 'Car Wash', label: 'Car Wash', icon: Droplet },
    { id: 'Others', label: 'Others', icon: MoreHorizontal },
  ];

  return (
    <div className="pos-layout">
      {/* Central Catalog & Banner Pane */}
      <div className="pos-products-pane">
        {/* Luxury Hero Banner */}
        <div className="hero-banner">
          <div className="hero-content">
            <h1 className="hero-headline">
              Drive Better. <br />
              Ride in <span className="style-cursive">Style.</span>
            </h1>
            <p className="hero-subtext">
              Premium Car Accessories &bull; Car Wash &bull; Detailing
            </p>
            <div className="hero-dots-indicator">
              <span className="hero-dot active" />
              <span className="hero-dot" />
              <span className="hero-dot" />
            </div>
          </div>

          <div className="hero-car-graphic">
            <SilverLuxuryCar width={300} height={115} />
          </div>
        </div>

        {/* Offline Notice Banner */}
        {!syncState.isOnline && (
          <div className="pos-offline-banner">
            <WifiOff size={15} style={{ color: '#ea580c', flexShrink: 0 }} />
            <span>
              <strong>Offline Billing Mode Active:</strong> You can continue
              generating and printing bills. Transactions are safely stored
              locally in offline storage and will synchronize to Microsoft SQL
              Server automatically when the connection is restored.
            </span>
          </div>
        )}

        {/* Category Pills */}
        <div className="category-filter-bar">
          {categories.map((c) => {
            const Icon = c.icon;
            const isActive = selectedCategory === c.id;
            return (
              <button
                key={c.id}
                type="button"
                className={`cat-pill ${isActive ? 'active' : ''}`}
                onClick={() => setSelectedCategory(c.id)}
              >
                <Icon size={14} />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Catalog Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
            Loading luxury accessories catalog...
          </div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map((p) => (
              <div key={`prod-${p.id}`} className="product-card">
                <div className="product-image-container">
                  <span className="product-type-badge">{p.category}</span>
                  {getProductVisual(p.name, p.category, 105)}
                </div>

                <div className="product-title" title={p.name}>
                  {p.name}
                </div>

                <div className="product-card-footer">
                  <div className="product-price">
                    ₹ {p.price.toLocaleString('en-IN')}
                  </div>
                  <button
                    type="button"
                    className="add-cart-btn"
                    title="Add to Current Bill"
                    onClick={() => addProductToCart(p)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            ))}

            {(selectedCategory === 'Most Used' ||
              selectedCategory === 'Car Wash') &&
              filteredWash.map((w) => (
                <div
                  key={`wash-${w.id}`}
                  className="product-card"
                  style={{
                    border: '1px solid #bae6fd',
                    background: '#ffffff',
                    boxShadow: '0 2px 10px rgba(2, 132, 199, 0.05)',
                  }}
                >
                  <div
                    className="product-image-container"
                    style={{
                      background:
                        'radial-gradient(circle, #f0f9ff 0%, #e0f2fe 100%)',
                    }}
                  >
                    <span
                      className="product-type-badge"
                      style={{
                        background: '#e0f2fe',
                        color: '#0369a1',
                        fontWeight: 700,
                      }}
                    >
                      {w.vehicleType}
                    </span>
                    <Sparkles size={44} color="#0284c7" />
                  </div>

                  <div
                    className="product-title"
                    title={w.name}
                    style={{ color: '#0f172a', fontWeight: 700 }}
                  >
                    {w.name}
                  </div>

                  <div
                    style={{
                      fontSize: '0.73rem',
                      color: '#0284c7',
                      fontWeight: 600,
                    }}
                  >
                    ⏱ {w.estimatedDurationMinutes} mins &bull; {w.vehicleType}
                  </div>

                  <div className="product-card-footer">
                    <div
                      className="product-price"
                      style={{
                        color: '#0f172a',
                        fontFamily: 'JetBrains Mono',
                        fontWeight: 800,
                      }}
                    >
                      ₹ {w.price.toLocaleString('en-IN')}
                    </div>
                    <button
                      type="button"
                      className="add-cart-btn"
                      title="Add Service to Bill"
                      style={{ background: '#0284c7' }}
                      onClick={() => addWashToCart(w)}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* POS Cart / Current Bill Drawer (Right Panel) */}
      <div className="pos-cart-pane">
        {/* Header */}
        <div className="cart-header">
          <div className="cart-title">
            <span style={{ fontSize: '1.15rem' }}>🛒</span>
            <span>Current Bill</span>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              className="cart-clear-btn"
              onClick={clearCart}
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Item Rows */}
        <div className="cart-items-list">
          {cart.length === 0 ? (
            <div className="cart-empty-state">
              <Car size={34} color="#94a3b8" />
              <div>Cart is currently empty.</div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                Click + on any accessory or service to add it.
              </div>
            </div>
          ) : (
            cart.map((item, index) => (
              <div
                key={`${item.itemType}-${item.productId || item.carWashServiceId}-${index}`}
                className="cart-item-row"
              >
                <div className="cart-item-thumb">
                  {item.itemType === 'CarWash'
                    ? '✨'
                    : getProductVisual(item.name, item.category || '', 28)}
                </div>

                <div className="cart-item-details">
                  <div className="cart-item-name" title={item.name}>
                    {item.name}
                  </div>
                  <div className="cart-item-price-unit">
                    ₹ {item.unitPrice.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="qty-stepper">
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => updateQuantity(index, -1)}
                  >
                    -
                  </button>
                  <span className="qty-count">{item.quantity}</span>
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => updateQuantity(index, 1)}
                  >
                    +
                  </button>
                </div>

                <div className="cart-item-line-total">
                  ₹ {(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                </div>

                <button
                  type="button"
                  className="remove-item-btn"
                  onClick={() => removeItem(index)}
                  title="Remove"
                >
                  <X size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Calculations Section */}
        <div className="cart-summary-section">
          <div className="calc-row">
            <span>Subtotal</span>
            <span className="calc-val">
              ₹ {subtotal.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="calc-row">
            <span>Discount (%)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="number"
                min="0"
                max="100"
                className="discount-input-pill"
                value={discountPercent}
                onChange={(e) =>
                  setDiscountPercent(
                    Math.max(0, Math.min(100, Number(e.target.value))),
                  )
                }
              />
              <span style={{ fontSize: '0.78rem', color: '#64748b' }}>%</span>
              <span
                style={{
                  color: '#ef4444',
                  fontFamily: 'JetBrains Mono',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                - ₹ {discountAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="calc-row">
            <span>GST ({gstPercent}%)</span>
            <span className="calc-val">
              ₹ {gstAmount.toLocaleString('en-IN')}
            </span>
          </div>

          {/* Frosted Rose/Coral Total Amount Banner */}
          <div className="total-amount-badge">
            <span className="total-label">Total Amount</span>
            <span className="total-value">
              ₹ {totalAmount.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Customer Recognition by Phone & Payment Footer */}
        <div className="cart-footer-actions">
          {errorMsg && (
            <div
              style={{
                background: '#fee2e2',
                border: '1px solid #f87171',
                color: '#b91c1c',
                padding: '6px 10px',
                borderRadius: 6,
                fontSize: '0.75rem',
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Customer Lookup & Recognition Block */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: '10px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {/* Phone Number Input with Real-Time Recognition Status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Phone size={14} color="#ef4444" />
              <input
                type="text"
                className="pos-input"
                style={{
                  flex: 1,
                  padding: '5px 8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  fontFamily: 'monospace',
                }}
                placeholder="Enter Customer Mobile (10 Digits)"
                value={customerPhone}
                onChange={(e) => handlePhoneChange(e.target.value)}
              />
              <button
                type="button"
                className="badge-pill"
                style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                onClick={() => checkCustomerPhone(customerPhone)}
              >
                <Search size={11} />
                <span>Lookup</span>
              </button>
            </div>

            {/* Recognition Banner: Returning VIP vs New Customer */}
            {lookingUpCustomer && (
              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                Checking customer records...
              </div>
            )}

            {customerLookup && customerLookup.exists && (
              <div
                style={{
                  background: 'rgba(34, 197, 94, 0.1)',
                  border: '1px solid rgba(34, 197, 94, 0.3)',
                  padding: '6px 10px',
                  borderRadius: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      color: '#15803d',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <CheckCircle size={12} /> Returning Customer
                  </span>
                  <span
                    style={{
                      fontSize: '0.68rem',
                      color: '#166534',
                      fontWeight: 600,
                    }}
                  >
                    {customerLookup.totalVisits} Previous Visits
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#166534' }}>
                  Total Spent:{' '}
                  <strong>
                    ₹ {customerLookup.totalSpent.toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>
            )}

            {customerLookup &&
              !customerLookup.exists &&
              customerPhone.length === 10 && (
                <div
                  style={{
                    background: 'rgba(59, 130, 246, 0.08)',
                    border: '1px solid rgba(59, 130, 246, 0.25)',
                    padding: '5px 8px',
                    borderRadius: 8,
                    fontSize: '0.72rem',
                    color: '#1d4ed8',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Sparkles size={12} />
                  <span>
                    New Customer &bull; Enter name &amp; address below
                  </span>
                </div>
              )}

            {/* Customer Name & Vehicle Number */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 6,
              }}
            >
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="pos-input"
                  style={{
                    width: '100%',
                    paddingLeft: 24,
                    fontSize: '0.78rem',
                  }}
                  placeholder="Customer Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
                <User
                  size={12}
                  style={{
                    position: 'absolute',
                    left: 7,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#94a3b8',
                  }}
                />
              </div>

              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="pos-input"
                  style={{
                    width: '100%',
                    paddingLeft: 24,
                    fontSize: '0.78rem',
                    textTransform: 'uppercase',
                  }}
                  placeholder="Vehicle Reg No"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                />
                <Car
                  size={12}
                  style={{
                    position: 'absolute',
                    left: 7,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#94a3b8',
                  }}
                />
              </div>
            </div>

            {/* Optional Customer Address Field (Requested by User) */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="pos-input"
                style={{ width: '100%', paddingLeft: 24, fontSize: '0.78rem' }}
                placeholder="Customer Address (Optional)"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
              />
              <MapPin
                size={12}
                style={{
                  position: 'absolute',
                  left: 7,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
            </div>
          </div>

          {/* Payment Method Pills */}
          <div className="payment-modes-bar">
            {(['Cash', 'UPI', 'Card', 'Online'] as const).map((mode) => {
              const isActive = paymentMode === mode;
              const icons = {
                Cash: Banknote,
                UPI: QrCode,
                Card: CreditCard,
                Online: Globe,
              };
              const ModeIcon = icons[mode];
              return (
                <button
                  key={mode}
                  type="button"
                  className={`pay-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setPaymentMode(mode)}
                >
                  <ModeIcon
                    size={14}
                    color={isActive ? '#ef4444' : '#64748b'}
                  />
                  <span>{mode}</span>
                </button>
              );
            })}
          </div>

          {/* Generate Bill CTA */}
          <button
            type="button"
            className="generate-bill-btn"
            disabled={generatingBill || cart.length === 0}
            onClick={handleGenerateBill}
          >
            <Printer size={18} />
            <span>{generatingBill ? 'Generating...' : 'Generate Bill →'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
