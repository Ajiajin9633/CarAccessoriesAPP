import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Eye,
  Printer,
  Wallet,
  Tag,
  Percent,
  Receipt,
  Users,
  Car,
  Droplets,
  Package,
  BarChart3,
  ArrowRight,
  RefreshCw,
  TrendingUp,
  ShoppingCart,
  FileText,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  RotateCcw,
} from 'lucide-react';
import { DashboardReport, Bill } from '../types';
import { reportsApi, billingApi, DashboardFilterParams } from '../services/api';

interface ReportsViewProps {
  onViewInvoice: (bill: Bill) => void;
}

type PeriodMode = 'all' | 'today' | 'week' | 'month';

const getIsoWeekValue = (date: Date): string => {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

const getWeekDateRange = (weekStr: string): { start: Date; end: Date } => {
  const parts = weekStr.split('-W');
  const year = Number(parts[0]) || new Date().getFullYear();
  const week = Number(parts[1]) || 1;
  const jan4 = new Date(year, 0, 4);
  const jan4Day = jan4.getDay() || 7;
  const mondayOfWeek1 = new Date(year, 0, 4 - (jan4Day - 1));
  const start = new Date(mondayOfWeek1);
  start.setDate(mondayOfWeek1.getDate() + (week - 1) * 7);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

const shiftIsoWeek = (weekStr: string, deltaWeeks: number): string => {
  const { start } = getWeekDateRange(weekStr);
  start.setDate(start.getDate() + deltaWeeks * 7);
  return getIsoWeekValue(start);
};

const getCurrentMonthValue = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const getMonthDateRange = (monthStr: string): { start: Date; end: Date } => {
  const [y, m] = monthStr.split('-').map(Number);
  const year = y || new Date().getFullYear();
  const month = m || new Date().getMonth() + 1;
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
};

const shiftMonthValue = (monthStr: string, deltaMonths: number): string => {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return getCurrentMonthValue(d);
};

const formatShortDate = (d: Date) =>
  d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

const formatMonthLabel = (monthStr: string) => {
  const { start } = getMonthDateRange(monthStr);
  return start.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

const KpiWaveSvg: React.FC<{ color: string }> = ({ color }) => (
  <svg
    className="exec-kpi-wave"
    viewBox="0 0 240 60"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      d="M0,45 C45,25 85,52 135,34 C178,18 208,42 240,22 L240,60 L0,60 Z"
      fill={color}
      fillOpacity="0.22"
    />
    <path
      d="M0,52 C55,34 105,56 155,40 C192,28 218,46 240,34 L240,60 L0,60 Z"
      fill={color}
      fillOpacity="0.32"
    />
  </svg>
);

export const ReportsView: React.FC<ReportsViewProps> = ({ onViewInvoice }) => {
  const [report, setReport] = useState<DashboardReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [staffOptions, setStaffOptions] = useState<string[]>([]);

  // Tab State: 'overview' vs 'ledger'
  const [activeReportTab, setActiveReportTab] = useState<'overview' | 'ledger'>(
    'overview',
  );

  // Sort toggle for Top Selling Products & Services
  const [topSortBy, setTopSortBy] = useState<'volume' | 'revenue'>('volume');

  // Unified Report Filters (apply to Overview KPIs/charts AND Ledger table)
  const [periodMode, setPeriodMode] = useState<PeriodMode>('all');
  const [selectedWeek, setSelectedWeek] = useState<string>(() =>
    getIsoWeekValue(new Date()),
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentMonthValue(new Date()),
  );
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<string>('All');
  const [selectedStaff, setSelectedStaff] = useState<string>('All');
  const [search, setSearch] = useState('');

  // Quick detail drawer
  const [selectedInvoice, setSelectedInvoice] = useState<Bill | null>(null);

  const buildFilterParams = useCallback((): DashboardFilterParams => {
    const params: DashboardFilterParams = {};

    if (periodMode === 'today') {
      const now = new Date();
      const start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
        0,
      );
      const end = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999,
      );
      params.startDate = start.toISOString();
      params.endDate = end.toISOString();
    } else if (periodMode === 'week') {
      const { start, end } = getWeekDateRange(selectedWeek);
      params.startDate = start.toISOString();
      params.endDate = end.toISOString();
    } else if (periodMode === 'month') {
      const { start, end } = getMonthDateRange(selectedMonth);
      params.startDate = start.toISOString();
      params.endDate = end.toISOString();
    }

    if (selectedPaymentMode !== 'All') {
      params.paymentMode = selectedPaymentMode;
    }
    if (selectedStaff !== 'All') {
      params.staffName = selectedStaff;
    }
    if (search.trim()) {
      params.search = search.trim();
    }

    return params;
  }, [
    periodMode,
    selectedWeek,
    selectedMonth,
    selectedPaymentMode,
    selectedStaff,
    search,
  ]);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportsApi.getDashboard(buildFilterParams());
      setReport(data);
      if (data.availableStaff && data.availableStaff.length > 0) {
        setStaffOptions(data.availableStaff);
      } else if (data.staffSales && data.staffSales.length > 0) {
        setStaffOptions((prev) =>
          prev.length > 0 ? prev : data.staffSales!.map((s) => s.staffName),
        );
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [buildFilterParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadReport();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadReport]);

  const handleOpenInvoice = async (id: number) => {
    try {
      const fullBill = await billingApi.getBillById(id);
      setSelectedInvoice(fullBill);
    } catch (err: any) {
      alert(err.message || 'Error opening invoice');
    }
  };

  const resetAllFilters = () => {
    setPeriodMode('all');
    setSelectedWeek(getIsoWeekValue(new Date()));
    setSelectedMonth(getCurrentMonthValue(new Date()));
    setSelectedPaymentMode('All');
    setSelectedStaff('All');
    setSearch('');
  };

  const hasActiveFilter =
    periodMode !== 'all' ||
    selectedPaymentMode !== 'All' ||
    selectedStaff !== 'All' ||
    search.trim().length > 0;

  // Round off all monetary amounts cleanly (no decimal points)
  const formatInr = (val: number) => {
    return Math.round(val || 0).toLocaleString('en-IN');
  };

  const getKpiNumberSize = (formatted: string) => {
    if (formatted.length >= 15) return '1.02rem';
    if (formatted.length >= 12) return '1.14rem';
    if (formatted.length >= 9) return '1.26rem';
    return '1.42rem';
  };

  const weekRange = getWeekDateRange(selectedWeek);
  const weekRangeLabel = `${formatShortDate(weekRange.start)} - ${formatShortDate(weekRange.end)}`;

  const filteredBills = report ? report.recentBills : [];

  const avgOrderValue =
    report && report.totalBillsCount > 0
      ? Math.round(report.totalRevenue / report.totalBillsCount)
      : 0;

  const accessoriesPct =
    report && report.totalRevenue > 0
      ? Math.round((report.accessoriesRevenue / report.totalRevenue) * 100)
      : 0;
  const washPct =
    report && report.totalRevenue > 0
      ? Math.round((report.carWashRevenue / report.totalRevenue) * 100)
      : 0;
  const usedCarsPct =
    report && report.totalRevenue > 0
      ? Math.round((report.usedCarsRevenue / report.totalRevenue) * 100)
      : 0;

  const sortedTopItems = report
    ? [...report.topSellingItems]
        .sort((a, b) =>
          topSortBy === 'revenue'
            ? b.totalRevenue - a.totalRevenue
            : b.quantitySold - a.quantitySold,
        )
        .slice(0, 4)
    : [];

  const grossRevStr = formatInr(report?.totalRevenue || 0);
  const accRevStr = formatInr(report?.accessoriesRevenue || 0);
  const washRevStr = formatInr(report?.carWashRevenue || 0);
  const discountStr = formatInr(report?.totalDiscountsGiven || 0);
  const gstStr = formatInr(report?.totalGstCollected || 0);
  const avgTicketStr = formatInr(avgOrderValue);

  return (
    <div className="master-page-container reports-executive-shell">
      {/* Header */}
      <div className="master-header">
        <div
          className="master-title-group"
          style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}
        >
          <div className="reports-header-icon-badge">
            <BarChart3 size={18} />
          </div>
          <div>
            <h2>Sales Ledger &amp; Business Intelligence</h2>
            <p>
              Detailed invoice breakdown, customer visit audit, revenue by
              automotive wing, and tax analytics.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            type="button"
            className="reports-print-btn"
            onClick={() => window.print()}
          >
            <Printer size={14} />
            <span>Print Report</span>
          </button>
          <button
            type="button"
            className="reports-emerald-btn"
            onClick={loadReport}
          >
            <RefreshCw size={14} />
            <span>Refresh Ledger</span>
          </button>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="reports-tabs-bar">
        <button
          type="button"
          className={`reports-tab-pill ${activeReportTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveReportTab('overview')}
        >
          <BarChart3 size={15} />
          <span>Executive Overview &amp; Division Analytics</span>
        </button>
        <button
          type="button"
          className={`reports-tab-pill ${activeReportTab === 'ledger' ? 'active' : ''}`}
          onClick={() => setActiveReportTab('ledger')}
        >
          <Receipt size={15} />
          <span>Detailed Invoices Ledger ({filteredBills.length})</span>
        </button>
      </div>

      {/* Unified Report Filter Bar (All Time / Today / Week Wise / Month Selection + Payment / Staff / Search) */}
      <div className="reports-filter-card">
        <div className="reports-filter-group">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: '#064e3b',
              fontWeight: 700,
              fontSize: '0.76rem',
              marginRight: 2,
            }}
          >
            <Filter size={13} />
            <span>Period:</span>
          </div>

          {[
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'Week Wise' },
            { id: 'month', label: 'Month Wise' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`reports-tab-pill ${periodMode === item.id ? 'active' : ''}`}
              style={{ padding: '5px 12px', fontSize: '0.75rem' }}
              onClick={() => setPeriodMode(item.id as PeriodMode)}
            >
              {item.id === 'week' || item.id === 'month' ? (
                <Calendar size={12} />
              ) : null}
              <span>{item.label}</span>
            </button>
          ))}

          {/* Week Wise Selector */}
          {periodMode === 'week' && (
            <div className="reports-period-input-box">
              <button
                type="button"
                className="reports-nav-icon-btn"
                title="Previous Week"
                onClick={() => setSelectedWeek((w) => shiftIsoWeek(w, -1))}
              >
                <ChevronLeft size={13} />
              </button>
              <input
                type="week"
                className="reports-native-picker"
                value={selectedWeek}
                onChange={(e) => {
                  if (e.target.value) setSelectedWeek(e.target.value);
                }}
                aria-label="Select Week"
              />
              <span className="reports-period-range-label">
                {weekRangeLabel}
              </span>
              <button
                type="button"
                className="reports-nav-icon-btn"
                title="Next Week"
                onClick={() => setSelectedWeek((w) => shiftIsoWeek(w, 1))}
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}

          {/* Month Wise / Month Selection */}
          {periodMode === 'month' && (
            <div className="reports-period-input-box">
              <button
                type="button"
                className="reports-nav-icon-btn"
                title="Previous Month"
                onClick={() => setSelectedMonth((m) => shiftMonthValue(m, -1))}
              >
                <ChevronLeft size={13} />
              </button>
              <input
                type="month"
                className="reports-native-picker"
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                aria-label="Select Month"
              />
              <span className="reports-period-range-label">
                {formatMonthLabel(selectedMonth)}
              </span>
              <button
                type="button"
                className="reports-nav-icon-btn"
                title="Next Month"
                onClick={() => setSelectedMonth((m) => shiftMonthValue(m, 1))}
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}
        </div>

        {/* Right Side Filters: Search, Payment Mode, Staff & Reset */}
        <div className="reports-filter-group">
          <div className="search-box-container" style={{ width: 220 }}>
            <Search size={13} className="search-icon-pos" />
            <input
              type="text"
              className="search-input"
              style={{ padding: '6px 10px 6px 30px', fontSize: '0.76rem' }}
              placeholder="Invoice #, Name, Phone, Vehicle..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="reports-filter-select"
            value={selectedPaymentMode}
            onChange={(e) => setSelectedPaymentMode(e.target.value)}
            aria-label="Filter by Payment Mode"
          >
            <option value="All">Payment: All</option>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
            <option value="Online">Online</option>
          </select>

          <select
            className="reports-filter-select"
            value={selectedStaff}
            onChange={(e) => setSelectedStaff(e.target.value)}
            aria-label="Filter by Staff"
          >
            <option value="All">Staff: All</option>
            {staffOptions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              className="reports-print-btn"
              style={{
                padding: '6px 11px',
                fontSize: '0.74rem',
                borderColor: '#fca5a5',
                color: '#dc2626',
              }}
              onClick={resetAllFilters}
              title="Reset All Filters"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {loading && !report ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#475569' }}>
          Loading comprehensive business analytics &amp; invoice ledger...
        </div>
      ) : report ? (
        <>
          {/* TAB 1: EXECUTIVE OVERVIEW */}
          {activeReportTab === 'overview' && (
            <>
              {/* 6 KPI Cards Row */}
              <div className="reports-kpi-grid">
                {/* Card 1: Gross Revenue */}
                <div className="exec-kpi-card kpi-blue">
                  <KpiWaveSvg color="#60a5fa" />
                  <div className="exec-kpi-inner">
                    <div className="exec-kpi-top">
                      <div className="exec-kpi-label-wrap">
                        <div
                          className="exec-kpi-icon-circle"
                          style={{ background: '#dbeafe', color: '#2563eb' }}
                        >
                          <TrendingUp size={13} />
                        </div>
                        <span className="exec-kpi-title">Gross Revenue</span>
                      </div>
                      <Wallet
                        size={14}
                        style={{ color: '#64748b', flexShrink: 0 }}
                      />
                    </div>

                    <div className="exec-kpi-value-wrap">
                      <span
                        className="exec-kpi-currency"
                        style={{ color: '#0f172a' }}
                      >
                        ₹
                      </span>
                      <span
                        className="exec-kpi-number"
                        style={{
                          color: '#0f172a',
                          fontSize: getKpiNumberSize(grossRevStr),
                        }}
                      >
                        {grossRevStr}
                      </span>
                    </div>

                    <div className="exec-kpi-footer">
                      <TrendingUp size={12} style={{ color: '#059669' }} />
                      <span>{report.totalBillsCount} Invoices Billed</span>
                    </div>
                  </div>
                </div>

                {/* Card 2: Car Accessories */}
                <div className="exec-kpi-card kpi-purple">
                  <KpiWaveSvg color="#a78bfa" />
                  <div className="exec-kpi-inner">
                    <div className="exec-kpi-top">
                      <div className="exec-kpi-label-wrap">
                        <div
                          className="exec-kpi-icon-circle"
                          style={{ background: '#ede9fe', color: '#7c3aed' }}
                        >
                          <ShoppingCart size={13} />
                        </div>
                        <span className="exec-kpi-title">Car Accessories</span>
                      </div>
                      <Package
                        size={14}
                        style={{ color: '#6366f1', flexShrink: 0 }}
                      />
                    </div>

                    <div className="exec-kpi-value-wrap">
                      <span
                        className="exec-kpi-currency"
                        style={{ color: '#0f172a' }}
                      >
                        ₹
                      </span>
                      <span
                        className="exec-kpi-number"
                        style={{
                          color: '#0f172a',
                          fontSize: getKpiNumberSize(accRevStr),
                        }}
                      >
                        {accRevStr}
                      </span>
                    </div>

                    <div className="exec-kpi-footer">
                      <TrendingUp size={12} style={{ color: '#059669' }} />
                      <span>Retail Accessories Sales</span>
                    </div>
                  </div>
                </div>

                {/* Card 3: Car Wash & Spa */}
                <div className="exec-kpi-card kpi-emerald">
                  <KpiWaveSvg color="#34d399" />
                  <div className="exec-kpi-inner">
                    <div className="exec-kpi-top">
                      <div className="exec-kpi-label-wrap">
                        <div
                          className="exec-kpi-icon-circle"
                          style={{
                            background: '#d1fae5',
                            color: '#059669',
                            fontWeight: 800,
                            fontSize: '0.75rem',
                          }}
                        >
                          ₹
                        </div>
                        <span className="exec-kpi-title">
                          Car Wash &amp; Spa
                        </span>
                      </div>
                      <Droplets
                        size={14}
                        style={{ color: '#059669', flexShrink: 0 }}
                      />
                    </div>

                    <div className="exec-kpi-value-wrap">
                      <span
                        className="exec-kpi-currency"
                        style={{ color: '#0f172a' }}
                      >
                        ₹
                      </span>
                      <span
                        className="exec-kpi-number"
                        style={{
                          color: '#0f172a',
                          fontSize: getKpiNumberSize(washRevStr),
                        }}
                      >
                        {washRevStr}
                      </span>
                    </div>

                    <div className="exec-kpi-footer">
                      <TrendingUp size={12} style={{ color: '#059669' }} />
                      <span>Detailing &amp; Washing</span>
                    </div>
                  </div>
                </div>

                {/* Card 4: Discounts Given */}
                <div className="exec-kpi-card kpi-rose">
                  <KpiWaveSvg color="#fb7185" />
                  <div className="exec-kpi-inner">
                    <div className="exec-kpi-top">
                      <div className="exec-kpi-label-wrap">
                        <div
                          className="exec-kpi-icon-circle"
                          style={{ background: '#ffe4e6', color: '#e11d48' }}
                        >
                          <Percent size={12} />
                        </div>
                        <span className="exec-kpi-title">Discounts Given</span>
                      </div>
                      <Percent
                        size={14}
                        style={{ color: '#e11d48', flexShrink: 0 }}
                      />
                    </div>

                    <div className="exec-kpi-value-wrap">
                      <span
                        className="exec-kpi-currency"
                        style={{ color: '#e11d48' }}
                      >
                        ₹
                      </span>
                      <span
                        className="exec-kpi-number"
                        style={{
                          color: '#e11d48',
                          fontSize: getKpiNumberSize(discountStr),
                        }}
                      >
                        {discountStr}
                      </span>
                    </div>

                    <div className="exec-kpi-footer">
                      <TrendingUp size={12} style={{ color: '#059669' }} />
                      <span>Promotions &amp; Concessions</span>
                    </div>
                  </div>
                </div>

                {/* Card 5: GST Collected */}
                <div className="exec-kpi-card kpi-amber">
                  <KpiWaveSvg color="#fbbf24" />
                  <div className="exec-kpi-inner">
                    <div className="exec-kpi-top">
                      <div className="exec-kpi-label-wrap">
                        <div
                          className="exec-kpi-icon-circle"
                          style={{
                            background: '#fef3c7',
                            color: '#d97706',
                            fontSize: '0.55rem',
                            fontWeight: 900,
                          }}
                        >
                          GST
                        </div>
                        <span className="exec-kpi-title">
                          GST (18%) Collected
                        </span>
                      </div>
                      <Receipt
                        size={14}
                        style={{ color: '#d97706', flexShrink: 0 }}
                      />
                    </div>

                    <div className="exec-kpi-value-wrap">
                      <span
                        className="exec-kpi-currency"
                        style={{ color: '#b45309' }}
                      >
                        ₹
                      </span>
                      <span
                        className="exec-kpi-number"
                        style={{
                          color: '#b45309',
                          fontSize: getKpiNumberSize(gstStr),
                        }}
                      >
                        {gstStr}
                      </span>
                    </div>

                    <div className="exec-kpi-footer">
                      <TrendingUp size={12} style={{ color: '#059669' }} />
                      <span>CGST (9%) + SGST (9%)</span>
                    </div>
                  </div>
                </div>

                {/* Card 6: Avg Ticket Value */}
                <div className="exec-kpi-card kpi-indigo">
                  <KpiWaveSvg color="#818cf8" />
                  <div className="exec-kpi-inner">
                    <div className="exec-kpi-top">
                      <div className="exec-kpi-label-wrap">
                        <div
                          className="exec-kpi-icon-circle"
                          style={{ background: '#e0e7ff', color: '#4f46e5' }}
                        >
                          <Users size={13} />
                        </div>
                        <span className="exec-kpi-title">Avg Ticket Value</span>
                      </div>
                      <Users
                        size={14}
                        style={{ color: '#4f46e5', flexShrink: 0 }}
                      />
                    </div>

                    <div className="exec-kpi-value-wrap">
                      <span
                        className="exec-kpi-currency"
                        style={{ color: '#0f172a' }}
                      >
                        ₹
                      </span>
                      <span
                        className="exec-kpi-number"
                        style={{
                          color: '#0f172a',
                          fontSize: getKpiNumberSize(avgTicketStr),
                        }}
                      >
                        {avgTicketStr}
                      </span>
                    </div>

                    <div className="exec-kpi-footer">
                      <Users size={12} style={{ color: '#059669' }} />
                      <span>
                        {report.totalCustomersCount} Total Registered Clients
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Analytics Wing Breakdown & Top Items */}
              <div className="reports-analytics-grid">
                {/* Revenue Share by Business Division */}
                <div className="exec-panel-card">
                  <div className="exec-panel-header">
                    <h3 className="exec-panel-title">
                      <TrendingUp size={16} style={{ color: '#6ee7b7' }} />
                      <span>Revenue Share by Business Division</span>
                    </h3>
                    <span className="exec-panel-badge">
                      <span>Live Department Audit</span>
                      <span className="exec-live-dot" />
                    </span>
                  </div>

                  <div className="exec-panel-body">
                    {/* Car Accessories */}
                    <div>
                      <div className="division-row-header">
                        <div className="division-name-group">
                          <div
                            className="division-icon-pill"
                            style={{ background: '#eff6ff', color: '#2563eb' }}
                          >
                            <Car size={15} />
                          </div>
                          <span>Car Accessories</span>
                        </div>
                        <span
                          style={{
                            fontFamily: 'JetBrains Mono, monospace',
                            fontSize: '0.84rem',
                            fontWeight: 700,
                            color: '#0f172a',
                          }}
                        >
                          ₹ {formatInr(report.accessoriesRevenue)}{' '}
                          <span style={{ color: '#2563eb', fontWeight: 800 }}>
                            ({accessoriesPct}%)
                          </span>
                        </span>
                      </div>
                      <div
                        className="division-track"
                        style={{ background: '#eff6ff' }}
                      >
                        <div
                          className="division-fill"
                          style={{
                            width: `${accessoriesPct}%`,
                            background:
                              'linear-gradient(90deg, #2563eb 0%, #3b82f6 100%)',
                          }}
                        />
                      </div>
                    </div>

                    {/* Car Wash & Detailing Spa */}
                    <div>
                      <div className="division-row-header">
                        <div className="division-name-group">
                          <div
                            className="division-icon-pill"
                            style={{ background: '#ecfdf5', color: '#059669' }}
                          >
                            <Droplets size={15} />
                          </div>
                          <span>Car Wash &amp; Detailing Spa</span>
                        </div>
                        <span
                          style={{
                            fontFamily: 'JetBrains Mono, monospace',
                            fontSize: '0.84rem',
                            fontWeight: 700,
                            color: '#0f172a',
                          }}
                        >
                          ₹ {formatInr(report.carWashRevenue)}{' '}
                          <span style={{ color: '#059669', fontWeight: 800 }}>
                            ({washPct}%)
                          </span>
                        </span>
                      </div>
                      <div
                        className="division-track"
                        style={{ background: '#ecfdf5' }}
                      >
                        <div
                          className="division-fill"
                          style={{
                            width: `${washPct}%`,
                            background:
                              'linear-gradient(90deg, #10b981 0%, #059669 100%)',
                          }}
                        />
                      </div>
                    </div>

                    {/* Used Cars Sales */}
                    <div>
                      <div className="division-row-header">
                        <div className="division-name-group">
                          <div
                            className="division-icon-pill"
                            style={{ background: '#fffbeb', color: '#d97706' }}
                          >
                            <Car size={15} />
                          </div>
                          <span>Used Cars Sales</span>
                        </div>
                        <span
                          style={{
                            fontFamily: 'JetBrains Mono, monospace',
                            fontSize: '0.84rem',
                            fontWeight: 700,
                            color: '#0f172a',
                          }}
                        >
                          ₹ {formatInr(report.usedCarsRevenue)}{' '}
                          <span style={{ color: '#d97706', fontWeight: 800 }}>
                            ({usedCarsPct}%)
                          </span>
                        </span>
                      </div>
                      <div
                        className="division-track"
                        style={{ background: '#fff7ed' }}
                      >
                        <div
                          className="division-fill"
                          style={{
                            width: `${usedCarsPct}%`,
                            background:
                              'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Top Selling Products & Services */}
                <div className="exec-panel-card">
                  <div className="exec-panel-header">
                    <h3 className="exec-panel-title">
                      <Tag size={15} style={{ color: '#6ee7b7' }} />
                      <span>Top Selling Products &amp; Services</span>
                    </h3>
                    <button
                      type="button"
                      className="exec-panel-badge"
                      style={{ cursor: 'pointer' }}
                      onClick={() =>
                        setTopSortBy((prev) =>
                          prev === 'volume' ? 'revenue' : 'volume',
                        )
                      }
                      title="Click to toggle ranking criteria"
                    >
                      <span>
                        {topSortBy === 'volume'
                          ? 'Ranked by Volume'
                          : 'Ranked by Revenue'}
                      </span>
                      <ChevronDown size={13} />
                    </button>
                  </div>

                  <div className="exec-panel-body" style={{ gap: 10 }}>
                    {sortedTopItems.length === 0 ? (
                      <div style={{ color: '#94a3b8', fontSize: '0.82rem' }}>
                        No items billed for selected filters.
                      </div>
                    ) : (
                      sortedTopItems.map((item, idx) => (
                        <div key={idx} className="top-item-row">
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              minWidth: 0,
                            }}
                          >
                            <span className="top-rank-badge">{idx + 1}</span>
                            <span
                              style={{
                                fontSize: '0.84rem',
                                fontWeight: 700,
                                color: '#0f172a',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={item.itemName}
                            >
                              {item.itemName}
                            </span>
                          </div>
                          <div
                            style={{
                              textAlign: 'right',
                              whiteSpace: 'nowrap',
                              marginLeft: 8,
                            }}
                          >
                            <span
                              style={{
                                fontFamily: 'JetBrains Mono, monospace',
                                fontSize: '0.84rem',
                                fontWeight: 800,
                                color: '#0f172a',
                              }}
                            >
                              ₹ {formatInr(item.totalRevenue)}
                            </span>
                            <span
                              style={{
                                fontSize: '0.73rem',
                                color: '#64748b',
                                marginLeft: 6,
                                fontWeight: 500,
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

              {/* Staff Billing Performance & Revenue Leaderboard */}
              <div className="exec-staff-card">
                <div className="exec-staff-header">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      fontSize: '0.94rem',
                      fontWeight: 800,
                      color: '#0f172a',
                    }}
                  >
                    <Users size={16} style={{ color: '#2563eb' }} />
                    <span>
                      Staff Billing Performance &amp; Revenue Leaderboard
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '0.75rem',
                      color: '#475569',
                      fontWeight: 600,
                    }}
                  >
                    <span>Live Staff Contribution Audit</span>
                    <span className="exec-live-dot" />
                  </div>
                </div>

                {report.staffSales && report.staffSales.length > 0 ? (
                  <div className="exec-staff-grid">
                    {report.staffSales.map((staff, idx) => (
                      <div key={idx} className="exec-staff-tile">
                        <div>
                          <div
                            style={{
                              fontWeight: 800,
                              color: '#0f172a',
                              fontSize: '0.88rem',
                            }}
                          >
                            {staff.staffName || 'Counter Staff'}
                          </div>
                          <div
                            style={{
                              fontSize: '0.74rem',
                              color: '#64748b',
                              marginTop: 3,
                            }}
                          >
                            {staff.invoicesCount} Invoices &bull; Avg ₹{' '}
                            {formatInr(staff.avgInvoiceValue)}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div
                            style={{
                              fontWeight: 800,
                              color: '#065f46',
                              fontFamily: 'JetBrains Mono, monospace',
                              fontSize: '1rem',
                            }}
                          >
                            ₹ {formatInr(staff.totalBilled)}
                          </div>
                          <div
                            style={{ fontSize: '0.68rem', color: '#64748b' }}
                          >
                            Total Billed
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: '16px 20px',
                      color: '#94a3b8',
                      fontSize: '0.82rem',
                    }}
                  >
                    No staff billing records matching current filters.
                  </div>
                )}
              </div>

              {/* Quick Ledger Teaser Card */}
              <div className="exec-ledger-cta-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div className="exec-ledger-cta-icon">
                    <FileText size={18} />
                  </div>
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
                      Switch to the dedicated Invoices Ledger tab for
                      full-height table inspection, filtering, and printing.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="reports-emerald-btn"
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

          {/* TAB 2: DETAILED INVOICE LEDGER (FULL HEIGHT, NO ADDRESS, NO X SCROLLBAR) */}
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
                  border: '1px solid #d5e0db',
                  borderRadius: 14,
                  padding: '12px 18px',
                  alignItems: 'center',
                  boxShadow: '0 4px 12px rgba(6, 78, 59, 0.04)',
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
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 800,
                      color: '#064e3b',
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
                  <span style={{ fontWeight: 800, color: '#059669' }}>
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
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700,
                      color: '#d97706',
                    }}
                  >
                    ₹{' '}
                    {formatInr(
                      filteredBills.reduce((s, b) => s + b.gstAmount, 0),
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
                    Total Discounts:
                  </span>
                  <span
                    style={{
                      fontFamily: 'JetBrains Mono, monospace',
                      fontWeight: 700,
                      color: '#e11d48',
                    }}
                  >
                    ₹{' '}
                    {formatInr(
                      filteredBills.reduce((s, b) => s + b.discountAmount, 0),
                    )}
                  </span>
                </div>
              </div>

              {/* Detailed Invoice Ledger Table with NO Address & NO X-Scrollbar */}
              <div
                className="data-table-card"
                style={{
                  flex: 1,
                  minHeight: 460,
                  display: 'flex',
                  flexDirection: 'column',
                  borderColor: '#d5e0db',
                  boxShadow: '0 6px 24px -4px rgba(6, 78, 59, 0.06)',
                }}
              >
                <div
                  className="table-responsive ledger-table-no-x"
                  style={{
                    flex: 1,
                    maxHeight: 'calc(100vh - 300px)',
                    height: '100%',
                  }}
                >
                  <table className="custom-table">
                    <colgroup>
                      <col style={{ width: '12%' }} />
                      <col style={{ width: '9%' }} />
                      <col style={{ width: '15%' }} />
                      <col style={{ width: '10%' }} />
                      <col style={{ width: '9%' }} />
                      <col style={{ width: '7%' }} />
                      <col style={{ width: '8%' }} />
                      <col style={{ width: '7%' }} />
                      <col style={{ width: '7%' }} />
                      <col style={{ width: '8%' }} />
                      <col style={{ width: '6%' }} />
                      <col style={{ width: '8%' }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>Invoice #</th>
                        <th>Date &amp; Time</th>
                        <th>Customer &amp; Phone</th>
                        <th>Vehicle No</th>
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
                            colSpan={12}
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
                                color: '#064e3b',
                              }}
                              title={b.billNumber}
                            >
                              <span
                                style={
                                  b.status === 'Cancelled'
                                    ? { textDecoration: 'line-through', color: '#94a3b8' }
                                    : undefined
                                }
                              >
                                {b.billNumber}
                              </span>
                              {b.status === 'Cancelled' ? (
                                <div style={{ fontFamily: 'inherit', fontSize: '0.66rem', color: '#b91c1c', fontWeight: 800 }}>
                                  CANCELLED
                                </div>
                              ) : b.paymentStatus && b.paymentStatus !== 'Paid' ? (
                                <div style={{ fontFamily: 'inherit', fontSize: '0.66rem', color: '#b45309', fontWeight: 800 }}>
                                  {b.paymentStatus === 'Credit' ? 'TO BE PAID' : 'PART PAID'}
                                </div>
                              ) : (b.refundedAmount ?? 0) > 0 ? (
                                <div style={{ fontFamily: 'inherit', fontSize: '0.66rem', color: '#b45309', fontWeight: 800 }}>
                                  ITEMS RETURNED
                                </div>
                              ) : null}
                            </td>
                            <td
                              style={{ fontSize: '0.73rem', color: '#64748b' }}
                            >
                              {new Date(b.createdAt).toLocaleDateString(
                                'en-IN',
                                {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                },
                              )}
                            </td>
                            <td
                              title={`${b.customerName} (${b.customerPhone})`}
                            >
                              <div
                                style={{
                                  fontWeight: 700,
                                  color: '#0f172a',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {b.customerName}
                              </div>
                              <div
                                style={{
                                  fontFamily: 'monospace',
                                  fontSize: '0.7rem',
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
                              title={b.vehicleNumber || '-'}
                            >
                              {b.vehicleNumber || '-'}
                            </td>
                            <td>
                              <span
                                style={{
                                  fontWeight: 700,
                                  color: '#065f46',
                                  fontSize: '0.72rem',
                                  background: '#ecfdf5',
                                  padding: '3px 7px',
                                  borderRadius: 6,
                                  display: 'inline-block',
                                  maxWidth: '100%',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                                title={b.staffName || 'Admin'}
                              >
                                {b.staffName || 'Admin'}
                              </span>
                            </td>
                            <td>
                              <span
                                className="cat-pill"
                                style={{
                                  padding: '2px 7px',
                                  fontSize: '0.68rem',
                                }}
                              >
                                {b.itemsCount} items
                              </span>
                            </td>
                            <td
                              style={{
                                fontFamily: 'JetBrains Mono, monospace',
                                color: '#475569',
                                fontWeight: 600,
                              }}
                            >
                              ₹ {formatInr(b.subTotal)}
                            </td>
                            <td
                              style={{
                                fontFamily: 'JetBrains Mono, monospace',
                                fontWeight: 600,
                                color:
                                  b.discountAmount > 0 ? '#e11d48' : '#94a3b8',
                              }}
                            >
                              {b.discountAmount > 0
                                ? `-₹ ${formatInr(b.discountAmount)}`
                                : '₹ 0'}
                            </td>
                            <td
                              style={{
                                fontFamily: 'JetBrains Mono, monospace',
                                fontWeight: 600,
                                color: '#b45309',
                              }}
                            >
                              ₹ {formatInr(b.gstAmount)}
                            </td>
                            <td
                              style={{
                                fontFamily: 'JetBrains Mono, monospace',
                                fontWeight: 800,
                                fontSize: '0.82rem',
                                color: '#0f172a',
                              }}
                            >
                              ₹ {formatInr(b.totalAmount)}
                            </td>
                            <td>
                              <span
                                className="role-tag"
                                style={{
                                  fontSize: '0.68rem',
                                  padding: '2px 6px',
                                  background:
                                    b.paymentMode === 'Cash'
                                      ? 'rgba(16, 185, 129, 0.14)'
                                      : 'rgba(59, 130, 246, 0.12)',
                                  color:
                                    b.paymentMode === 'Cash'
                                      ? '#047857'
                                      : '#2563eb',
                                }}
                              >
                                {b.paymentMode}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: 4 }}>
                                <button
                                  type="button"
                                  className="secondary-btn"
                                  style={{
                                    padding: '4px 6px',
                                    fontSize: '0.72rem',
                                  }}
                                  title="Quick Breakdown"
                                  onClick={() => handleOpenInvoice(b.id)}
                                >
                                  <Eye size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="reports-emerald-btn"
                                  style={{
                                    padding: '4px 7px',
                                    fontSize: '0.72rem',
                                  }}
                                  title="Print Full GST Tax Invoice"
                                  onClick={async () => {
                                    const full = await billingApi.getBillById(
                                      b.id,
                                    );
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
        </>
      ) : null}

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
                    Vehicle:
                  </div>
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>
                    {selectedInvoice.vehicleNumber || 'Walk-in'}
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
                        {formatInr(item.unitPrice)}
                      </div>
                    </div>
                    <div
                      style={{
                        fontFamily: 'JetBrains Mono, monospace',
                        fontWeight: 700,
                        color: '#0f172a',
                      }}
                    >
                      ₹ {formatInr(item.totalPrice)}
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
                    ₹ {formatInr(selectedInvoice.subTotal)}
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
                      Discount ({Math.round(selectedInvoice.discountPercentage)}
                      %):
                    </span>
                    <span style={{ fontFamily: 'monospace' }}>
                      - ₹ {formatInr(selectedInvoice.discountAmount)}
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
                    ₹ {formatInr(selectedInvoice.gstAmount / 2)}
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
                    ₹ {formatInr(selectedInvoice.gstAmount / 2)}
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
                    ₹ {formatInr(selectedInvoice.totalAmount)}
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
                className="reports-emerald-btn"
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
