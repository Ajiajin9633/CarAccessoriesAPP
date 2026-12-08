import React from 'react';
import {
  Home,
  Tag,
  Droplet,
  Boxes,
  Truck,
  Users,
  BarChart3,
  Settings,
} from 'lucide-react';
import { Role } from '../types';
import { BlackSportsCarWidget } from '../assets/carGraphics';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  userRole: Role;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  userRole,
}) => {
  const isManagerOrAdmin = userRole === 'Admin' || userRole === 'Manager';
  const isAdmin = userRole === 'Admin';

  const navItems = [
    { id: 'sales', label: 'Sales', icon: Home, accessible: true },
    {
      id: 'products',
      label: 'Products',
      icon: Tag,
      accessible: isManagerOrAdmin,
    },
    {
      // Wash services and wash time slots are one screen with two tabs
      id: 'carwash',
      label: 'Car Wash & Slots',
      icon: Droplet,
      accessible: isManagerOrAdmin,
    },
    {
      id: 'inventory',
      label: 'Inventory',
      icon: Boxes,
      accessible: isManagerOrAdmin,
    },
    {
      id: 'purchases',
      label: 'Purchases',
      icon: Truck,
      accessible: isManagerOrAdmin,
    },
    { id: 'staff', label: 'Staff Roles', icon: Users, accessible: isAdmin },
    {
      id: 'reports',
      label: 'Reports',
      icon: BarChart3,
      accessible: isManagerOrAdmin,
    },
    { id: 'settings', label: 'Settings', icon: Settings, accessible: true },
  ];

  return (
    <aside className="sidebar">
      {/* Brand Header */}
      <div className="brand-section">
        <div className="brand-logo-svg">
          <svg width="34" height="28" viewBox="0 0 44 32" fill="none">
            <path
              d="M4 24 C8 24 12 18 18 14 L26 8 C30 5 36 6 40 10 L42 16"
              stroke="#ef4444"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M10 24 H38 C41 24 43 21 41 18 L38 12"
              stroke="#0f172a"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="14" cy="24" r="3.5" fill="#ef4444" />
            <circle cx="34" cy="24" r="3.5" fill="#0f172a" />
          </svg>
        </div>
        <div className="brand-name-group">
          <div className="brand-title">
            Auto<span>Gear</span>
          </div>
          <div className="brand-subtitle">Car Accessories</div>
        </div>
      </div>

      {/* Navigation Items */}
      <nav className="nav-menu">
        {navItems
          .filter((item) => item.accessible)
          .map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onTabChange(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
      </nav>

      {/* Bottom Black Sports Car Banner Card */}
      <div className="sidebar-car-widget">
        <BlackSportsCarWidget width={180} height={70} />
        <div className="sidebar-car-caption">
          Drive Better <br />
          <span>Live Better</span>
        </div>
      </div>

      {/* Sidebar Footer */}
      <div className="sidebar-footer">
        v1.0.0 &bull; Powered by Electron &#9889;
      </div>
    </aside>
  );
};
