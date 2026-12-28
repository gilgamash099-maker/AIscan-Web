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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Subscription Plans
          </h1>
          <p className="text-[14px] text-[#A1A9B7] mt-1">
            Current tier: <span className="capitalize text-[#F5F7FA] font-medium">{profile.plan}</span> ·{' '}
            <span className="font-mono tabular-nums">{scanCountThisMonth}</span> local scan(s) run this session.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#111317] border border-white/[0.08] rounded-xl self-start">
          <button
            onClick={() => setAnnual(false)}
            className={`px-4 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
              !annual ? 'bg-[#22E56B] text-[#06150B] font-semibold' : 'text-[#A1A9B7]'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setAnnual(true)}
            className={`px-4 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
              annual ? 'bg-[#22E56B] text-[#06150B] font-semibold' : 'text-[#A1A9B7]'
            }`}
          >
            Annual (Save ~20%)
          </button>
        </div>
      </div>

      {/* Honest Stripe Readiness Banner */}
      <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-[13.5px]">
        <Info className="w-5 h-5 text-[#22E56B] shrink-0 mt-0.5" />
        <div className="text-[#A1A9B7]">
          <span className="text-[#F5F7FA] font-semibold">Stripe Status: {integrations?.stripe.label || 'Not configured'}.</span>{' '}
          Plan architecture is ready for Stripe Checkout & webhooks. No payments are charged or simulated until Stripe server credentials are added.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {plans.map((p) => {
          const price = annual ? p.annual : p.monthly;
          const isCurrent = profile.plan === p.id;
          return (
            <div
              key={p.id}
              className={`rounded-2xl p-6 flex flex-col justify-between border ${
                p.highlighted
                  ? 'bg-[#141916] border-[#22E56B]/45'
                  : 'bg-[#111317] border-white/[0.08]'
              }`}
            >
              <div>
                <div className="text-[12px] text-[#8F98A8] mb-1">{p.audience}</div>
                <h2 className="font-display text-2xl font-bold text-[#F5F7FA]">{p.name}</h2>
                <div className="mt-4 flex items-baseline gap-1 font-mono tabular-nums">
                  <span className="text-4xl font-bold text-[#F5F7FA]">${price}</span>
                  <span className="text-sm text-[#8F98A8]">/ month</span>
                </div>
                <div className="text-[12.5px] text-[#22E56B] mt-2 font-medium">{p.limits}</div>

                <ul className="mt-6 space-y-2.5 text-[13.5px] text-[#C8CED8]">
                  {p.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#22E56B] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => (isCurrent ? undefined : handlePlanClick(p.name))}
                disabled={isCurrent}
                className={`mt-7 w-full py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-white/[0.07] text-[#8F98A8] cursor-default'
                    : p.highlighted
                    ? 'bg-[#22E56B] text-[#06150B] hover:bg-[#1AD15F]'
                    : 'bg-white/[0.08] text-[#F5F7FA] hover:bg-white/[0.14]'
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
