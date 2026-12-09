# المنظومة العراقية للعملات المشفرة وتقنيات البلوك تشين — تطبيق الموقع

React 19 + Vite 7 + Tailwind 3، واجهة عربية RTL بخط Tajawal.

## البنية

- `/` صفحة دخول عامة (`index.html` → `src/entries/public.tsx`) بزر دخول بلا كلمة مرور ينشئ جلسة موقّعة.
- `/proposal` عرض المشروع المحمي (`src/App.tsx`).
- `/lab` المختبر الفني، محمي برمز مستقل `LAB_ACCESS_CODE`.
- الحماية: `netlify/edge-functions/auth-guard.ts` ودوال `netlify/functions/auth-*.mts`، ومحاكاتها محلياً في `scripts/vite-auth-plugin.ts`.

## المحتوى والإعداد

- النصوص: `src/content/story.ts` و`src/content/plan.ts`.
- الإعداد المركزي (الاسم، إخلاء المسؤولية، بيانات التواصل، النموذج): `src/config/site.ts`.
- الوثائق والعرض والفيديو: `src/config/content-manifest.json` → `media`. لكل عنصر `enabled` و`status` (`ready` | `preparing` | `unavailable`) و`src` و`poster` و`downloadName`. ضع الملفات في `public/` (ملفات PDF وأي ملف داخل `video/` أو `slides/` يُحمى تلقائياً)، ثم اجعل `status: "ready"`.
- الألوان: متغيرات CSS في `src/index.css` (`--c-navy`، `--c-teal`، ...).
- صورة المشاركة والأيقونة: `node scripts/generate-og-image.mjs`.

## الأوامر

```bash
npm run dev
npm run lint
npm run build
npm run validate:assets
npm run check:seo
npm run check:netlify-config
npm run check:secrets
npm run test:smoke
```

الفهرسة متحفظة عمداً (`noindex,nofollow`).
