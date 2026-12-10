import { BrandMark } from '../components/primitives';
import { PRIMARY_NAV, SECONDARY_NAV } from '../content/story';
import { hasContactChannel, scrollToSection, siteConfig } from '../config/site';

export default function Footer() {
  const { email, phone } = siteConfig.contact;
  return (
    <footer className="bg-[#081628] text-white/80" aria-labelledby="footer-title">
      <div className="container-page py-12 sm:py-14 grid gap-10 lg:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <BrandMark className="w-10 h-10 shrink-0" surface="dark" />
            <h2 id="footer-title" className="text-base font-extrabold text-white leading-7">{siteConfig.name.ar}</h2>
          </div>
          <p className="mt-4 text-sm leading-7 text-white/70">{siteConfig.name.tagline}</p>
          {hasContactChannel() && (
            <ul className="mt-4 grid gap-1 text-sm">
              {email && <li><a className="hover:text-white" href={`mailto:${email}`}>{email}</a></li>}
              {phone && <li><a className="hover:text-white" href={`tel:${phone}`} dir="ltr">{phone}</a></li>}
            </ul>
          )}
        </div>
        <nav aria-label="أقسام الصفحة">
          <h3 className="text-sm font-bold text-white">الأقسام</h3>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} onClick={(event) => { event.preventDefault(); scrollToSection(`#${item.id}`); }} className="hover:text-white">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h3 className="text-sm font-bold text-white">إخلاء مسؤولية</h3>
          <p className="mt-3 text-sm leading-7 text-white/70">{siteConfig.disclaimer}</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page py-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-white/55">
          <span>© {siteConfig.copyrightYear} {siteConfig.name.ar}</span>
          <span>{siteConfig.name.statusLabel} — ليس منصة تداول ولا خدمة مالية</span>
        </div>
      </div>
    </footer>
  );
}
