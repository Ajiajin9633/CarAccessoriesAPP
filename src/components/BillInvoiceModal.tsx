import React, { useEffect, useState } from 'react';
import {
  Printer,
  CheckCircle2,
  X,
  FileText,
  Ban,
  Undo2,
  Wallet,
} from 'lucide-react';
import { Bill, Role } from '../types';
import { billingApi } from '../services/api';
import { shopSettings } from '../services/shopSettings';

interface BillInvoiceModalProps {
  bill: Bill;
  /** true right after billing; false when opened later from Reports */
  justCreated?: boolean;
  userRole?: Role;
  onBillUpdated?: (bill: Bill) => void;
  onClose: () => void;
}

type ActionPanel = 'none' | 'cancel' | 'return' | 'payment';

const money = (n: number) =>
  n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const BillInvoiceModal: React.FC<BillInvoiceModalProps> = ({
  bill,
  justCreated = true,
  userRole,
  onBillUpdated,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const [shop, setShop] = useState(shopSettings.get());
  useEffect(() => shopSettings.subscribe(setShop), []);

  const isCancelled = bill.status === 'Cancelled';
  const refunded = bill.refundedAmount ?? 0;
  const paid = bill.amountPaid ?? bill.totalAmount;
  const netTotal = bill.totalAmount - refunded;
  const balanceDue = Math.max(0, Math.round((netTotal - paid) * 100) / 100);
  const paymentLabel =
    bill.paymentStatus === 'PartlyPaid'
      ? 'Part paid'
      : bill.paymentStatus === 'Credit'
        ? 'To be paid'
        : 'Paid';

  // Manager/Admin actions on a saved bill (not on the just-printed one, which may still be offline)
  const canManage =
    !justCreated &&
    !isCancelled &&
    (userRole === 'Admin' || userRole === 'Manager');
  const [panel, setPanel] = useState<ActionPanel>('none');
  const [reason, setReason] = useState('');
  const [returnQty, setReturnQty] = useState<Record<number, number>>({});
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const openPanel = (p: ActionPanel) => {
    setPanel(p);
    setReason('');
    setReturnQty({});
    setPayAmount(p === 'payment' ? String(balanceDue) : '');
    setActionError(null);
  };

  const runAction = async (fn: () => Promise<Bill>) => {
    try {
      setBusy(true);
      setActionError(null);
      const updated = await fn();
      setPanel('none');
      onBillUpdated?.(updated);
    } catch (err: any) {
      setActionError(err.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const returnLines = Object.entries(returnQty)
    .filter(([, q]) => q > 0)
    .map(([id, q]) => ({ billItemId: Number(id), quantity: q }));

  const formattedDate = new Date(bill.createdAt || Date.now()).toLocaleString(
    'en-IN',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
  );

  const halfGst = (bill.gstAmount / 2).toFixed(2);
  const halfGstRate = (bill.gstPercentage / 2).toFixed(1);

  return (
    <div className="modal-overlay">
      <div
        className="modal-content-card"
        style={{ maxWidth: 650, background: '#0b101c' }}
      >
        {/* Actions Bar */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {justCreated ? (
              <CheckCircle2 size={18} color="#34d399" />
            ) : (
              <FileText size={18} color="#93c5fd" />
            )}
            <h3 style={{ fontSize: '1rem', color: '#ffffff' }}>
              {justCreated ? 'Bill saved' : `Invoice ${bill.billNumber}`}
            </h3>
            {isCancelled && (
              <span
                style={{
                  background: '#dc2626',
                  color: '#fff',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 10,
                }}
              >
                CANCELLED
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="primary-action-btn"
              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
              onClick={handlePrint}
            >
              <Printer size={14} />
              <span>Print Invoice</span>
            </button>
            <button type="button" className="modal-close-btn" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Invoice Container */}
        <div
          id="printable-tax-invoice"
          className="modal-body"
          style={{
            background: '#ffffff',
            color: '#111827',
            padding: '30px',
            fontFamily: "'Segoe UI', Roboto, sans-serif",
            fontSize: '0.82rem',
          }}
        >
          {isCancelled && (
            <div
              style={{
                border: '2px solid #dc2626',
                color: '#b91c1c',
                padding: '8px 12px',
                borderRadius: 6,
                marginBottom: 14,
                fontWeight: 700,
                fontSize: '0.8rem',
              }}
            >
              CANCELLED
              {bill.cancelledBy ? ` by ${bill.cancelledBy}` : ''}
              {bill.cancelledAt
                ? ` on ${new Date(bill.cancelledAt).toLocaleDateString('en-IN')}`
                : ''}
              {bill.cancelReason ? `: ${bill.cancelReason}` : ''}
            </div>
          )}

          {/* Invoice Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderBottom: '2px solid #e5e7eb',
              paddingBottom: 16,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    fontSize: '1.3rem',
                    fontWeight: 900,
                    color: '#1e3a8a',
                  }}
                >
                  {shop.shopName}
                </span>
                {shop.tagline && (
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: '#4b5563',
                      marginLeft: 4,
                      textTransform: 'uppercase',
                    }}
                  >
                    {shop.tagline}
                  </span>
                )}
              </div>
              <div
                style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: 4 }}
              >
                {shop.address}
                {shop.address && <br />}
                {[
                  shop.gstin && `GSTIN: ${shop.gstin}`,
                  shop.phone && `Ph: ${shop.phone}`,
                  shop.email,
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  color: '#1e3a8a',
                }}
              >
                TAX INVOICE
              </div>
              <div
                style={{
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  color: '#111827',
                  marginTop: 3,
                }}
              >
                {bill.billNumber}
              </div>
              <div
                style={{ fontSize: '0.72rem', color: '#6b7280', marginTop: 2 }}
              >
                {formattedDate}
              </div>
            </div>
          </div>

          {/* Customer & Vehicle Info */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 14,
              padding: '12px 0',
              borderBottom: '1px solid #e5e7eb',
              fontSize: '0.78rem',
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: 700,
                  color: '#374151',
                  textTransform: 'uppercase',
                  fontSize: '0.7rem',
                }}
              >
                Billed To:
              </div>
              <div
                style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: 2 }}
              >
                {bill.customerName}
              </div>
              <div style={{ color: '#4b5563' }}>Ph: {bill.customerPhone}</div>
              {bill.customerAddress && (
                <div style={{ color: '#4b5563', marginTop: 2 }}>
                  Address: {bill.customerAddress}
                </div>
              )}
            </div>

            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontWeight: 700,
                  color: '#374151',
                  textTransform: 'uppercase',
                  fontSize: '0.7rem',
                }}
              >
                Vehicle &amp; Payment:
              </div>
              <div
                style={{ fontWeight: 700, fontSize: '0.88rem', marginTop: 2 }}
              >
                Vehicle: {bill.vehicleNumber || 'Walk-in'}
              </div>
              <div style={{ color: '#4b5563' }}>
                Payment Mode:{' '}
                <strong style={{ color: '#15803d' }}>
                  {bill.paymentMode} ({paymentLabel})
                </strong>
              </div>
              {bill.serviceSlotName && (
                <div
                  style={{
                    marginTop: 4,
                    fontSize: '0.74rem',
                    color: '#1d4ed8',
                    fontWeight: 700,
                    background: '#eff6ff',
                    padding: '2px 8px',
                    borderRadius: 4,
                    display: 'inline-block',
                  }}
                >
                  Wash Bay Slot: {bill.serviceSlotName}{' '}
                  {bill.serviceBookingDate
                    ? `• ${new Date(bill.serviceBookingDate).toLocaleDateString('en-IN')}`
                    : ''}
                </div>
              )}
            </div>
          </div>

          {/* Items Table */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginTop: 14,
              fontSize: '0.78rem',
            }}
          >
            <thead>
              <tr
                style={{
                  background: '#f3f4f6',
                  borderBottom: '1px solid #d1d5db',
                }}
              >
                <th style={{ padding: '8px 10px', textAlign: 'left' }}>#</th>
                <th style={{ padding: '8px 10px', textAlign: 'left' }}>
                  Item / Service Description
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'center' }}>
                  Type
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>
                  Rate (₹)
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'center' }}>
                  Qty
                </th>
                <th style={{ padding: '8px 10px', textAlign: 'right' }}>
                  Amount (₹)
                </th>
              </tr>
            </thead>
            <tbody>
              {bill.items.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '8px 10px', color: '#6b7280' }}>
                    {idx + 1}
                  </td>
                  <td style={{ padding: '8px 10px', fontWeight: 600 }}>
                    {item.itemName}
                    {(item.returnedQuantity ?? 0) > 0 && (
                      <div
                        style={{
                          fontSize: '0.7rem',
                          color: '#b45309',
                          fontWeight: 600,
                        }}
                      >
                        {item.returnedQuantity} returned
                      </div>
                    )}
                  </td>
                  <td
                    style={{
                      padding: '8px 10px',
                      textAlign: 'center',
                      color: '#6b7280',
                    }}
                  >
                    {item.itemType}
                  </td>
                  <td
                    style={{
                      padding: '8px 10px',
                      textAlign: 'right',
                      fontFamily: 'monospace',
                    }}
                  >
                    {item.unitPrice.toLocaleString('en-IN')}
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                    {item.quantity}
                  </td>
                  <td
                    style={{
                      padding: '8px 10px',
                      textAlign: 'right',
                      fontWeight: 700,
                      fontFamily: 'monospace',
                    }}
                  >
                    {item.totalPrice.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Tax & Total Calculation */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: 14,
            }}
          >
            <div
              style={{
                width: 260,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                fontSize: '0.78rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: '#4b5563',
                }}
              >
                <span>Subtotal:</span>
                <span style={{ fontFamily: 'monospace' }}>
                  ₹ {bill.subTotal.toLocaleString('en-IN')}
                </span>
              </div>

              {bill.discountAmount > 0 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#dc2626',
                  }}
                >
                  <span>Discount ({bill.discountPercentage}%):</span>
                  <span style={{ fontFamily: 'monospace' }}>
                    - ₹ {bill.discountAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: '#4b5563',
                }}
              >
                <span>CGST ({halfGstRate}%):</span>
                <span style={{ fontFamily: 'monospace' }}>₹ {halfGst}</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  color: '#4b5563',
                }}
              >
                <span>SGST ({halfGstRate}%):</span>
                <span style={{ fontFamily: 'monospace' }}>₹ {halfGst}</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '2px solid #111827',
                  paddingTop: 6,
                  marginTop: 4,
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  color: '#111827',
                }}
              >
                <span>Grand Total:</span>
                <span style={{ fontFamily: 'monospace' }}>
                  ₹ {bill.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>

              {refunded > 0 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#b45309',
                  }}
                >
                  <span>Refunded (returns):</span>
                  <span style={{ fontFamily: 'monospace' }}>
                    - ₹ {money(refunded)}
                  </span>
                </div>
              )}

              {(bill.paymentStatus !== 'Paid' || refunded > 0) && (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#15803d',
                    }}
                  >
                    <span>Paid:</span>
                    <span style={{ fontFamily: 'monospace' }}>
                      ₹ {money(paid)}
                    </span>
                  </div>
                  {balanceDue > 0 && !isCancelled && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        color: '#b91c1c',
                        fontWeight: 800,
                      }}
                    >
                      <span>Balance due:</span>
                      <span style={{ fontFamily: 'monospace' }}>
                        ₹ {money(balanceDue)}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Terms & Signature */}
          <div
            style={{
              marginTop: 20,
              paddingTop: 12,
              borderTop: '1px dashed #d1d5db',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              fontSize: '0.7rem',
              color: '#6b7280',
            }}
          >
            <div>
              {(shop.invoiceFooter || `Thank you for choosing ${shop.shopName}!`)
                .split(/\r?\n/)
                .map((line, i) => (
                  <React.Fragment key={i}>
                    {i === 0 ? <strong>{line}</strong> : line}
                    <br />
                  </React.Fragment>
                ))}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ height: 30 }}></div>
              <div
                style={{
                  borderTop: '1px solid #9ca3af',
                  width: 140,
                  textAlign: 'center',
                  paddingTop: 2,
                }}
              >
                Authorized Signatory
              </div>
            </div>
          </div>
        </div>

        {/* Manager / Admin: fix a bill after it was made */}
        {canManage && panel !== 'none' && (
          <div
            style={{
              background: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
              padding: '14px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              fontSize: '0.82rem',
              color: '#0f172a',
            }}
          >
            {panel === 'cancel' && (
              <div style={{ color: '#475569' }}>
                Cancelling puts the items back in stock, frees any wash slot
                and removes this bill from sales totals. It can't be undone.
              </div>
            )}

            {panel === 'return' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ color: '#475569' }}>
                  How many of each item did the customer bring back? Stock goes
                  back up and the refund is recorded.
                </div>
                {bill.items.map((item) => {
                  const left = item.quantity - (item.returnedQuantity ?? 0);
                  if (left <= 0) return null;
                  return (
                    <label
                      key={item.id}
                      style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                    >
                      <input
                        type="number"
                        min={0}
                        max={left}
                        className="form-input"
                        style={{ width: 70, padding: '4px 6px' }}
                        value={returnQty[item.id] ?? 0}
                        onChange={(e) =>
                          setReturnQty((q) => ({
                            ...q,
                            [item.id]: Math.max(
                              0,
                              Math.min(left, Number(e.target.value) || 0),
                            ),
                          }))
                        }
                      />
                      <span>
                        of {left} &times; {item.itemName}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {panel === 'payment' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>Amount received ₹</span>
                <input
                  type="number"
                  min={0}
                  max={balanceDue}
                  className="form-input"
                  style={{ width: 120, padding: '4px 6px' }}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                />
                <select
                  className="form-select"
                  style={{ width: 110, padding: '4px 6px' }}
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value)}
                >
                  {['Cash', 'UPI', 'Card', 'Online'].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <span style={{ color: '#64748b' }}>
                  Owed: ₹ {money(balanceDue)}
                </span>
              </div>
            )}

            {(panel === 'cancel' || panel === 'return') && (
              <input
                type="text"
                className="form-input"
                placeholder={
                  panel === 'cancel'
                    ? 'Reason for cancelling (required)'
                    : 'Reason for return, e.g. damaged (required)'
                }
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            )}

            {actionError && (
              <div style={{ color: '#b91c1c' }}>{actionError}</div>
            )}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setPanel('none')}
                disabled={busy}
              >
                Back
              </button>
              {panel === 'cancel' && (
                <button
                  type="button"
                  className="primary-action-btn"
                  style={{ background: '#dc2626' }}
                  disabled={busy || !reason.trim()}
                  onClick={() =>
                    runAction(() => billingApi.cancelBill(bill.id, reason))
                  }
                >
                  {busy ? 'Cancelling...' : 'Cancel this bill'}
                </button>
              )}
              {panel === 'return' && (
                <button
                  type="button"
                  className="primary-action-btn"
                  disabled={busy || !reason.trim() || returnLines.length === 0}
                  onClick={() =>
                    runAction(() =>
                      billingApi.returnItems(bill.id, returnLines, reason),
                    )
                  }
                >
                  {busy ? 'Saving...' : 'Record return'}
                </button>
              )}
              {panel === 'payment' && (
                <button
                  type="button"
                  className="primary-action-btn"
                  disabled={busy || !(Number(payAmount) > 0)}
                  onClick={() =>
                    runAction(() =>
                      billingApi.recordPayment(
                        bill.id,
                        Number(payAmount),
                        payMode,
                      ),
                    )
                  }
                >
                  {busy ? 'Saving...' : 'Record payment'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="modal-footer">
          {canManage && panel === 'none' && (
            <div style={{ display: 'flex', gap: 8, marginRight: 'auto' }}>
              {balanceDue > 0 && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => openPanel('payment')}
                >
                  <Wallet size={14} /> Record payment
                </button>
              )}
              {bill.items.some(
                (i) => i.quantity - (i.returnedQuantity ?? 0) > 0,
              ) && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => openPanel('return')}
                >
                  <Undo2 size={14} /> Return items
                </button>
              )}
              <button
                type="button"
                className="secondary-btn"
                style={{ color: '#b91c1c' }}
                onClick={() => openPanel('cancel')}
              >
                <Ban size={14} /> Cancel bill
              </button>
            </div>
          )}
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
