import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const PricingPage: React.FC = () => {
  const { profile, integrations, scanCountThisMonth, toast } = useApp();
  const [annual, setAnnual] = useState(false);

  const plans = [
    {
      id: 'free',
      name: 'Free',
      audience: 'For casual thrift shoppers',
      monthly: 0,
      annual: 0,
      limits: '15 scans / month · 50 saved items',
      features: [
        'Basic universal item identification',
        'Estimated low / avg / high valuation range',
        'Buy or Pass decision engine',
        'Basic inventory list & CSV export',
      ],
    },
    {
      id: 'pro',
      name: 'Pro',
      audience: 'For active resellers & flippers',
      monthly: 19,
      annual: 15,
      highlighted: true,
      limits: '250 scans / month · 1,000 saved items',
      features: [
        'Specialized sports card & TCG scanner',
        'AI condition breakdown & grade estimate',
        'Multi-marketplace AI listing generator',
        'Collection tracker & profit calculator',
        'AI Research Assistant access',
      ],
    },
    {
      id: 'premium',
      name: 'Premium',
      audience: 'For high-volume shops & dealers',
      monthly: 49,
      annual: 39,
      limits: '1,200 scans / month · Expanded inventory',
      features: [
        'Highest scan & listing generation limits',
        'Priority Gemini processing queue',
        'Expanded collection analytics & exports',
        'Multi-marketplace roadmap access',
        'Dedicated eBay API sync when configured',
      ],
    },
  ];

  const handlePlanClick = (planName: string) => {
    toast(
      `Stripe billing is not yet connected (${planName}). Configure STRIPE_SECRET_KEY on the server to enable live checkout.`,
      'info'
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
            Subscription Plans
          </h1>
          <p className="text-[13.5px] text-[#6B7280] mt-1">
            Current tier: <span className="capitalize text-[#111827] font-medium">{profile.plan}</span> ·{' '}
            <span className="font-mono tabular-nums">{scanCountThisMonth}</span> local scan(s) run this session.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-white border border-[#E5E7EB] rounded-lg self-start">
          <button
            onClick={() => setAnnual(false)}
            className={`px-3.5 py-1.5 rounded-[5px] text-[12px] font-medium cursor-pointer ${
              !annual ? 'bg-[#111827] text-white' : 'text-[#6B7280]'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setAnnual(true)}
            className={`px-3.5 py-1.5 rounded-[5px] text-[12px] font-medium cursor-pointer ${
              annual ? 'bg-[#111827] text-white' : 'text-[#6B7280]'
            }`}
          >
            Annual (Save ~20%)
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex items-start gap-3 text-[13px]">
        <Info className="w-4.5 h-4.5 text-[#16A34A] shrink-0 mt-0.5" />
        <div className="text-[#6B7280]">
          <span className="text-[#111827] font-semibold">Stripe Status: {integrations?.stripe.label || 'Not configured'}.</span>{' '}
          Plan architecture is ready for Stripe Checkout & webhooks. No payments are charged or simulated until Stripe server credentials are added.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {plans.map((p) => {
          const price = annual ? p.annual : p.monthly;
          const isCurrent = profile.plan === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-lg p-6 flex flex-col justify-between border bg-white ${
                p.highlighted ? 'border-[#16A34A] ring-1 ring-[#16A34A]/20' : 'border-[#E5E7EB]'
              }`}
            >
              <div>
                <div className="text-[12px] text-[#6B7280] mb-1">{p.audience}</div>
                <h2 className="font-display text-xl font-semibold text-[#111827]">{p.name}</h2>
                <div className="mt-4 flex items-baseline gap-1 font-mono tabular-nums">
                  <span className="text-4xl font-semibold text-[#111827]">${price}</span>
                  <span className="text-sm text-[#6B7280]">/ month</span>
                </div>
                <div className="text-[12px] text-[#16A34A] mt-2 font-mono font-medium">{p.limits}</div>

                <ul className="mt-6 space-y-2.5 text-[13px] text-[#374151]">
                  {p.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => (isCurrent ? undefined : handlePlanClick(p.name))}
                disabled={isCurrent}
                className={`mt-7 w-full py-2.5 rounded-[6px] text-[13px] font-medium transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#F3F4F6] text-[#9CA3AF] border border-[#E5E7EB] cursor-default'
                    : p.highlighted
                    ? 'bg-[#111827] text-white hover:bg-[#1F2937]'
                    : 'bg-white text-[#111827] border border-[#E5E7EB] hover:bg-[#F3F4F6]'
                }`}
              >
                {isCurrent ? 'Current Plan' : `Prepare ${p.name} Checkout`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
