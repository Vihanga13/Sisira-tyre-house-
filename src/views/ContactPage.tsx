'use client';

import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import type { WebsiteContent } from '../types/index';

export function ContactPage({ initialContent }: { initialContent?: WebsiteContent | null }) {
  const { bootstrap, notify } = useStore();
  const content = bootstrap?.content ?? initialContent;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      notify('Your enquiry has been sent to Sisira Tyre House.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDigits = (content?.whatsappNumber || '94770000000').replace(/\D/g, '');

  return (
    <div>
      <section className="bg-[#292929] text-white py-14">
        <div className="w-full px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E83339]">
            Customer Support & Showroom
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl sm:text-5xl font-bold">
            Contact Sisira Tyre House
          </h1>
          <p className="mt-3 text-base text-[#E5E4E4]/85 max-w-xl">
            Ask about tyre sizing, fleet orders, or delivery schedules. All enquiries are logged
            directly for our store team.
          </p>
        </div>
      </section>

      <div className="w-full px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Contact Form */}
        <div className="lg:col-span-7 border border-[#E5E4E4] bg-white p-7">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
            Send Us an Enquiry
          </h2>
          <p className="mt-1 text-sm text-[#6B6B6B]">
            Complete the form below and our team will respond during opening hours.
          </p>

          {submitted && (
            <div className="mt-5 p-4 border border-[#15803D] bg-[#F0FDF4] text-sm text-[#292929] flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Enquiry received</p>
                <p className="text-xs text-[#6B6B6B] mt-0.5">
                  Thank you for contacting Sisira Tyre House. Your message is now visible in our
                  support desk.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-5 p-3.5 border border-[#E83339] bg-[#FEF2F2] text-sm text-[#292929]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                />
              </div>
              <div>
                <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  Phone Number *
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  required
                  placeholder="077 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                />
              </div>
              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-[#292929] mb-1.5">
                  Subject *
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  placeholder="Tyre sizing / Fleet quote / Delivery"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-[#292929] mb-1.5">
                Message *
              </label>
              <textarea
                id="contact-message"
                rows={5}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Include your vehicle model or tyre size (e.g. 205/55 R16) for faster assistance."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E4E4] focus:outline-none focus:border-[#E83339]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-[#E83339] hover:bg-[#C82329] disabled:bg-[#9E9A9A] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Submit Enquiry'}
            </button>
          </form>
        </div>

        {/* Business Details & Location Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-[#E5E4E4] bg-white p-6 space-y-5">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#292929]">
              Showroom & Contact Info
            </h2>
            <div className="space-y-4 text-sm text-[#292929]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#E83339] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase text-[#6B6B6B]">Address</p>
                  <p className="mt-0.5">{content?.businessAddress}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#E83339] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase text-[#6B6B6B]">Telephone</p>
                  <p className="mt-0.5">{content?.businessPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#E83339] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase text-[#6B6B6B]">Email</p>
                  <p className="mt-0.5">{content?.businessEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#E83339] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase text-[#6B6B6B]">Opening Hours</p>
                  <p className="mt-0.5">{content?.openingHours}</p>
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                'Hello Sisira Tyre House, I have a question about tyres.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-5 py-3 bg-[#292929] hover:bg-[#1C1C1C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#E83339]" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="border border-[#E5E4E4] bg-[#F7F7F7] p-6">
            <h3 className="text-sm font-bold text-[#292929] uppercase tracking-wider">
              Location & Dispatch Coverage
            </h3>
            <p className="mt-2 text-xs text-[#6B6B6B] leading-relaxed">
              {content?.locationNote}
            </p>
            <div className="mt-4 bg-[#292929] text-white p-5 flex flex-col justify-between min-h-[160px]">
              <div className="flex items-center gap-2 text-xs text-[#E83339] font-semibold">
                <MapPin className="w-4 h-4" />
                Sri Lanka Islandwide Dispatch Network
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-[#E5E4E4]">
                <div>
                  <p className="font-semibold text-white">Western Province</p>
                  <p className="text-[#9E9A9A]">Same / Next-Day Dispatch</p>
                </div>
                <div>
                  <p className="font-semibold text-white">Outstation Districts</p>
                  <p className="text-[#9E9A9A]">24–72 Hour Tracked Delivery</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
