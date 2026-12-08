import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { PosView } from './components/PosView';
import { ProductMasterView } from './components/ProductMasterView';
import { CarWashMasterView } from './components/CarWashMasterView';
import { StaffMasterView } from './components/StaffMasterView';
import { InventoryView } from './components/InventoryView';
import { PurchasesVendorsView } from './components/PurchasesVendorsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { LoginModal } from './components/LoginModal';
import { BillInvoiceModal } from './components/BillInvoiceModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { UserSession, Bill } from './types';
import { SESSION_EXPIRED_EVENT } from './services/api';
import { shopSettings } from './services/shopSettings';

export const App: React.FC = () => {
  const [session, setSession] = useState<UserSession | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('sales');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeInvoice, setActiveInvoice] = useState<{
    bill: Bill;
    justCreated: boolean;
  } | null>(null);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  const [showChangePassword, setShowChangePassword] = useState(false);
  // Bumped when a bill is cancelled/returned/paid so the Reports screen reloads
  const [reportsVersion, setReportsVersion] = useState(0);

  const saveSession = (s: UserSession) => {
    setSession(s);
    localStorage.setItem('autogear_session', JSON.stringify(s));
  };

  const handleLogout = useCallback(() => {
    localStorage.removeItem('autogear_session');
    localStorage.removeItem('autogear_token');
    setActiveInvoice(null);
    setShowChangePassword(false);
    setSession(null);
  }, []);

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
    }
  }, []);

  // Server rejected the login (expired or signed out elsewhere): back to the login screen
  useEffect(() => {
    const onExpired = () => {
      setLoginNotice('Your sign-in has expired. Please sign in again.');
      handleLogout();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [handleLogout]);

  // Shop details for the invoice and default GST
  useEffect(() => {
    if (session && !session.mustChangePassword) shopSettings.refresh();
  }, [session]);

  const applyRoleRedirection = (role: string) => {
    if (role === 'Manager') {
      setCurrentTab('products');
    } else {
      setCurrentTab('sales');
    }
  };

  const handleLoginSuccess = (newSession: UserSession) => {
    setLoginNotice(null);
    saveSession(newSession);
    applyRoleRedirection(newSession.role);
  };

  const handlePasswordChanged = () => {
    setShowChangePassword(false);
    if (session?.mustChangePassword) {
      saveSession({ ...session, mustChangePassword: false });
    }
  };

  // The old "Wash Slots" screen now lives inside Car Wash & Slots
  const tab = currentTab === 'slots' ? 'carwash' : currentTab;

  return (
    <div className="app-container">
      {/* Login Screen Modal if unauthenticated */}
      {!session && (
        <LoginModal onLoginSuccess={handleLoginSuccess} notice={loginNotice} />
      )}

      {/* Temporary / old password: must choose a new one before using the app */}
      {session?.mustChangePassword && (
        <ChangePasswordModal
          forced
          userName={session.fullName}
          onDone={handlePasswordChanged}
          onLogout={handleLogout}
        />
      )}

      {session && !session.mustChangePassword && (
        <>
          {/* Left Navigation Sidebar */}
          <Sidebar
            currentTab={tab}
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
              onChangePassword={() => setShowChangePassword(true)}
            />

            {/* Dynamic Content Area */}
            <main className="content-area">
              {tab === 'sales' && (
                <PosView
                  searchQuery={searchQuery}
                  onBillGenerated={(bill) =>
                    setActiveInvoice({ bill, justCreated: true })
                  }
                  currentUser={session}
                />
              )}

              {tab === 'products' && <ProductMasterView />}

              {tab === 'carwash' && <CarWashMasterView />}

              {tab === 'inventory' && <InventoryView />}

              {tab === 'purchases' && <PurchasesVendorsView />}

              {tab === 'staff' && <StaffMasterView />}

              {tab === 'reports' && (
                <ReportsView
                  key={reportsVersion}
                  onViewInvoice={(bill) =>
                    setActiveInvoice({ bill, justCreated: false })
                  }
                />
              )}

              {tab === 'settings' && (
                <SettingsView
                  userRole={session.role}
                  onChangePassword={() => setShowChangePassword(true)}
                />
              )}
            </main>
          </div>

          {/* Printable Invoice Modal */}
          {activeInvoice && (
            <BillInvoiceModal
              bill={activeInvoice.bill}
              justCreated={activeInvoice.justCreated}
              userRole={session.role}
              onBillUpdated={(bill) => {
                setActiveInvoice({ bill, justCreated: false });
                setReportsVersion((v) => v + 1);
              }}
              onClose={() => setActiveInvoice(null)}
            />
          )}

          {showChangePassword && (
            <ChangePasswordModal
              userName={session.fullName}
              onDone={handlePasswordChanged}
              onCancel={() => setShowChangePassword(false)}
            />
          )}
        </>
      )}
    </div>
  );
};
