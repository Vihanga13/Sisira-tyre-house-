'use client';

import Link from 'next/link';
import { Award, CheckCircle2, ShieldCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { WebsiteContent } from '../types/index';

export function AboutPage({ initialContent }: { initialContent?: WebsiteContent | null }) {
  const { bootstrap } = useStore();
  const content = bootstrap?.content ?? initialContent;

  return (
    <div>
      <section className="bg-[#292929] text-white py-14">
        <div className="w-full px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
            Company Profile
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold">
            About Sisira Tyre House
          </h1>
          <p className="mt-4 text-base text-[#E5E4E4]/90 max-w-2xl leading-relaxed">
            {content?.aboutIntro}
          </p>
        </div>
      </section>

      <div className="w-full px-4 sm:px-6 py-14 space-y-14">
        {/* Editable Business History Notice + Mission & Vision */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 border border-[#E5E4E4] bg-white p-7">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
              Company History
            </h2>
            <p className="mt-3 text-sm text-[#6B6B6B] leading-relaxed">
              {content?.aboutHistory}
            </p>
          </div>
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="border border-[#E5E4E4] bg-[#F7F7F7] p-6">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929]">
                Our Mission
              </h2>
              <p className="mt-2.5 text-sm text-[#6B6B6B] leading-relaxed">
                {content?.aboutMission}
              </p>
            </div>
            <div className="border border-[#E5E4E4] bg-[#F7F7F7] p-6">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#292929]">
                Our Vision
              </h2>
              <p className="mt-2.5 text-sm text-[#6B6B6B] leading-relaxed">
                {content?.aboutVision}
              </p>
            </div>
          </div>
        </div>

        {/* Quality Commitments */}
        <section>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929] mb-6">
            Quality Commitments & Customer Service
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: 'Verified Genuine Stock',
                body: 'Every tyre stocked and dispatched is verified for authentic brand specifications, load index, and DOT batch.',
              },
              {
                icon: Award,
                title: 'Honest Sizing Advice',
                body: 'Our Tyre Finder and retail staff focus on matching the safest specification for your vehicle and driving terrain.',
              },
              {
                icon: Truck,
                title: 'Accountable Delivery',
                body: 'From warehouse inspection to driver assignment, every delivery stage is recorded and visible in your order tracker.',
              },
              {
                icon: CheckCircle2,
                title: 'Transparent Pricing',
                body: 'Clear Sri Lankan Rupee (LKR) pricing, upfront delivery calculations, and flexible payment options.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="border border-[#E5E4E4] p-6 bg-white">
                  <Icon className="w-6 h-6 text-[#E83339]" />
                  <h3 className="mt-4 text-base font-bold text-[#292929]">{item.title}</h3>
                  <p className="mt-2 text-sm text-[#6B6B6B] leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="bg-[#292929] text-white p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
              Ready to find your next set of tyres?
            </h2>
            <p className="text-sm text-[#9E9A9A] mt-1">
              Explore our online catalogue or reach our team directly.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="px-6 py-3 bg-[#E83339] hover:bg-[#C82329] text-white text-sm font-semibold"
            >
              Browse Shop
            </Link>
            <Link
              href="/contact"
              className="px-6 py-3 border border-white/30 hover:bg-white/10 text-white text-sm font-semibold"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
