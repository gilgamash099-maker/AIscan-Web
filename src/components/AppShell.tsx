import React from 'react';
import {
  Bot,
  Calculator,
  Camera,
  CheckCircle2,
  CreditCard,
  FileText,
  Home,
  Info,
  Layers,
  LineChart,
  LogIn,
  LogOut,
  Package,
  Scale,
  Settings,
  User as UserIcon,
  X,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import type { AppRoute } from '../types';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  group: 'core' | 'tools' | 'account';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home, group: 'core' },
  { id: 'scanner', label: 'AI Scanner', icon: Camera, group: 'core' },
  { id: 'inventory', label: 'My Inventory', icon: Package, group: 'core' },
  { id: 'market', label: 'Market Valuations', icon: LineChart, group: 'core' },
  { id: 'collections', label: 'Collection Tracker', icon: Layers, group: 'core' },
  { id: 'buy-or-pass', label: 'Buy or Pass', icon: Scale, group: 'tools' },
  { id: 'listings', label: 'Listing Generator', icon: FileText, group: 'tools' },
  { id: 'calculator', label: 'Profit Calculator', icon: Calculator, group: 'tools' },
  { id: 'assistant', label: 'AI Research Assistant', icon: Bot, group: 'tools' },
  { id: 'pricing', label: 'Subscription Plans', icon: CreditCard, group: 'account' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'account' },
];

const ROUTE_TITLES: Record<AppRoute, string> = {
  dashboard: 'Dashboard',
  scanner: 'Universal AI Scanner',
  'buy-or-pass': 'Buy or Pass',
  inventory: 'My Inventory',
  market: 'Market Valuations',
  collections: 'Collection Tracker',
  listings: 'Listing Generator & Manager',
  calculator: 'Profit Calculator',
  assistant: 'AI Research Assistant',
  pricing: 'Subscription Plans',
  settings: 'Settings',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    setRoute,
    user,
    profile,
    isDemoMode,
    signInWithGoogle,
    signOut,
    toasts,
    dismissToast,
    mobileMoreOpen,
    setMobileMoreOpen,
  } = useApp();

  const navigate = (target: AppRoute) => {
    setRoute(target);
    setMobileMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderNavGroup = (group: NavItem['group'], heading: string) => {
    const groupItems = NAV_ITEMS.filter((i) => i.group === group);
    return (
      <div className="mb-5">
        <div className="px-2 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#9CA3AF]">
          {heading}
        </div>
        <div className="space-y-0.5">
          {groupItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-[6px] text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#F3F4F6] text-[#111827] font-medium border-[#E5E7EB]'
                    : 'text-[#6B7280] font-normal border-transparent hover:text-[#111827] hover:bg-[#F8F9FA]'
                }`}
              >
                <Icon className="w-[15px] h-[15px] shrink-0" strokeWidth={active ? 2 : 1.75} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827] flex">
      {/* Desktop Fixed Technical Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[240px] lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E5E7EB] z-30">
        <div className="h-[60px] px-5 flex items-center border-b border-[#E5E7EB]">
          <button onClick={() => navigate('dashboard')} className="cursor-pointer focus:outline-none">
            <BrandLogo />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {renderNavGroup('core', 'Workspace')}
          {renderNavGroup('tools', 'Resale Tools')}
          {renderNavGroup('account', 'Account')}
        </nav>

        <div className="p-3.5 border-t border-[#E5E7EB] bg-white">
          {user ? (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
              <div className="min-w-0 flex items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User avatar'}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-[#E5E7EB]"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium text-[#111827] truncate">
                    {user.displayName || profile.displayName}
                  </div>
                  <div className="text-[11px] font-mono text-[#6B7280] truncate capitalize">
                    {profile.plan} plan
                  </div>
                </div>
              </div>
              <button
                onClick={signOut}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#E5E7EB]/60 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
              <div className="text-[12px] font-semibold text-[#111827] mb-0.5">Demo Workspace</div>
              <div className="text-[11px] text-[#6B7280] mb-2.5 leading-[1.4]">
                Sign in with Google to save inventory privately in the cloud.
              </div>
              <button
                onClick={signInWithGoogle}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-[6px] bg-[#111827] text-white text-[11.5px] font-medium hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in with Google
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[240px]">
        {/* Clean Light Top Header */}
        <header className="sticky top-0 z-20 h-[56px] lg:h-[60px] bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <button onClick={() => navigate('dashboard')} className="cursor-pointer">
                <BrandLogo compact />
              </button>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-[14px] font-medium text-[#111827] truncate">
                {ROUTE_TITLES[route]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isDemoMode && (
              <span className="hidden sm:inline font-mono text-[11px] text-[#6B7280] whitespace-nowrap">
                Demo workspace
              </span>
            )}
            <button
              onClick={() => navigate('scanner')}
              className="inline-flex items-center gap-1.5 px-3.5 py-[7px] rounded-[6px] bg-[#111827] text-white text-[12.5px] font-medium hover:bg-[#1F2937] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px]"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
              <span>Scan Item</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-6 pb-24 lg:pb-10">
          <div className="animate-panel-in">{children}</div>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation: HOME | SCAN | INVENTORY | MARKET | PROFILE */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {(
            [
              { id: 'dashboard', label: 'Home', icon: Home },
              { id: 'scanner', label: 'Scan', icon: Camera },
              { id: 'inventory', label: 'Inventory', icon: Package },
              { id: 'market', label: 'Market', icon: LineChart },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = route === tab.id && !mobileMoreOpen;
            const isScan = tab.id === 'scanner';
            return (
              <button
                key={tab.id}
                onClick={() => navigate(tab.id)}
                className="flex flex-col items-center justify-center min-h-[48px] gap-1 cursor-pointer"
              >
                {isScan ? (
                  <div className="w-10 h-10 -mt-3 rounded-xl bg-[#111827] text-white flex items-center justify-center shadow-md active:scale-95 transition-transform">
                    <Icon className="w-4.5 h-4.5" strokeWidth={2.2} />
                  </div>
                ) : (
                  <Icon
                    className={`w-5 h-5 ${active ? 'text-[#16A34A]' : 'text-[#6B7280]'}`}
                    strokeWidth={active ? 2.2 : 1.75}
                  />
                )}
                <span
                  className={`text-[10.5px] font-medium leading-none ${
                    active || isScan ? (isScan ? 'text-[#111827]' : 'text-[#16A34A]') : 'text-[#6B7280]'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}

          <button
            onClick={() => setMobileMoreOpen(true)}
            className="flex flex-col items-center justify-center min-h-[48px] gap-1 cursor-pointer"
          >
            <UserIcon
              className={`w-5 h-5 ${
                mobileMoreOpen ||
                ['buy-or-pass', 'collections', 'listings', 'calculator', 'assistant', 'pricing', 'settings'].includes(
                  route
                )
                  ? 'text-[#16A34A]'
                  : 'text-[#6B7280]'
              }`}
              strokeWidth={1.85}
            />
            <span
              className={`text-[10.5px] font-medium leading-none ${
                mobileMoreOpen ? 'text-[#16A34A]' : 'text-[#6B7280]'
              }`}
            >
              Profile
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile Profile & All Tools Sheet */}
      {mobileMoreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="absolute inset-0 bg-[#111827]/40 backdrop-blur-xs"
            onClick={() => setMobileMoreOpen(false)}
          />
          <div className="relative bg-white border-t border-[#E5E7EB] rounded-t-2xl max-h-[82vh] overflow-y-auto px-5 pt-3 pb-8 pb-safe shadow-2xl">
            <div className="w-10 h-1 bg-[#D1D5DB] rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#111827]">
                  {user ? user.displayName || profile.displayName : 'Profile & Tools'}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {user ? `${user.email} · ${profile.plan} plan` : 'Demo workspace · local storage'}
                </p>
              </div>
              <button
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-lg bg-[#F3F4F6] flex items-center justify-center text-[#6B7280] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!user ? (
              <button
                onClick={async () => {
                  setMobileMoreOpen(false);
                  await signInWithGoogle();
                }}
                className="w-full mb-5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#111827] text-white font-medium text-sm cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Sign in with Google
              </button>
            ) : (
              <button
                onClick={async () => {
                  setMobileMoreOpen(false);
                  await signOut();
                }}
                className="w-full mb-5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#F3F4F6] text-[#111827] font-medium text-sm border border-[#E5E7EB] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.filter((n) => !['dashboard', 'scanner', 'inventory', 'market'].includes(n.id)).map(
                (item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigate(item.id)}
                      className={`flex items-center gap-2 p-3 rounded-lg border text-left text-[12.5px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#F3F4F6] border-[#111827]/20 text-[#111827]'
                          : 'bg-white border-[#E5E7EB] text-[#374151] hover:bg-[#F8F9FA]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#16A34A]' : 'text-[#6B7280]'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-lg bg-white border border-[#E5E7EB] shadow-lg text-[13px] text-[#111827]"
          >
            {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />}
            {t.tone === 'error' && <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />}
            {t.tone === 'info' && <Info className="w-4 h-4 text-[#6B7280] shrink-0" />}
            <span className="flex-1">{t.text}</span>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss message"
              className="text-[#9CA3AF] hover:text-[#111827] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
