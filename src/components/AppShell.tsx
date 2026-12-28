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
      <div className="mb-6">
        <div className="px-3 mb-2 text-[11px] font-medium text-[#6E7685]">{heading}</div>
        <div className="space-y-0.5">
          {groupItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#22E56B]/12 text-[#22E56B]'
                    : 'text-[#A1A9B7] hover:text-[#F5F7FA] hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.75} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-[#F5F7FA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-[#0E1014] border-r border-white/[0.07] z-30">
        <div className="h-16 px-5 flex items-center border-b border-white/[0.07]">
          <button onClick={() => navigate('dashboard')} className="cursor-pointer focus:outline-none">
            <BrandLogo />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {renderNavGroup('core', 'Workspace')}
          {renderNavGroup('tools', 'Resale Tools')}
          {renderNavGroup('account', 'Account')}
        </nav>

        <div className="p-3.5 border-t border-white/[0.07]">
          {user ? (
            <div className="flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl bg-[#14171D]">
              <div className="min-w-0 flex items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User avatar'}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#22E56B]/15 text-[#22E56B] flex items-center justify-center shrink-0">
                    <UserIcon className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#F5F7FA] truncate">
                    {user.displayName || profile.displayName}
                  </div>
                  <div className="text-[11px] text-[#6E7685] truncate capitalize">
                    {profile.plan} plan
                  </div>
                </div>
              </div>
              <button
                onClick={signOut}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg text-[#8F98A8] hover:text-[#F5F7FA] hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[#14171D] border border-white/[0.06]">
              <div className="text-[12px] font-medium text-[#F5F7FA] mb-1">Demo Workspace</div>
              <div className="text-[11px] text-[#8F98A8] mb-3 leading-relaxed">
                Sign in with Google to save inventory privately in the cloud.
              </div>
              <button
                onClick={signInWithGoogle}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#22E56B] text-[#06150B] text-[12.5px] font-semibold hover:bg-[#1AD15F] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in with Google
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[252px]">
        {/* Top Bar (compact on mobile, clean 3-zone on desktop) */}
        <header className="sticky top-0 z-20 h-[54px] lg:h-16 bg-[#0A0B0D]/90 backdrop-blur-md border-b border-white/[0.07] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <button onClick={() => navigate('dashboard')} className="cursor-pointer">
                <BrandLogo compact />
              </button>
            </div>
            <div className="min-w-0">
              <span className="font-display text-[15px] lg:text-[16px] font-semibold text-[#F5F7FA] truncate block">
                {ROUTE_TITLES[route]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isDemoMode && (
              <span className="hidden sm:inline text-[12px] text-[#A1A9B7] whitespace-nowrap">
                Demo workspace
              </span>
            )}
            <button
              onClick={() => navigate('scanner')}
              className="inline-flex items-center gap-2 px-3.5 lg:px-4 py-2 rounded-xl bg-[#22E56B] text-[#06150B] text-[13px] font-semibold hover:bg-[#1AD15F] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>Scan Item</span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7 pb-24 lg:pb-12">
          <div className="animate-panel-in">{children}</div>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation: HOME | SCAN | INVENTORY | MARKET | PROFILE */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0E1014]/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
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
                  <div
                    className={`w-10 h-10 -mt-3 rounded-2xl flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
                      active ? 'bg-[#22E56B] text-[#06150B]' : 'bg-[#22E56B] text-[#06150B]'
                    }`}
                  >
                    <Icon className="w-5 h-5" strokeWidth={2.2} />
                  </div>
                ) : (
                  <Icon
                    className={`w-5 h-5 ${active ? 'text-[#22E56B]' : 'text-[#8F98A8]'}`}
                    strokeWidth={active ? 2.2 : 1.75}
                  />
                )}
                <span
                  className={`text-[10.5px] font-medium leading-none ${
                    active || isScan ? 'text-[#22E56B]' : 'text-[#8F98A8]'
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
                  ? 'text-[#22E56B]'
                  : 'text-[#8F98A8]'
              }`}
              strokeWidth={1.85}
            />
            <span
              className={`text-[10.5px] font-medium leading-none ${
                mobileMoreOpen ? 'text-[#22E56B]' : 'text-[#8F98A8]'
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
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMoreOpen(false)}
          />
          <div className="relative bg-[#111317] border-t border-white/10 rounded-t-3xl max-h-[82vh] overflow-y-auto px-5 pt-3 pb-8 pb-safe">
            <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F5F7FA]">
                  {user ? user.displayName || profile.displayName : 'Profile & Tools'}
                </h2>
                <p className="text-xs text-[#8F98A8]">
                  {user ? `${user.email} · ${profile.plan} plan` : 'Demo workspace · local storage'}
                </p>
              </div>
              <button
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
                className="w-10 h-10 rounded-xl bg-white/[0.05] flex items-center justify-center text-[#A1A9B7] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!user ? (
              <button
                onClick={async () => {
                  setMobileMoreOpen(false);
                  await signInWithGoogle();
                }}
                className="w-full mb-5 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#22E56B] text-[#06150B] font-semibold text-sm cursor-pointer"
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
                className="w-full mb-5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/[0.06] text-[#F5F7FA] font-medium text-sm cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.filter((n) => !['dashboard', 'scanner', 'inventory', 'market'].includes(n.id)).map(
                (item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navigate(item.id)}
                      className={`flex items-center gap-2.5 p-3.5 rounded-xl border text-left text-[13px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#22E56B]/12 border-[#22E56B]/40 text-[#22E56B]'
                          : 'bg-[#161920] border-white/[0.07] text-[#E5E9F0]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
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
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#181C22] border border-white/12 shadow-2xl text-[13px] text-[#F5F7FA]"
          >
            {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-[#22E56B] shrink-0" />}
            {t.tone === 'error' && <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />}
            {t.tone === 'info' && <Info className="w-4 h-4 text-[#A1A9B7] shrink-0" />}
            <span className="flex-1">{t.text}</span>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss message"
              className="text-[#6E7685] hover:text-[#F5F7FA] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
