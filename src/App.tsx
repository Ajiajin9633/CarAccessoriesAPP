import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { PosView } from './components/PosView';
import { ProductMasterView } from './components/ProductMasterView';
import { CarWashMasterView } from './components/CarWashMasterView';
import { StaffMasterView } from './components/StaffMasterView';
import { InventoryView } from './components/InventoryView';
import { ReportsView } from './components/ReportsView';
import { LoginModal } from './components/LoginModal';
import { BillInvoiceModal } from './components/BillInvoiceModal';
import { UserSession, Bill } from './types';

export const App: React.FC = () => {
  const [session, setSession] = useState<UserSession | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('sales');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeInvoice, setActiveInvoice] = useState<Bill | null>(null);

  // Check saved session
  useEffect(() => {
    const saved = localStorage.getItem('autogear_session');
    if (saved) {
      try {
        const parsed: UserSession = JSON.parse(saved);
        setSession(parsed);
        applyRoleRedirection(parsed.role);
      } catch {
        localStorage.removeItem('autogear_session');
      }
    } else {
      // Default initial session for quick demo if desired or prompt login
      // We will default to showing the login modal or auto-login with default admin if token exists
    }
  }, []);

  const applyRoleRedirection = (role: string) => {
    if (role === 'Staff') {
      setCurrentTab('sales');
    } else if (role === 'Manager') {
      setCurrentTab('products');
    } else {
      setCurrentTab('sales');
    }
  };

  const handleLoginSuccess = (newSession: UserSession) => {
    setSession(newSession);
    localStorage.setItem('autogear_session', JSON.stringify(newSession));
    applyRoleRedirection(newSession.role);
  };

  const handleLogout = () => {
    localStorage.removeItem('autogear_session');
    localStorage.removeItem('autogear_token');
    setSession(null);
  };

  return (
    <div className="app-container">
      {/* Login Screen Modal if unauthenticated */}
      {!session && <LoginModal onLoginSuccess={handleLoginSuccess} />}

      {session && (
        <>
          {/* Left Navigation Sidebar */}
          <Sidebar
            currentTab={currentTab}
            onTabChange={setCurrentTab}
            userRole={session.role}
          />

          {/* Right Main Application Area */}
          <div className="main-wrapper">
            {/* Top Bar Header */}
            <TopBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              user={session}
              onLogout={handleLogout}
            />

            {/* Dynamic Content Area */}
            <main className="content-area">
              {currentTab === 'sales' && (
                <PosView
                  searchQuery={searchQuery}
                  onBillGenerated={(bill) => setActiveInvoice(bill)}
                  currentUser={session}
                />
              )}

              {currentTab === 'products' && <ProductMasterView />}

              {currentTab === 'carwash' && <CarWashMasterView />}

              {currentTab === 'inventory' && <InventoryView />}

              {currentTab === 'staff' && <StaffMasterView />}

              {currentTab === 'reports' && (
                <ReportsView onViewInvoice={(bill) => setActiveInvoice(bill)} />
              )}
            </main>
          </div>

          {/* Printable Invoice Modal */}
          {activeInvoice && (
            <BillInvoiceModal
              bill={activeInvoice}
              onClose={() => setActiveInvoice(null)}
            />
          )}
        </>
      )}
    </div>
  );
};
