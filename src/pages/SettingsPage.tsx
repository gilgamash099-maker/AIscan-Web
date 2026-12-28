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
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
          Settings & Account
        </h1>
        <p className="text-[14px] text-[#A1A9B7] mt-1">
          Manage your private account, default resale fee settings, integration connections, and data exports.
        </p>
      </div>

      {/* Account Card */}
      <section className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA]">Account & Cloud Sync</h2>
        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {user.photoURL && (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Account avatar'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full border border-white/10"
                />
              )}
              <div>
                <div className="font-medium text-[#F5F7FA]">{user.displayName || 'Signed-in Reseller'}</div>
                <div className="text-[13px] text-[#8F98A8]">{user.email} · Private Firestore sync active</div>
              </div>
            </div>
            <button
              onClick={signOut}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-[13px] font-medium text-[#F5F7FA] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[13.5px] text-[#A1A9B7]">
              You are currently exploring the local Demo Workspace. Sign in with Google to isolate your inventory, collections, listings, and sales in your own private cloud account.
            </p>
            <button
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] font-semibold text-[13.5px] cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </button>
          </div>
        )}
        <div className="pt-3 border-t border-white/[0.06] text-[12px] text-[#8F98A8]">
          Note on Email/Password & Password Reset: Google Sign-In is pre-configured. To also enable Email/Password registration and reset links, turn on the Email/Password provider inside Firebase Console &gt; Authentication &gt; Sign-in method.
        </div>
      </section>

      {/* Default Preferences */}
      <form
        onSubmit={handleSavePrefs}
        className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA]">Resale Defaults</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] text-[#8F98A8] mb-1">Display Name</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#8F98A8] mb-1">Default Marketplace</label>
            <select
              value={defaultMarketplace}
              onChange={(e) => setDefaultMarketplace(e.target.value as MarketplaceName)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
            >
              {MARKETPLACE_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] text-[#8F98A8] mb-1">Default Shipping ($)</label>
            <input
              type="number"
              min="0"
              step="0.25"
              value={defaultShippingCost}
              onChange={(e) => setDefaultShippingCost(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#8F98A8] mb-1">Default Packaging ($)</label>
            <input
              type="number"
              min="0"
              step="0.25"
              value={defaultPackagingCost}
              onChange={(e) => setDefaultPackagingCost(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
            />
          </div>
          <div>
            <label className="block text-[12px] text-[#8F98A8] mb-1">Target Margin (%)</label>
            <input
              type="number"
              min="5"
              max="85"
              value={targetMarginPct}
              onChange={(e) => setTargetMarginPct(Math.min(85, Math.max(5, Number(e.target.value) || 30)))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
            />
          </div>
          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2.5 text-[13.5px] text-[#C8CED8] cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="accent-[#22E56B] w-4 h-4"
              />
              Enable in-app action notifications
            </label>
          </div>
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] font-semibold text-sm cursor-pointer"
        >
          Save Preferences
        </button>
      </form>

      {/* Integration Status */}
      <section className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA]">Integrations & APIs</h2>
          <button onClick={() => setRoute('pricing')} className="text-[12.5px] text-[#22E56B] cursor-pointer">
            Manage plan
          </button>
        </div>
        <div className="divide-y divide-white/[0.07] text-[13.5px]">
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
                <div className="font-medium text-[#F5F7FA]">{row.name}</div>
                {row.note && <div className="text-[12px] text-[#8F98A8] mt-0.5 max-w-xl">{row.note}</div>}
              </div>
              <span className={`text-[12.5px] font-medium whitespace-nowrap ${row.ok ? 'text-[#22E56B]' : 'text-amber-300'}`}>
                {row.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Data Export & Demo Controls */}
      <section className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA]">Data Export & Privacy</h2>
        <div className="flex flex-wrap gap-3">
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
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-[13px] font-medium text-[#F5F7FA] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Full JSON Backup
          </button>

          {isDemoMode && (
            <>
              <button
                onClick={resetDemoData}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-[13px] text-[#C8CED8] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Restore Demo Samples
              </button>
              <button
                onClick={clearDemoItems}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-[13px] text-red-300 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Clear Demo Workspace
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
