import React from 'react';
import { Printer, CheckCircle2, X } from 'lucide-react';
import { Bill } from '../types';

interface BillInvoiceModalProps {
  bill: Bill;
  onClose: () => void;
}

export const BillInvoiceModal: React.FC<BillInvoiceModalProps> = ({
  bill,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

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
            <CheckCircle2 size={18} color="#34d399" />
            <h3 style={{ fontSize: '1rem', color: '#ffffff' }}>
              Bill Generated Successfully
            </h3>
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
                  Auto
                </span>
                <span
                  style={{
                    fontSize: '1.3rem',
                    fontWeight: 900,
                    color: '#dc2626',
                  }}
                >
                  Gear
                </span>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#4b5563',
                    marginLeft: 4,
                  }}
                >
                  CAR ACCESSORIES &amp; SERVICES
                </span>
              </div>
              <div
                style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: 4 }}
              >
                123 Automotive Plaza, Outer Ring Road, Bangalore - 560103
                <br />
                GSTIN: 29AAACA1234F1Z5 &bull; Ph: +91 98765 43210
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
                  {bill.paymentMode} ({bill.paymentStatus})
                </strong>
              </div>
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
              <strong>Thank you for choosing AutoGear!</strong>
              <br />
              Goods once sold can be exchanged within 7 days with original
              invoice.
              <br />
              All car accessories come with standard manufacturer warranty.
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

        {/* Modal Footer */}
        <div className="modal-footer">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
