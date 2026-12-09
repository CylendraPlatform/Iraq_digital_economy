import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { CheckCircle2, Mail, MessageCircle, Phone, Send, XCircle, CalendarDays } from 'lucide-react';
import { CONTACT } from '../content/plan';
import { PARTNERSHIP_EVENT, hasContactChannel, siteConfig } from '../config/site';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;

const schema = z.object({
  fullName: z.string().trim().min(2, 'يرجى إدخال الاسم'),
  organization: z.string().trim().min(2, 'يرجى إدخال اسم الجهة'),
  role: z.string().trim().min(2, 'يرجى إدخال الصفة الوظيفية'),
  contact: z
    .string()
    .trim()
    .refine((value) => EMAIL_PATTERN.test(value) || PHONE_PATTERN.test(value), 'يرجى إدخال بريد إلكتروني أو رقم هاتف صحيح'),
  interestType: z.string().min(1, 'يرجى اختيار نوع الاهتمام'),
  message: z.string().trim().max(3000, 'الرسالة طويلة جداً').optional(),
  consent: z.boolean().refine((value) => value, 'الموافقة مطلوبة لإرسال الطلب'),
  'bot-field': z.string().optional(),
});

type FormValues = z.infer<typeof schema>;
type SubmitResult = { readonly type: 'success' | 'error'; readonly text: string } | null;

async function submitForm(values: FormValues): Promise<void> {
  const payload: Record<string, string> = {
    'form-name': siteConfig.form.name,
    fullName: values.fullName,
    organization: values.organization,
    role: values.role,
    contact: values.contact,
    interestType: values.interestType,
    message: values.message ?? '',
    consent: values.consent ? 'true' : 'false',
  };

  if (siteConfig.form.endpoint) {
    const response = await fetch(siteConfig.form.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return;
  }

  // Netlify Forms (AJAX). Relies on the static form detected in index.html / proposal/index.html.
  const response = await fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(payload).toString(),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

function ContactChannels() {
  if (!hasContactChannel()) return null;
  const { email, phone, whatsappUrl, meetingUrl } = siteConfig.contact;
  const linkClass = 'inline-flex items-center gap-2 text-white/90 hover:text-white underline-offset-4 hover:underline';
  return (
    <ul className="mt-8 grid gap-3 text-sm">
      {email && <li><a className={linkClass} href={`mailto:${email}`}><Mail className="w-4 h-4" aria-hidden="true" />{email}</a></li>}
      {phone && <li><a className={linkClass} href={`tel:${phone}`} dir="ltr"><Phone className="w-4 h-4" aria-hidden="true" />{phone}</a></li>}
      {whatsappUrl && <li><a className={linkClass} href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4" aria-hidden="true" />واتساب</a></li>}
      {meetingUrl && <li><a className={linkClass} href={meetingUrl} target="_blank" rel="noopener noreferrer"><CalendarDays className="w-4 h-4" aria-hidden="true" />حجز موعد</a></li>}
    </ul>
  );
}

export default function ContactSection() {
  const [result, setResult] = useState<SubmitResult>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { consent: false, 'bot-field': '', interestType: '' },
  });

  useEffect(() => {
    const focusFirstField = () => {
      window.setTimeout(() => formRef.current?.querySelector<HTMLInputElement>('#fullName')?.focus({ preventScroll: true }), 450);
    };
    window.addEventListener(PARTNERSHIP_EVENT, focusFirstField);
    return () => window.removeEventListener(PARTNERSHIP_EVENT, focusFirstField);
  }, []);

  const onSubmit = async (values: FormValues) => {
    setResult(null);
    if (values['bot-field']) return;
    try {
      await submitForm(values);
      setResult({ type: 'success', text: 'تم استلام طلبك بنجاح. سنتواصل معك لتنسيق الاجتماع التعريفي.' });
      reset();
    } catch {
      setResult({ type: 'error', text: 'تعذر إرسال الطلب الآن. يرجى المحاولة مرة أخرى بعد قليل.' });
    }
  };

  const errorText = (id: string, message?: string) =>
    message ? <p id={id} className="mt-1.5 text-sm text-red-700">{message}</p> : null;

  const textFields = [
    { name: 'fullName', id: 'fullName', label: 'الاسم', type: 'text', autoComplete: 'name' },
    { name: 'organization', id: 'organization', label: 'الجهة', type: 'text', autoComplete: 'organization' },
    { name: 'role', id: 'role', label: 'الصفة الوظيفية', type: 'text', autoComplete: 'organization-title' },
    // id differs from the field name: #contact is the section anchor.
    { name: 'contact', id: 'contactMethod', label: 'البريد الإلكتروني أو رقم الهاتف', type: 'text', autoComplete: 'email' },
  ] as const;

  return (
    <section id="contact" aria-labelledby="contact-title" className="section bg-navy">
      <div className="container-page grid lg:grid-cols-[.85fr_1.15fr] gap-10 lg:gap-14 items-start">
        <div className="text-white">
          <span className="overline !text-teal-2">{CONTACT.overline}</span>
          <h2 id="contact-title" className="heading-section mt-3 !text-white">{CONTACT.title}</h2>
          <p className="mt-4 text-white/80 leading-8 text-lg">{CONTACT.intro}</p>
          <p className="mt-8 rounded-2xl border border-white/15 bg-white/[.05] p-6 text-lg font-bold leading-9">{CONTACT.closing}</p>
          <ContactChannels />
        </div>

        <form
          ref={formRef}
          name={siteConfig.form.name}
          method="POST"
          data-netlify="true"
          netlify-honeypot="bot-field"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          aria-label="نموذج طلب اجتماع تعريفي"
          className="rounded-[1.5rem] bg-surface p-6 sm:p-8 shadow-2xl"
        >
          <input type="hidden" name="form-name" value={siteConfig.form.name} />
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="bot-field">لا تملأ هذا الحقل</label>
            <input id="bot-field" tabIndex={-1} autoComplete="off" {...register('bot-field')} />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {textFields.map((field) => (
              <div key={field.name} className={field.name === 'contact' ? 'sm:col-span-2' : ''}>
                <label htmlFor={field.id} className="block mb-1.5 text-sm font-bold text-navy">{field.label}</label>
                <input
                  id={field.id}
                  type={field.type}
                  autoComplete={field.autoComplete}
                  className="field"
                  aria-invalid={errors[field.name] ? 'true' : 'false'}
                  aria-describedby={errors[field.name] ? `${field.id}-error` : undefined}
                  {...register(field.name)}
                />
                {errorText(`${field.id}-error`, errors[field.name]?.message)}
              </div>
            ))}
            <div className="sm:col-span-2">
              <label htmlFor="interestType" className="block mb-1.5 text-sm font-bold text-navy">نوع الاهتمام</label>
              <select
                id="interestType"
                className="field"
                aria-invalid={errors.interestType ? 'true' : 'false'}
                aria-describedby={errors.interestType ? 'interestType-error' : undefined}
                {...register('interestType')}
              >
                <option value="" disabled>اختر نوع الاهتمام</option>
                {CONTACT.interestTypes.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              {errorText('interestType-error', errors.interestType?.message)}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="message" className="block mb-1.5 text-sm font-bold text-navy">الرسالة</label>
              <textarea id="message" rows={4} className="field" placeholder="ما الذي تودّ مناقشته؟" {...register('message')} />
              {errorText('message-error', errors.message?.message)}
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="consent" className="flex items-start gap-3 text-sm leading-7 text-ink cursor-pointer">
              <input
                id="consent"
                type="checkbox"
                className="mt-1.5 w-4 h-4 accent-[rgb(var(--c-teal))]"
                aria-invalid={errors.consent ? 'true' : 'false'}
                aria-describedby={errors.consent ? 'consent-error' : undefined}
                {...register('consent')}
              />
              <span>أوافق على استخدام بيانات الاتصال التي أدخلتها للتواصل معي بخصوص هذا المشروع فقط.</span>
            </label>
            {errorText('consent-error', errors.consent?.message)}
          </div>

          <div aria-live="polite" role="status">
            {result?.type === 'success' && (
              <p className="mt-5 flex items-start gap-2 rounded-xl border border-teal/30 bg-teal-soft p-4 text-sm text-teal font-bold">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />{result.text}
              </p>
            )}
            {result?.type === 'error' && (
              <p className="mt-5 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 font-bold">
                <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />{result.text}
              </p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full mt-6">
            <Send className="w-4 h-4" aria-hidden="true" />
            {isSubmitting ? 'جارٍ الإرسال…' : 'إرسال الطلب'}
          </button>
          <p className="mt-4 text-xs text-subtle leading-6">لا يُستخدم هذا النموذج لأي خدمة مالية أو استثمارية، ولا يترتب على إرساله أي التزام من أي طرف.</p>
        </form>
      </div>
    </section>
  );
}
