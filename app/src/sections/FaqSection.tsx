import { ChevronDown } from 'lucide-react';
import { SectionHeader } from '../components/primitives';
import { FAQ } from '../content/plan';
import { openPartnershipForm } from '../config/site';

export default function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="section bg-surface border-y border-line">
      <div className="container-page max-w-4xl">
        <SectionHeader overline={FAQ.overline} title={FAQ.title} titleId="faq-title" />
        <div className="grid gap-3">
          {FAQ.items.map((item, index) => (
            <details key={item.question} className="group card px-5 sm:px-6 py-1 open:border-teal/40" open={index === 0}>
              <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none font-bold text-navy text-lg leading-8 [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown className="w-5 h-5 shrink-0 text-teal transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="pb-5 text-subtle leading-8">
                <p>{item.answer}</p>
                {item.linkToContact && (
                  <button type="button" onClick={openPartnershipForm} className="mt-3 font-bold text-teal underline underline-offset-4">
                    الانتقال إلى نموذج التواصل
                  </button>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
