import React, { useState } from 'react';
import { Download, LogIn, LogOut, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MARKETPLACE_LIST } from '../lib/finance';
import { exportToJson } from '../lib/imageUtils';
import type { MarketplaceName } from '../types';

export const SettingsPage: React.FC = () => {
  const {
    user,
    isDemoMode,
    profile,
    updateProfile,
    signInWithGoogle,
    signOut,
    integrations,
    items,
    collections,
    listings,
    sales,
    resetDemoData,
    clearDemoItems,
    setRoute,
  } = useApp();

  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [defaultMarketplace, setDefaultMarketplace] = useState<MarketplaceName>(profile.defaultMarketplace);
  const [defaultShippingCost, setDefaultShippingCost] = useState(profile.defaultShippingCost);
  const [defaultPackagingCost, setDefaultPackagingCost] = useState(profile.defaultPackagingCost);
  const [targetMarginPct, setTargetMarginPct] = useState(profile.targetMarginPct);
  const [notificationsEnabled, setNotificationsEnabled] = useState(profile.notificationsEnabled);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      displayName,
      defaultMarketplace,
      defaultShippingCost,
      defaultPackagingCost,
      targetMarginPct,
      notificationsEnabled,
    });
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
          Settings & Account
        </h1>
        <p className="text-[13.5px] text-[#6B7280] mt-1">
          Manage your private account, default resale fee settings, integration connections, and data exports.
        </p>
      </div>

      <section className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
        <h2 className="font-display text-[15px] font-semibold text-[#111827]">Account & Cloud Sync</h2>
        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {user.photoURL && (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account avatar'}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full border border-[#E5E7EB]"
                />
              )}
              <div>
                <div className="font-medium text-[#111827]">{user.displayName || 'Signed-in Reseller'}</div>
                <div className="text-[12.5px] text-[#6B7280]">{user.email} · Private Firestore sync active</div>
              </div>
            </div>
            <button
              onClick={signOut}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[13px] text-[#6B7280]">
              You are currently exploring the local Demo Workspace. Sign in with Google to isolate your inventory, collections, listings, and sales in your own private cloud account.
            </p>
            <button
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] bg-[#111827] text-white font-medium text-[13px] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </button>
          </div>
        )}
        <div className="pt-3 border-t border-[#F0F2F5] text-[12px] text-[#6B7280]">
          Note on Email/Password & Password Reset: Google Sign-In is pre-configured. To also enable Email/Password registration and reset links, turn on the Email/Password provider inside Firebase Console &gt; Authentication &gt; Sign-in method.
        </div>
      </section>

      <form
        onSubmit={handleSavePrefs}
        className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4"
      >
        <h2 className="font-display text-[15px] font-semibold text-[#111827]">Resale Defaults</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Display Name</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Default Marketplace</label>
            <select
              value={defaultMarketplace}
              onChange={(e) => setDefaultMarketplace(e.target.value as MarketplaceName)}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
            >
              {MARKETPLACE_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Default Shipping ($)</label>
            <input
              type="number"
              min="0"
              step="0.25"
              value={defaultShippingCost}
              onChange={(e) => setDefaultShippingCost(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Default Packaging ($)</label>
            <input
              type="number"
              min="0"
              step="0.25"
              value={defaultPackagingCost}
              onChange={(e) => setDefaultPackagingCost(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Target Margin (%)</label>
            <input
              type="number"
              min="5"
              max="85"
              value={targetMarginPct}
              onChange={(e) => setTargetMarginPct(Math.min(85, Math.max(5, Number(e.target.value) || 30)))}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
            />
          </div>
          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2.5 text-[13px] text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="accent-[#16A34A] w-4 h-4"
              />
              Enable in-app action notifications
            </label>
          </div>
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-[6px] bg-[#111827] text-white font-medium text-[13px] cursor-pointer"
        >
          Save Preferences
        </button>
      </form>

      <section className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-semibold text-[#111827]">Integrations & APIs</h2>
          <button onClick={() => setRoute('pricing')} className="text-[12px] font-medium text-[#16A34A] cursor-pointer">
            Manage plan
          </button>
        </div>
        <div className="divide-y divide-[#F0F2F5] text-[13px]">
          {[
            {
              name: 'Google Gemini AI (Server-Side)',
              status: integrations?.gemini.label || 'Checking...',
              ok: integrations?.gemini.configured,
              note: integrations?.gemini.note,
            },
            {
              name: 'Firebase Auth & Cloud Firestore',
              status: integrations?.firebase.configured ? 'Connected' : 'Pending',
              ok: integrations?.firebase.configured,
              note: integrations?.firebase.projectId ? `Project: ${integrations.firebase.projectId}` : '',
            },
            {
              name: 'eBay Marketplace API',
              status: integrations?.ebay.label || 'Not configured',
              ok: integrations?.ebay.configured,
              note: integrations?.ebay.note,
            },
            {
              name: 'Stripe Subscription Billing',
              status: integrations?.stripe.label || 'Not configured',
              ok: integrations?.stripe.configured,
              note: integrations?.stripe.note,
            },
          ].map((row) => (
            <div key={row.name} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <div className="font-medium text-[#111827]">{row.name}</div>
                {row.note && <div className="text-[12px] text-[#6B7280] mt-0.5 max-w-xl">{row.note}</div>}
              </div>
              <span className={`text-[12px] font-mono font-medium whitespace-nowrap ${row.ok ? 'text-[#16A34A]' : 'text-amber-700'}`}>
                {row.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
        <h2 className="font-display text-[15px] font-semibold text-[#111827]">Data Export & Privacy</h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() =>
              exportToJson('scan2sell-backup.json', {
                exportedAt: new Date().toISOString(),
                profile,
                items,
                collections,
                listings,
                sales,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Full JSON Backup
          </button>

          {isDemoMode && (
            <>
              <button
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] text-[#374151] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore Demo Samples
              </button>
              <button
                onClick={clearDemoItems}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-red-50 hover:bg-red-100 border border-red-200 text-[12.5px] text-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Demo Workspace
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
