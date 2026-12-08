import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Trash2,
  Sparkles,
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
  Clock,
  AlertTriangle,
  AlertOctagon,
  Camera,
} from 'lucide-react';
import {
  Product,
  CarWashService,
  CartItem,
  Bill,
  CustomerLookupResult,
  SlotAvailability,
} from '../types';
import {
  productsApi,
  carWashApi,
  billingApi,
  customersApi,
  serviceSlotsApi,
  getFullImageUrl,
  ApiError,
} from '../services/api';
import { offlineSync, SyncState } from '../services/offlineSync';
import { shopSettings } from '../services/shopSettings';
import { cartGuard } from '../services/cartGuard';
import { getProductVisual } from '../assets/productImages';
import { ProductGalleryModal } from './ProductGalleryModal';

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
  const [selectedCategory, setSelectedCategory] = useState<string>('Most Used');
  const [loading, setLoading] = useState(true);
  const [galleryProduct, setGalleryProduct] = useState<Product | null>(null);

  // Cart State - Initially clean & empty
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  // Default GST comes from Settings (Admin can change it)
  const [shop, setShop] = useState(shopSettings.get());
  useEffect(() => shopSettings.subscribe(setShop), []);
  const gstPercent = Number(shop.defaultGstPercentage ?? 18);
  // Optional: money taken now when the customer pays part or pays later. Blank = paid in full.
  const [amountReceived, setAmountReceived] = useState<string>('');
  // Short message shown next to the cart instead of a pop-up
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [notice]);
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

  // Service Slot Selection State
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [selectedSlotName, setSelectedSlotName] = useState<string | null>(null);
  const [serviceBookingDate, setServiceBookingDate] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [availableSlots, setAvailableSlots] = useState<SlotAvailability[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Billing Loading
  const [generatingBill, setGeneratingBill] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>(offlineSync.getState());

  const hasWashService = cart.some(
    (item) => item.itemType === 'CarWash' || item.carWashServiceId != null,
  );

  useEffect(() => {
    loadCatalog();
    const unsub = offlineSync.subscribe((s) => setSyncState(s));
    return unsub;
  }, []);

  // Let the top bar warn before logging out with an unbilled cart
  useEffect(() => {
    cartGuard.setCount(cart.reduce((n, i) => n + i.quantity, 0));
  }, [cart]);
  useEffect(() => () => cartGuard.setCount(0), []);

  useEffect(() => {
    if (hasWashService) {
      loadSlotAvailability(serviceBookingDate);
    }
  }, [hasWashService, serviceBookingDate]);

  const loadSlotAvailability = async (date: string) => {
    try {
      setLoadingSlots(true);
      const slotsData = await serviceSlotsApi.getAvailability(date);
      setAvailableSlots(slotsData);
      if (!selectedSlotId) {
        const firstAvail = slotsData.find((s) => s.availableCount > 0);
        if (firstAvail) {
          setSelectedSlotId(firstAvail.id);
          setSelectedSlotName(firstAvail.slotName);
        }
      } else {
        const current = slotsData.find((s) => s.id === selectedSlotId);
        if (current && current.availableCount <= 0) {
          const alt = slotsData.find((s) => s.availableCount > 0);
          if (alt) {
            setSelectedSlotId(alt.id);
            setSelectedSlotName(alt.slotName);
          }
        }
      }
    } catch (e) {
      console.warn('Could not load slots availability:', e);
    } finally {
      setLoadingSlots(false);
    }
  };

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

  // Add Product to Cart with strict stock enforcement
  const addProductToCart = (p: Product) => {
    if (p.stockQuantity <= 0) {
      setNotice(`'${p.name}' is out of stock, so it can't be added.`);
      return;
    }

    const existing = cart.find((item) => item.productId === p.id);
    if (existing && existing.quantity >= p.stockQuantity) {
      setNotice(
        `Only ${p.stockQuantity} of '${p.name}' in stock. All of them are already in this bill.`,
      );
      return;
    }

    setCart((prev) => {
      const current = prev.find((item) => item.productId === p.id);
      if (current) {
        return prev.map((item) =>
          item.productId === p.id
            ? { ...item, quantity: Math.min(item.quantity + 1, p.stockQuantity) }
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
          imageUrl: p.imageUrl,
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
    const item = cart[index];
    if (!item) return;
    const newQty = item.quantity + delta;

    if (delta > 0 && item.productId && item.itemType !== 'CarWash') {
      const prod = products.find((p) => p.id === item.productId);
      if (prod && newQty > prod.stockQuantity) {
        setNotice(`Only ${prod.stockQuantity} of '${item.name}' in stock.`);
        return;
      }
    }

    setCart((prev) =>
      newQty <= 0
        ? prev.filter((_, i) => i !== index)
        : prev.map((it, i) => (i === index ? { ...it, quantity: newQty } : it)),
    );
  };

  const removeItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setCart([]);
    setSelectedSlotId(null);
    setSelectedSlotName(null);
    setAmountReceived('');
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

  // Real-time stock audit of cart against live inventory
  const cartStockAnalysis = cart.map((item) => {
    if (!item.productId || item.itemType === 'CarWash') {
      return {
        item,
        isOutOfStock: false,
        isOverLimit: false,
        availableStock: 999,
        deficit: false,
        errorMsg: '',
      };
    }
    const liveProd = products.find((p) => p.id === item.productId);
    const available = liveProd ? liveProd.stockQuantity : 0;
    const isOut = !liveProd || liveProd.stockQuantity <= 0;
    const isOver = liveProd ? item.quantity > liveProd.stockQuantity : true;
    let errorMsg = '';
    if (isOut) {
      errorMsg = `'${item.name}' is Out of Stock (0 units remaining).`;
    } else if (isOver) {
      errorMsg = `'${item.name}' exceeds available stock (${item.quantity} in cart, only ${available} available).`;
    }
    return {
      item,
      liveProd,
      isOutOfStock: isOut,
      isOverLimit: isOver,
      availableStock: available,
      deficit: isOut || isOver,
      errorMsg,
    };
  });

  const stockDeficitItems = cartStockAnalysis.filter((x) => x.deficit);
  const hasStockDeficit = stockDeficitItems.length > 0;

  // What still has to be done before the bill can be made (shown under the button instead of a pop-up)
  const phoneDigits = customerPhone.replace(/\D/g, '');
  const phoneMissing = phoneDigits.length < 10;
  const nameMissing = !customerName.trim();
  const slotsAllFull =
    availableSlots.length > 0 && availableSlots.every((s) => s.availableCount <= 0);
  const slotMissing = hasWashService && !selectedSlotId;
  const amountPaidNow =
    amountReceived.trim() === '' ? undefined : Math.max(0, Number(amountReceived) || 0);
  const isPartPayment = amountPaidNow !== undefined && amountPaidNow < totalAmount;
  const balanceDue = isPartPayment ? totalAmount - (amountPaidNow ?? 0) : 0;

  const blockReason: string | null =
    cart.length === 0
      ? 'Add at least one item or service to start a bill.'
      : hasStockDeficit
        ? 'Some items are out of stock. Remove them or lower the quantity.'
        : phoneMissing
          ? "Enter the customer's 10-digit mobile number."
          : nameMissing
            ? "Enter the customer's name."
            : slotMissing
              ? slotsAllFull
                ? 'All wash slots are full on this date. Pick another date.'
                : availableSlots.length === 0
                  ? 'No wash slots are set up for this date. Pick another date.'
                  : 'Choose a wash time slot.'
              : null;
  const showFieldErrors = cart.length > 0;

  // Generate Bill
  const handleGenerateBill = async () => {
    if (blockReason) return;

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
        serviceSlotId: hasWashService
          ? (selectedSlotId ?? undefined)
          : undefined,
        serviceSlotName: hasWashService
          ? (selectedSlotName ?? undefined)
          : undefined,
        serviceBookingDate: hasWashService ? serviceBookingDate : undefined,
        // Only sent for part payment / pay later; leaving it out means paid in full
        amountPaid: isPartPayment ? amountPaidNow : undefined,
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
        } catch (apiErr: any) {
          // Server can't be reached (stopped, restarting, cable out...): keep the sale by
          // saving it on this PC. It uploads automatically when the server is back.
          if (apiErr instanceof ApiError && apiErr.isNetworkError) {
            console.warn('Server unreachable, saving bill offline:', apiErr);
            generatedBill = offlineSync.saveOfflineBill(payload);
            offlineSync.checkConnectivity();
          } else {
            // The server answered with a reason (e.g. stock ran out, slot just filled up)
            throw apiErr;
          }
        }
      } else {
        generatedBill = offlineSync.saveOfflineBill(payload);
      }

      loadCatalog();
      setCart([]);
      setAmountReceived('');
      onBillGenerated(generatedBill);
    } catch (err: any) {
      setErrorMsg(err.message || 'The bill could not be made. Please try again.');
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

    const isUsedCar =
      p.itemType === 'UsedCar' ||
      p.category.toLowerCase() === 'used cars';

    if (selectedCategory === 'Used Cars') {
      return isUsedCar;
    }

    // Isolate Used Cars to their dedicated tab so they do not clutter accessories
    if (isUsedCar) return false;

    if (selectedCategory === 'All') return true;

    if (selectedCategory === 'Most Used') {
      if (searchQuery.trim().length > 0) return true;
      return mostUsedKeywords.some((kw) => p.name.toLowerCase().includes(kw));
    }

    if (selectedCategory === 'Car Wash') return false;

    if (selectedCategory === 'Others') {
      const standard = ['electronics', 'interior', 'exterior', 'used cars'];
      return !standard.includes(p.category.toLowerCase());
    }

    return p.category.toLowerCase() === selectedCategory.toLowerCase();
  });

  const filteredWash = washServices.filter((w) => {
    if (selectedCategory === 'Used Cars') return false;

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
    { id: 'Most Used', label: 'Most Used', icon: Flame },
    { id: 'Electronics', label: 'Electronics', icon: Cpu },
    { id: 'Interior', label: 'Interior', icon: Armchair },
    { id: 'Exterior', label: 'Exterior', icon: Sparkles },
    { id: 'Used Cars', label: 'Used Cars', icon: Car },
    { id: 'Car Wash', label: 'Car Wash', icon: Droplet },
    { id: 'Others', label: 'Others', icon: MoreHorizontal },
  ];

  return (
    <div className="pos-layout">
      {/* Central Catalog & Banner Pane */}
      <div className="pos-products-pane">
        {/* Slim shop strip (the big advertising banner was removed to give products more room) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 14px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            fontSize: '0.82rem',
            color: '#475569',
          }}
        >
          <span>
            <strong style={{ color: '#0f172a' }}>{shop.shopName}</strong>
            {shop.tagline ? ` · ${shop.tagline}` : ''}
          </span>
          <span>
            New bill &bull; {currentUser?.fullName || 'Staff'}
          </span>
        </div>

        {/* Offline Notice Banner */}
        {!syncState.isOnline && (
          <div className="pos-offline-banner">
            <WifiOff size={15} style={{ color: '#ea580c', flexShrink: 0 }} />
            <span>
              <strong>Offline Billing Mode Active:</strong> You can continue
              making and printing bills. They are saved on this PC and will
              upload automatically when the server is back.
            </span>
          </div>
        )}

        {/* Category Filter Capsule Bar & Total Items Count */}
        <div className="pos-category-nav-section">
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

          <div className="category-count-badge">
            <span>
              {filteredProducts.length +
                (selectedCategory === 'Most Used' ||
                selectedCategory === 'Car Wash'
                  ? filteredWash.length
                  : 0)}{' '}
              items available
            </span>
          </div>
        </div>

        {/* Catalog Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
            Loading luxury accessories catalog...
          </div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map((p) => {
              const isOut = p.stockQuantity <= 0;
              const isLow =
                !isOut &&
                p.stockQuantity <=
                  ((p as any).minStockAlert || (p as any).minAlertStock || 3);

              return (
                <div
                  key={`prod-${p.id}`}
                  className={`product-card ${isOut ? 'is-out-of-stock' : ''}`}
                >
                  <div className="product-image-container">
                    <span
                      className={`product-type-badge ${p.itemType === 'UsedCar' ? 'car-badge' : ''}`}
                    >
                      {p.itemType === 'UsedCar' ? '🚗 Showroom Car' : p.category}
                    </span>
                    {isOut ? (
                      <span className="product-stock-tag out">
                        Out of Stock (0)
                      </span>
                    ) : isLow ? (
                      <span className="product-stock-tag low">
                        Low Stock ({p.stockQuantity} left)
                      </span>
                    ) : (
                      <span className="product-stock-tag ok">
                        Stock: {p.stockQuantity}
                      </span>
                    )}

                    {p.imageUrl ? (
                      <img
                        src={getFullImageUrl(p.imageUrl)}
                        alt={p.name}
                        className="product-card-img"
                        onClick={() => setGalleryProduct(p)}
                        title="Click to view full photo gallery"
                      />
                    ) : (
                      getProductVisual(p.name, p.category, 105)
                    )}

                    {p.imageUrls && p.imageUrls.length > 1 && (
                      <button
                        type="button"
                        className="product-card-gallery-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setGalleryProduct(p);
                        }}
                        title={`View all ${p.imageUrls.length} photos`}
                      >
                        <Camera size={11} />
                        <span>{p.imageUrls.length}</span>
                      </button>
                    )}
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
                      className={`add-cart-btn ${isOut ? 'disabled' : ''}`}
                      disabled={isOut}
                      title={
                        isOut
                          ? 'Out of Stock (0 Available) - Cannot Add'
                          : 'Add to Current Bill'
                      }
                      onClick={() => addProductToCart(p)}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              );
            })}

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
            cart.map((item, index) => {
              const analysis = cartStockAnalysis[index];
              const isOverStock =
                analysis &&
                analysis.liveProd &&
                item.quantity >= analysis.availableStock;

              return (
                <div
                  key={`${item.itemType}-${item.productId || item.carWashServiceId}-${index}`}
                  className={`cart-item-row ${analysis?.deficit ? 'has-stock-error' : ''}`}
                >
                  <div className="cart-item-thumb">
                    {item.itemType === 'CarWash' ? (
                      '✨'
                    ) : item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: 4,
                        }}
                      />
                    ) : (
                      getProductVisual(item.name, item.category || '', 28)
                    )}
                  </div>

                  <div className="cart-item-details">
                    <div className="cart-item-name" title={item.name}>
                      {item.name}
                    </div>
                    <div className="cart-item-price-unit">
                      ₹ {item.unitPrice.toLocaleString('en-IN')}
                    </div>
                    {analysis?.isOutOfStock && (
                      <span className="cart-stock-error-badge">
                        <AlertOctagon size={11} /> Out of Stock (0 Available)
                      </span>
                    )}
                    {!analysis?.isOutOfStock && analysis?.isOverLimit && (
                      <span className="cart-stock-error-badge">
                        <AlertTriangle size={11} /> Only{' '}
                        {analysis.availableStock} in stock
                      </span>
                    )}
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
                      disabled={isOverStock}
                      title={
                        isOverStock
                          ? `Max available stock reached (${analysis.availableStock})`
                          : 'Increase quantity'
                      }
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
              );
            })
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

          {notice && (
            <div
              role="status"
              style={{
                background: '#fffbeb',
                border: '1px solid #fcd34d',
                color: '#92400e',
                padding: '6px 10px',
                borderRadius: 6,
                fontSize: '0.75rem',
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#92400e',
                }}
                aria-label="Dismiss"
              >
                <X size={12} />
              </button>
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
                  borderColor:
                    showFieldErrors && phoneMissing ? '#f87171' : undefined,
                }}
                inputMode="numeric"
                placeholder="Customer mobile (10 digits)"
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
                    borderColor:
                      showFieldErrors && nameMissing ? '#f87171' : undefined,
                  }}
                  placeholder="Customer name"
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

          {/* Car Wash Service Slot & Bay Capacity Scheduler (Shown when wash services are in cart) */}
          {hasWashService && (
            <div className="pos-slot-scheduler-box">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <span
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    color: '#0f172a',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Clock size={14} style={{ color: '#2563eb' }} />
                  <span>Wash Bay Slot &amp; Capacity</span>
                </span>
                <input
                  type="date"
                  value={serviceBookingDate}
                  onChange={(e) => setServiceBookingDate(e.target.value)}
                  className="pos-slot-date-picker"
                />
              </div>

              {loadingSlots ? (
                <div
                  style={{
                    fontSize: '0.72rem',
                    color: '#64748b',
                    padding: '8px 0',
                    textAlign: 'center',
                  }}
                >
                  Checking bay capacity...
                </div>
              ) : availableSlots.length === 0 ? (
                <div
                  style={{
                    fontSize: '0.72rem',
                    color: '#ea580c',
                    padding: '8px 0',
                    textAlign: 'center',
                  }}
                >
                  No operational slots configured for this date.
                </div>
              ) : (
                <div className="pos-slot-grid">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedSlotId === slot.id;
                    const isFull = slot.availableCount <= 0;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={isFull}
                        className={`pos-slot-pill ${isSelected ? 'selected' : ''} ${isFull ? 'full' : ''}`}
                        onClick={() => {
                          setSelectedSlotId(slot.id);
                          setSelectedSlotName(slot.slotName);
                        }}
                        title={
                          isFull
                            ? 'All bays full for this slot interval'
                            : `Bay Capacity: ${slot.bookedCount} booked of ${slot.capacity}`
                        }
                      >
                        <span className="pos-slot-time">
                          {slot.startTime} - {slot.endTime}
                        </span>
                        <span
                          className={`pos-slot-cap ${isFull ? 'full' : isSelected ? 'selected' : ''}`}
                        >
                          {isFull ? 'FULL' : `${slot.availableCount} bays`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedSlotId && (
                <div
                  style={{
                    fontSize: '0.72rem',
                    color: '#15803d',
                    fontWeight: 700,
                    marginTop: 6,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <CheckCircle size={12} />
                  <span>
                    Scheduled: {selectedSlotName} ({serviceBookingDate})
                  </span>
                </div>
              )}
            </div>
          )}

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

          {/* Part payment / pay later (optional) */}
          {cart.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.75rem',
                color: '#475569',
              }}
            >
              <label htmlFor="amount-received" style={{ whiteSpace: 'nowrap' }}>
                Amount received now
              </label>
              <input
                id="amount-received"
                type="number"
                min="0"
                className="pos-input"
                style={{ width: 110, padding: '4px 8px', fontSize: '0.78rem' }}
                placeholder="Full amount"
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
              />
              {isPartPayment ? (
                <span style={{ color: '#b45309', fontWeight: 700 }}>
                  {amountPaidNow === 0 ? 'Pay later' : 'Balance due'}: ₹{' '}
                  {balanceDue.toLocaleString('en-IN')}
                </span>
              ) : (
                <span style={{ color: '#94a3b8' }}>
                  Leave blank if paid in full
                </span>
              )}
            </div>
          )}

                    {/* Stock Deficit Warning Banner */}
          {hasStockDeficit && (
            <div className="cart-stock-warning-banner">
              <AlertOctagon
                size={18}
                style={{ color: '#dc2626', flexShrink: 0, marginTop: 1 }}
              />
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontWeight: 800,
                    color: '#991b1b',
                    fontSize: '0.78rem',
                  }}
                >
                  Billing Blocked: Stock Deficit
                </div>
                <div
                  style={{
                    color: '#b91c1c',
                    fontSize: '0.72rem',
                    marginTop: 2,
                    lineHeight: 1.3,
                  }}
                >
                  {stockDeficitItems.map((s, idx) => (
                    <div key={idx}>&bull; {s.errorMsg}</div>
                  ))}
                </div>
                <div
                  style={{
                    color: '#7f1d1d',
                    fontSize: '0.7rem',
                    marginTop: 3,
                    fontStyle: 'italic',
                  }}
                >
                  Please remove or adjust quantities to proceed with billing.
                </div>
              </div>
            </div>
          )}

          {/* Generate Bill CTA */}
          <button
            type="button"
            className={`generate-bill-btn ${hasStockDeficit ? 'blocked' : ''}`}
            disabled={generatingBill || !!blockReason}
            onClick={handleGenerateBill}
            title={blockReason || 'Make the bill and open the invoice to print'}
          >
            <Printer size={18} />
            <span>
              {generatingBill
                ? 'Generating...'
                : hasStockDeficit
                  ? 'Billing Blocked (Stock Deficit)'
                  : 'Generate Bill →'}
            </span>
          </button>

          {/* Tells the user exactly what is missing instead of a pop-up */}
          {blockReason && cart.length > 0 && !hasStockDeficit && (
            <div
              style={{
                fontSize: '0.75rem',
                color: '#b91c1c',
                textAlign: 'center',
                marginTop: -2,
              }}
            >
              {blockReason}
            </div>
          )}
        </div>
      </div>

      {/* Showroom Photo Gallery Lightbox */}
      <ProductGalleryModal
        product={galleryProduct}
        onClose={() => setGalleryProduct(null)}
      />
    </div>
  );
};
