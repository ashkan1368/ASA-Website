import React from 'react';
import { Users } from 'lucide-react';
import { Language } from '../data/catalogData';
import { useSiteContent } from '../lib/useSiteContent';
import { useTeamMembers } from '../lib/siteLists';

/**
 * ASA — Fix Package Phase 6: the public team section.
 *
 * Renders ONLY real, published members from public.team_members
 * (managed in Admin → Team). With zero published members it renders
 * nothing at all — the fabricated sample biographies and portrait
 * imports that used to live in this file were deleted entirely in
 * Phase 6, the same honesty rule as testimonials. Section headings
 * are site_content rows (team.*) with built-in fallbacks.
 */

export const TeamSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const isFa = lang === 'fa';
  const { get } = useSiteContent(lang);
  const members = useTeamMembers(lang);
  if (members.length === 0) return null;

  const txt = (key: string, fa: string, en: string) =>
    get(key, isFa ? fa : en);

  return (
    <section
      id="team"
      className="relative py-10 sm:py-12 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto border-t border-white/10"
    >
      <div className="max-w-3xl mb-6">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--asa-gold)] mb-2 font-semibold flex items-center gap-2">
          <Users className="w-4 h-4" />
          <span>{txt('team.eyebrow', 'تیم آسا', 'The ASA Team')}</span>
        </p>
        <h2 className="font-serif text-2xl sm:text-4xl text-[var(--asa-ink)] leading-tight mb-3">
          {txt(
            'team.title',
            'آدم‌هایی که کنار عزیزان شما هستند',
            'The people beside your loved ones'
          )}
        </h2>
        <p className="text-sm sm:text-base text-[var(--asa-muted)] leading-relaxed">
          {txt(
            'team.intro',
            'هر خانواده یک همراه مشخص و شناخته‌شده دارد؛ این‌ها آدم‌های واقعی آسا هستند که کار شما را انجام می‌دهند.',
            'Every family has a named, known companion; these are the real ASA people who do the work.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {members.map((member) => (
          <article
            key={member.id}
            className="bg-[var(--asa-surface)] border border-white/10 overflow-hidden"
          >
            {member.photoUrl !== '' && (
              <div className="h-56 overflow-hidden bg-[var(--asa-bg)]">
                <img
                  src={member.photoUrl}
                  alt={member.name}
                  loading="lazy"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            )}
            <div className="p-5">
              <h3 className="font-serif text-xl text-[var(--asa-ink)] leading-snug">
                {member.name}
              </h3>
              {member.role !== '' && (
                <p className="text-xs text-[var(--asa-gold)] font-semibold mt-1">
                  {member.role}
                </p>
              )}
              {member.bio !== '' && (
                <p className="text-sm text-[var(--asa-muted)] leading-relaxed mt-3">
                  {member.bio}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
