import React, { useState, useEffect } from 'react';
import {
  Search,
  Eye,
  Printer,
  Wallet,
  Tag,
  Sparkles,
  Percent,
  Receipt,
  Users,
  Car,
  Droplets,
  Package,
  BarChart3,
  ArrowRight,
} from 'lucide-react';
import { DashboardReport, Bill } from '../types';
import { reportsApi, billingApi } from '../services/api';

interface ReportsViewProps {
  onViewInvoice: (bill: Bill) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ onViewInvoice }) => {
  const [report, setReport] = useState<DashboardReport | null>(null);
  const [loading, setLoading] = useState(true);

  // Tab State: 'overview' (first page analytics & charts) vs 'ledger' (full-height detail table)
  const [activeReportTab, setActiveReportTab] = useState<'overview' | 'ledger'>(
    'overview',
  );

  // Filters
  const [search, setSearch] = useState('');
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<string>('All');
  const [selectedDateRange, setSelectedDateRange] =
    useState<string>('All Time');

  // Quick detail drawer
  const [selectedInvoice, setSelectedInvoice] = useState<Bill | null>(null);

  useEffect(() => {
    loadReport();
  }, []);

  const loadReport = async () => {
    try {
      setLoading(true);
      const data = await reportsApi.getDashboard();
      setReport(data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenInvoice = async (id: number) => {
    try {
      const fullBill = await billingApi.getBillById(id);
      setSelectedInvoice(fullBill);
    } catch (err: any) {
      alert(err.message || 'Error opening invoice');
    }
  };

  if (loading || !report) {
    return (
      <div style={{ textAlign: 'center', padding: 60, color: '#64748b' }}>
        Loading comprehensive business analytics &amp; invoice ledger...
      </div>
    );
  }

  // Filter Bills
  const filteredBills = report.recentBills.filter((b) => {
    const matchesSearch =
      b.billNumber.toLowerCase().includes(search.toLowerCase()) ||
      b.customerName.toLowerCase().includes(search.toLowerCase()) ||
      b.customerPhone.includes(search) ||
      (b.vehicleNumber &&
        b.vehicleNumber.toLowerCase().includes(search.toLowerCase())) ||
      (b.customerAddress &&
        b.customerAddress.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;
    if (selectedPaymentMode !== 'All' && b.paymentMode !== selectedPaymentMode)
      return false;

    // Date range filter
    if (selectedDateRange === 'Today') {
      const today = new Date().toDateString();
      return new Date(b.createdAt).toDateString() === today;
    }

    return true;
  });

  const formatInr = (val: number) => {
    return val.toLocaleString('en-IN', {
      minimumFractionDigits: val % 1 !== 0 ? 2 : 0,
      maximumFractionDigits: 2,
    });
  };

  const avgOrderValue =
    report.totalBillsCount > 0
      ? Math.round(report.totalRevenue / report.totalBillsCount)
      : 0;

  const accessoriesPct =
    report.totalRevenue > 0
      ? Math.round((report.accessoriesRevenue / report.totalRevenue) * 100)
      : 0;
  const washPct =
    report.totalRevenue > 0
      ? Math.round((report.carWashRevenue / report.totalRevenue) * 100)
      : 0;
  const usedCarsPct =
    report.totalRevenue > 0
      ? Math.round((report.usedCarsRevenue / report.totalRevenue) * 100)
      : 0;

  return (
    <div className="master-page-container">
      {/* Header */}
      <div className="master-header">
        <div className="master-title-group">
          <h2>Sales Ledger &amp; Business Intelligence</h2>
          <p>
            Detailed invoice breakdown, customer visit audit, revenue by
            automotive wing, and tax analytics.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="secondary-btn"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={() => window.print()}
          >
            <Printer size={14} />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            className="primary-action-btn"
            onClick={loadReport}
          >
            <span>Refresh Ledger</span>
          </button>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: 10,
        }}
      >
        <button
          type="button"
          className={`cat-pill ${activeReportTab === 'overview' ? 'active' : ''}`}
          style={{ padding: '8px 18px', fontSize: '0.84rem', fontWeight: 700 }}
          onClick={() => setActiveReportTab('overview')}
        >
          <BarChart3 size={15} />
          <span>Executive Overview &amp; Division Analytics</span>
        </button>
        <button
          type="button"
          className={`cat-pill ${activeReportTab === 'ledger' ? 'active' : ''}`}
          style={{ padding: '8px 18px', fontSize: '0.84rem', fontWeight: 700 }}
          onClick={() => setActiveReportTab('ledger')}
        >
          <Receipt size={15} />
          <span>Detailed Invoices Ledger ({filteredBills.length})</span>
        </button>
      </div>

      {/* TAB 1: EXECUTIVE OVERVIEW */}
      {activeReportTab === 'overview' && (
        <>
          {/* KPI Cards Grid */}
          <div
            className="kpi-grid"
            style={{
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 14,
            }}
          >
            <div
              className="kpi-card"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="kpi-title">Gross Revenue</span>
                <Wallet size={16} style={{ color: '#0f172a' }} />
              </div>
              <span className="kpi-value" style={{ color: '#0f172a' }}>
                ₹ {formatInr(report.totalRevenue)}
              </span>
              <span className="kpi-sub">
                {report.totalBillsCount} Invoices Billed
              </span>
            </div>

            <div
              className="kpi-card"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="kpi-title">Car Accessories</span>
                <Package size={16} style={{ color: '#2563eb' }} />
              </div>
              <span className="kpi-value" style={{ color: '#2563eb' }}>
                ₹ {formatInr(report.accessoriesRevenue)}
              </span>
              <span className="kpi-sub">Retail Accessories Sales</span>
            </div>

            <div
              className="kpi-card"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="kpi-title">Car Wash &amp; Spa</span>
                <Droplets size={16} style={{ color: '#059669' }} />
              </div>
              <span className="kpi-value" style={{ color: '#059669' }}>
                ₹ {formatInr(report.carWashRevenue)}
              </span>
              <span className="kpi-sub">Detailing &amp; Washing</span>
            </div>

            <div
              className="kpi-card"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="kpi-title">Discounts Given</span>
                <Percent size={16} style={{ color: '#ef4444' }} />
              </div>
              <span className="kpi-value" style={{ color: '#ef4444' }}>
                ₹ {formatInr(report.totalDiscountsGiven)}
              </span>
              <span className="kpi-sub">Promotions &amp; Concessions</span>
            </div>

            <div
              className="kpi-card"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="kpi-title">GST (18%) Collected</span>
                <Receipt size={16} style={{ color: '#d97706' }} />
              </div>
              <span className="kpi-value" style={{ color: '#d97706' }}>
                ₹ {formatInr(report.totalGstCollected)}
              </span>
              <span className="kpi-sub">CGST (9%) + SGST (9%)</span>
            </div>

            <div
              className="kpi-card"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="kpi-title">Avg Ticket Value</span>
                <Users size={16} style={{ color: '#0f172a' }} />
              </div>
              <span className="kpi-value" style={{ color: '#0f172a' }}>
                ₹ {formatInr(avgOrderValue)}
              </span>
              <span className="kpi-sub">
                {report.totalCustomersCount} Total Registered Clients
              </span>
            </div>
          </div>

          {/* Analytics Wing Breakdown & Top Items */}
          <div
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}
          >
            {/* Revenue Share */}
            <div
              className="data-table-card"
              style={{ padding: 20, background: '#ffffff' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                <h3
                  style={{
                    fontSize: '0.96rem',
                    fontWeight: 800,
                    color: '#0f172a',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Sparkles size={16} style={{ color: '#2563eb' }} />
                  Revenue Share by Business Division
                </h3>
                <span
                  style={{
                    fontSize: '0.74rem',
                    color: '#64748b',
                    fontWeight: 600,
                  }}
                >
                  Live Department Audit
                </span>
              </div>

              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                {/* Accessories */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                      marginBottom: 6,
                      fontWeight: 700,
                    }}
                  >
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: '#1e293b',
                      }}
                    >
                      <Package size={14} style={{ color: '#2563eb' }} /> Car
                      Accessories
                    </span>
                    <span
                      style={{ fontFamily: 'JetBrains Mono', color: '#0f172a' }}
                    >
                      ₹ {formatInr(report.accessoriesRevenue)}{' '}
                      <span style={{ color: '#2563eb', fontWeight: 800 }}>
                        ({accessoriesPct}%)
                      </span>
                    </span>
                  </div>
                  <div
                    style={{
                      height: 9,
                      background: '#f1f5f9',
                      borderRadius: 9999,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${accessoriesPct}%`,
                        background: 'linear-gradient(90deg, #3b82f6, #1d4ed8)',
                        borderRadius: 9999,
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Wash & Detailing */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                      marginBottom: 6,
                      fontWeight: 700,
                    }}
                  >
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: '#1e293b',
                      }}
                    >
                      <Droplets size={14} style={{ color: '#059669' }} /> Car
                      Wash &amp; Detailing Spa
                    </span>
                    <span
                      style={{ fontFamily: 'JetBrains Mono', color: '#0f172a' }}
                    >
                      ₹ {formatInr(report.carWashRevenue)}{' '}
                      <span style={{ color: '#059669', fontWeight: 800 }}>
                        ({washPct}%)
                      </span>
                    </span>
                  </div>
                  <div
                    style={{
                      height: 9,
                      background: '#f1f5f9',
                      borderRadius: 9999,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${washPct}%`,
                        background: 'linear-gradient(90deg, #10b981, #059669)',
                        borderRadius: 9999,
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Used Cars Sales */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.82rem',
                      marginBottom: 6,
                      fontWeight: 700,
                    }}
                  >
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: '#1e293b',
                      }}
                    >
                      <Car size={14} style={{ color: '#d97706' }} /> Used Cars
                      Sales
                    </span>
                    <span
                      style={{ fontFamily: 'JetBrains Mono', color: '#0f172a' }}
                    >
                      ₹ {formatInr(report.usedCarsRevenue)}{' '}
                      <span style={{ color: '#d97706', fontWeight: 800 }}>
                        ({usedCarsPct}%)
                      </span>
                    </span>
                  </div>
                  <div
                    style={{
                      height: 9,
                      background: '#f1f5f9',
                      borderRadius: 9999,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${usedCarsPct}%`,
                        background: 'linear-gradient(90deg, #f59e0b, #d97706)',
                        borderRadius: 9999,
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Top Selling Products */}
            <div
              className="data-table-card"
              style={{ padding: 20, background: '#ffffff' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                <h3
                  style={{
                    fontSize: '0.96rem',
                    fontWeight: 800,
                    color: '#0f172a',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Tag size={16} style={{ color: '#0f172a' }} />
                  Top Selling Products &amp; Services
                </h3>
                <span
                  style={{
                    fontSize: '0.74rem',
                    color: '#64748b',
                    fontWeight: 600,
                  }}
                >
                  Ranked by Volume
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {report.topSellingItems.length === 0 ? (
                  <div style={{ color: '#94a3b8', fontSize: '0.82rem' }}>
                    No items billed yet.
                  </div>
                ) : (
                  report.topSellingItems.slice(0, 4).map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '7px 10px',
                        background: '#f8fafc',
                        border: '1px solid #f1f5f9',
                        borderRadius: 8,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <span
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 6,
                            background: '#0f172a',
                            color: '#ffffff',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <span
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            color: '#0f172a',
                          }}
                        >
                          {item.itemName}
                        </span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span
                          style={{
                            fontFamily: 'JetBrains Mono',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            color: '#0f172a',
                          }}
                        >
                          ₹ {item.totalRevenue.toLocaleString('en-IN')}
                        </span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            color: '#64748b',
                            marginLeft: 6,
                          }}
                        >
                          ({item.quantitySold} sold)
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Staff Billing Performance Leaderboard */}
          <div
            className="data-table-card"
            style={{ padding: 20, background: '#ffffff', marginTop: 14 }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <h3
                style={{
                  fontSize: '0.96rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Users size={16} style={{ color: '#2563eb' }} />
                Staff Billing Performance &amp; Revenue Leaderboard
              </h3>
              <span
                style={{
                  fontSize: '0.74rem',
                  color: '#64748b',
                  fontWeight: 600,
                }}
              >
                Live Staff Contribution Audit
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 12,
              }}
            >
              {!report.staffSales || report.staffSales.length === 0 ? (
                <div
                  style={{
                    color: '#94a3b8',
                    fontSize: '0.82rem',
                    padding: '12px 4px',
                  }}
                >
                  No individual staff billing records found yet.
                </div>
              ) : (
                report.staffSales.map((staff, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '14px 16px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: 800,
                          color: '#0f172a',
                          fontSize: '0.9rem',
                        }}
                      >
                        {staff.staffName || 'Counter Staff'}
                      </div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#64748b',
                          marginTop: 3,
                        }}
                      >
                        {staff.invoicesCount} Invoices &bull; Avg ₹
                        {Math.round(staff.avgInvoiceValue).toLocaleString(
                          'en-IN',
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontWeight: 800,
                          color: '#2563eb',
                          fontFamily: 'JetBrains Mono',
                          fontSize: '1.02rem',
                        }}
                      >
                        ₹ {formatInr(staff.totalBilled)}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                        Total Billed
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Ledger Teaser Card */}
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 'var(--radius-lg)',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: 800,
                  color: '#0f172a',
                  fontSize: '0.92rem',
                }}
              >
                Looking for Detailed Invoices &amp; Tax Audit?
              </div>
              <div
                style={{
                  fontSize: '0.76rem',
                  color: '#64748b',
                  marginTop: 2,
                }}
              >
                Switch to the dedicated Invoices Ledger tab for full-height
                table inspection, filtering, and printing.
              </div>
            </div>
            <button
              type="button"
              className="primary-action-btn"
              onClick={() => setActiveReportTab('ledger')}
            >
              <span>
                View Full Invoices Ledger ({filteredBills.length} Invoices)
              </span>
              <ArrowRight size={14} />
            </button>
          </div>
        </>
      )}

      {/* TAB 2: DETAILED INVOICE LEDGER (FULL HEIGHT) */}
      {activeReportTab === 'ledger' && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            flex: 1,
            minHeight: 0,
          }}
        >
          {/* Quick Stats Ribbon */}
          <div
            style={{
              display: 'flex',
              gap: 16,
              flexWrap: 'wrap',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 'var(--radius-md)',
              padding: '12px 18px',
              alignItems: 'center',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.82rem',
              }}
            >
              <span style={{ color: '#64748b', fontWeight: 600 }}>
                Total Billed:
              </span>
              <span
                style={{
                  fontFamily: 'JetBrains Mono',
                  fontWeight: 800,
                  color: '#0f172a',
                }}
              >
                ₹{' '}
                {formatInr(
                  filteredBills.reduce((s, b) => s + b.totalAmount, 0),
                )}
              </span>
            </div>
            <span style={{ color: '#cbd5e1' }}>&bull;</span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.82rem',
              }}
            >
              <span style={{ color: '#64748b', fontWeight: 600 }}>
                Invoices Filtered:
              </span>
              <span style={{ fontWeight: 800, color: '#2563eb' }}>
                {filteredBills.length}
              </span>
            </div>
            <span style={{ color: '#cbd5e1' }}>&bull;</span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.82rem',
              }}
            >
              <span style={{ color: '#64748b', fontWeight: 600 }}>
                GST (18%) Total:
              </span>
              <span
                style={{
                  fontFamily: 'JetBrains Mono',
                  fontWeight: 700,
                  color: '#d97706',
                }}
              >
                ₹{' '}
                {formatInr(filteredBills.reduce((s, b) => s + b.gstAmount, 0))}
              </span>
            </div>
            <span style={{ color: '#cbd5e1' }}>&bull;</span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.82rem',
              }}
            >
              <span style={{ color: '#64748b', fontWeight: 600 }}>
                Total Discounts:
              </span>
              <span
                style={{
                  fontFamily: 'JetBrains Mono',
                  fontWeight: 700,
                  color: '#ef4444',
                }}
              >
                ₹{' '}
                {formatInr(
                  filteredBills.reduce((s, b) => s + b.discountAmount, 0),
                )}
              </span>
            </div>
          </div>

          {/* Filter Ledger Controls */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="search-box-container" style={{ width: 340 }}>
                <Search size={14} className="search-icon-pos" />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Search by Invoice #, Name, Phone, Vehicle, Address..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                {['All Time', 'Today'].map((range) => (
                  <button
                    key={range}
                    type="button"
                    className={`cat-pill ${selectedDateRange === range ? 'active' : ''}`}
                    style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                    onClick={() => setSelectedDateRange(range)}
                  >
                    <span>{range}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Mode Filter */}
            <div style={{ display: 'flex', gap: 6 }}>
              {['All', 'Cash', 'UPI', 'Card', 'Online'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`cat-pill ${selectedPaymentMode === mode ? 'active' : ''}`}
                  style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                  onClick={() => setSelectedPaymentMode(mode)}
                >
                  <span>{mode}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Invoice Ledger Table with Increased Height */}
          <div
            className="data-table-card"
            style={{
              flex: 1,
              minHeight: 520,
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 4px 20px -2px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div
              className="table-responsive"
              style={{
                flex: 1,
                maxHeight: 'calc(100vh - 270px)',
                height: '100%',
              }}
            >
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Date &amp; Time</th>
                    <th>Customer &amp; Phone</th>
                    <th>Vehicle No</th>
                    <th>Address</th>
                    <th>Billed By</th>
                    <th>Items</th>
                    <th>Subtotal</th>
                    <th>Discount</th>
                    <th>GST (18%)</th>
                    <th>Total (₹)</th>
                    <th>Payment</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBills.length === 0 ? (
                    <tr>
                      <td
                        colSpan={13}
                        style={{
                          textAlign: 'center',
                          padding: 30,
                          color: '#94a3b8',
                        }}
                      >
                        No invoices matching current search or filters.
                      </td>
                    </tr>
                  ) : (
                    filteredBills.map((b) => (
                      <tr key={b.id}>
                        <td
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 800,
                            color: '#0f172a',
                          }}
                        >
                          {b.billNumber}
                        </td>
                        <td style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {new Date(b.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            {b.customerName}
                          </div>
                          <div
                            style={{
                              fontFamily: 'monospace',
                              fontSize: '0.72rem',
                              color: '#64748b',
                            }}
                          >
                            {b.customerPhone}
                          </div>
                        </td>
                        <td
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 600,
                            color: '#0f172a',
                          }}
                        >
                          {b.vehicleNumber || '-'}
                        </td>
                        <td
                          style={{
                            fontSize: '0.75rem',
                            color: '#64748b',
                            maxWidth: 140,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={b.customerAddress || ''}
                        >
                          {b.customerAddress || '-'}
                        </td>
                        <td>
                          <span
                            style={{
                              fontWeight: 700,
                              color: '#1e293b',
                              fontSize: '0.76rem',
                              background: '#f1f5f9',
                              padding: '3px 8px',
                              borderRadius: 6,
                              display: 'inline-block',
                            }}
                          >
                            {b.staffName || 'Admin'}
                          </span>
                        </td>
                        <td>
                          <span
                            className="cat-pill"
                            style={{ padding: '2px 8px', fontSize: '0.7rem' }}
                          >
                            {b.itemsCount} items
                          </span>
                        </td>
                        <td
                          style={{
                            fontFamily: 'JetBrains Mono',
                            color: '#475569',
                            fontWeight: 600,
                          }}
                        >
                          ₹ {formatInr(b.subTotal)}
                        </td>
                        <td
                          style={{
                            fontFamily: 'JetBrains Mono',
                            fontWeight: 600,
                            color: b.discountAmount > 0 ? '#ef4444' : '#94a3b8',
                          }}
                        >
                          {b.discountAmount > 0
                            ? `- ₹ ${formatInr(b.discountAmount)}`
                            : '₹ 0'}
                        </td>
                        <td
                          style={{
                            fontFamily: 'JetBrains Mono',
                            fontWeight: 600,
                            color: '#d97706',
                          }}
                        >
                          ₹ {formatInr(b.gstAmount)}
                        </td>
                        <td
                          style={{
                            fontFamily: 'JetBrains Mono',
                            fontWeight: 800,
                            fontSize: '0.88rem',
                            color: '#0f172a',
                          }}
                        >
                          ₹ {formatInr(b.totalAmount)}
                        </td>
                        <td>
                          <span
                            className="role-tag"
                            style={{
                              background:
                                b.paymentMode === 'Cash'
                                  ? 'rgba(34, 197, 94, 0.12)'
                                  : 'rgba(59, 130, 246, 0.12)',
                              color:
                                b.paymentMode === 'Cash'
                                  ? '#16a34a'
                                  : '#2563eb',
                            }}
                          >
                            {b.paymentMode}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              type="button"
                              className="secondary-btn"
                              style={{
                                padding: '4px 8px',
                                fontSize: '0.74rem',
                              }}
                              title="Quick Breakdown"
                              onClick={() => handleOpenInvoice(b.id)}
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              type="button"
                              className="primary-action-btn"
                              style={{
                                padding: '4px 8px',
                                fontSize: '0.74rem',
                              }}
                              title="Print Full GST Tax Invoice"
                              onClick={async () => {
                                const full = await billingApi.getBillById(b.id);
                                onViewInvoice(full);
                              }}
                            >
                              <Printer size={13} />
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

      {/* Quick Invoice Detail Slide-Over Modal */}
      {selectedInvoice && (
        <div className="modal-overlay" onClick={() => setSelectedInvoice(null)}>
          <div
            className="modal-content-card"
            style={{ maxWidth: 540 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                  Invoice Details
                </h3>
                <span
                  style={{
                    fontFamily: 'monospace',
                    fontSize: '0.8rem',
                    color: '#64748b',
                  }}
                >
                  {selectedInvoice.billNumber}
                </span>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedInvoice(null)}
              >
                &times;
              </button>
            </div>

            <div className="modal-body">
              {/* Customer Info Card */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '12px 14px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 10,
                  fontSize: '0.8rem',
                }}
              >
                <div>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>
                    Customer Name:
                  </div>
                  <div style={{ fontWeight: 800, color: '#0f172a' }}>
                    {selectedInvoice.customerName}
                  </div>
                  <div style={{ color: '#64748b' }}>
                    Ph: {selectedInvoice.customerPhone}
                  </div>
                </div>
                <div>
                  <div style={{ color: '#64748b', fontSize: '0.72rem' }}>
                    Vehicle &amp; Address:
                  </div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>
                    {selectedInvoice.vehicleNumber || 'Walk-in'}
                  </div>
                  <div style={{ color: '#64748b' }}>
                    {selectedInvoice.customerAddress || 'No address registered'}
                  </div>
                </div>
              </div>

              {/* Items List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div
                  style={{
                    fontSize: '0.74rem',
                    textTransform: 'uppercase',
                    color: '#64748b',
                    fontWeight: 700,
                  }}
                >
                  Itemized Charges:
                </div>
                {selectedInvoice.items.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      background: '#ffffff',
                      border: '1px solid #f1f5f9',
                      borderRadius: 6,
                      fontSize: '0.8rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>
                        {item.itemName}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                        Qty: {item.quantity} &bull; Rate: ₹{' '}
                        {item.unitPrice.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div
                      style={{
                        fontFamily: 'JetBrains Mono',
                        fontWeight: 700,
                        color: '#0f172a',
                      }}
                    >
                      ₹ {item.totalPrice.toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>

              {/* Calculation Breakdown */}
              <div
                style={{
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  fontSize: '0.8rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#64748b',
                  }}
                >
                  <span>Subtotal:</span>
                  <span style={{ fontFamily: 'monospace' }}>
                    ₹ {selectedInvoice.subTotal.toLocaleString('en-IN')}
                  </span>
                </div>
                {selectedInvoice.discountAmount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#ef4444',
                    }}
                  >
                    <span>
                      Discount ({selectedInvoice.discountPercentage}%):
                    </span>
                    <span style={{ fontFamily: 'monospace' }}>
                      - ₹{' '}
                      {selectedInvoice.discountAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#64748b',
                  }}
                >
                  <span>CGST (9%):</span>
                  <span style={{ fontFamily: 'monospace' }}>
                    ₹ {(selectedInvoice.gstAmount / 2).toFixed(2)}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    color: '#64748b',
                  }}
                >
                  <span>SGST (9%):</span>
                  <span style={{ fontFamily: 'monospace' }}>
                    ₹ {(selectedInvoice.gstAmount / 2).toFixed(2)}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 800,
                    fontSize: '0.95rem',
                    borderTop: '1px solid #0f172a',
                    paddingTop: 6,
                    marginTop: 4,
                  }}
                >
                  <span>Grand Total:</span>
                  <span style={{ fontFamily: 'monospace' }}>
                    ₹ {selectedInvoice.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setSelectedInvoice(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="primary-action-btn"
                onClick={() => {
                  const billToPrint = selectedInvoice;
                  setSelectedInvoice(null);
                  onViewInvoice(billToPrint);
                }}
              >
                <Printer size={14} />
                <span>Print GST Tax Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
