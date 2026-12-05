'use client';

import { useState } from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export function HealthBlogView() {
  const { language, blogPosts } = useClinic();
  const [selectedId, setSelectedId] = useState<string>(blogPosts[0]?.id || '');
  const activePost = blogPosts.find((p) => p.id === selectedId) || blogPosts[0];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-24 md:pb-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">
          {language === 'bn' ? 'স্বাস্থ্য পরামর্শ ও নিবন্ধ' : 'Health Tips & Clinical Guides'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Evidence-based guidance written by Dr. Tariq Rahman and our pharmacy team.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-3">
          {blogPosts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => setSelectedId(post.id)}
              className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                activePost?.id === post.id
                  ? 'bg-teal-50/70 border-teal-500'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="text-xs text-slate-500">
                {post.category} · {post.readMinutes} min read · {post.publishedAt}
              </p>
              <h2 className="mt-1 text-base font-semibold text-slate-900">
                {language === 'bn' ? post.titleBn : post.title}
              </h2>
              <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                {language === 'bn' ? post.summaryBn : post.summary}
              </p>
            </button>
          ))}
        </div>

        {activePost && (
          <article className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 h-fit">
            <div className="flex items-center gap-2 text-xs text-teal-700 font-medium">
              <BookOpen className="w-4 h-4" />
              <span>{activePost.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activePost.publishedAt}</span>
            </div>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">
              {language === 'bn' ? activePost.titleBn : activePost.title}
            </h2>
            <p className="mt-4 text-base text-slate-700 leading-relaxed">
              {language === 'bn' ? activePost.contentBn : activePost.content}
            </p>
            <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500">
              Disclaimer: Educational health content is not a substitute for an in-person clinical
              evaluation or emergency hospital care.
            </div>
          </article>
        )}
      </div>
    </div>
  );
}

export function LegalPolicyView({ policy }: { policy: 'privacy' | 'terms' | 'refund' }) {
  const { settings, setRoute } = useClinic();

  const content = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'Effective December 2026',
      sections: [
        'Patient health records, appointment notes, and uploaded prescriptions are protected by role-based Firestore security controls and are accessible only to the authenticated patient, authorized clinic pharmacists (for order verification), and Dr. Tariq Rahman.',
        'Clinical visit notes created by the physician are strictly restricted to Doctor/Admin accounts and are never shared with third-party marketers.',
        'You may request export or deletion of your account data at any time by contacting our clinic desk.',
      ],
    },
    terms: {
      title: 'Terms of Service & Medical Disclaimers',
      updated: 'Effective December 2026',
      sections: [
        'Not a Substitute for Emergency Care: Online check-up scheduling and pharmacy ordering are intended for non-emergency consultations and ongoing care. For chest pain, severe breathing difficulty, trauma, or acute emergencies, call emergency services or visit the nearest hospital immediately.',
        'Prescription Requirement: Prescription-only (Rx) medicines will only be packed or dispatched after a valid prescription from a registered physician is uploaded and verified by our licensed pharmacist.',
        'Appointment Slots: Please arrive 10 minutes before your confirmed slot. Unconfirmed slots may be reassigned if a patient is more than 20 minutes late.',
      ],
    },
    refund: {
      title: 'Refund, Cancellation & Return Policy',
      updated: 'Effective December 2026',
      sections: [
        'Medicine Returns: Unopened, sealed non-refrigerated medicines in original packaging may be returned within 48 hours of delivery with the original invoice. Cold-chain items (insulin) and opened blister strips cannot be returned for safety compliance.',
        'Damaged or Incorrect Items: Report any discrepancy within 24 hours via WhatsApp or phone for an immediate free replacement or full refund.',
        'Appointments: Check-up bookings cancelled at least 2 hours prior to the slot receive a full refund or free reschedule.',
      ],
    },
  }[policy];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-24 md:pb-12">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
          <ShieldCheck className="w-4 h-4" />
          <span>{settings.clinicName} · {content.updated}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{content.title}</h1>
        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          {content.sections.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
