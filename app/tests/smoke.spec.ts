import { test, expect, type Page } from '@playwright/test';

const SECTION_ORDER = [
  'top',
  'why-now',
  'vision',
  'ecosystem',
  'roadmap',
  'governance',
  'operating-model',
  'value',
  'partnership',
  'team',
  'media-document',
  'media-presentation',
  'media-podcast',
  'media-video',
  'faq',
  'contact',
];

// Wording that must never appear: legacy brand traces and claims the project cannot make.
const FORBIDDEN_TEXT = [
  'مضمون',
  'Madhmun',
  'QistOS',
  'وزارة الاتصالات',
  'StylAI',
  'بهيج',
  'مرخّص من البنك المركزي',
  'معتمد من البنك المركزي',
  'أرباح مضمونة',
  'عوائد مضمونة',
];

async function openProposal(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /الدخول إلى عرض المشروع/ }).click();
  await expect(page).toHaveURL(/\/proposal/);
  await expect(page.locator('#top')).toBeVisible();
}

test.describe('Showcase smoke', () => {
  test('renders every required section in the agreed order', async ({ page }) => {
    await openProposal(page);
    const ids = await page.locator('main section[id]').evaluateAll((nodes) => nodes.map((node) => node.id));
    expect(ids).toEqual(SECTION_ORDER);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  });

  test('has no duplicate element ids', async ({ page }) => {
    await openProposal(page);
    const duplicates = await page.evaluate(() => {
      const seen = new Map<string, number>();
      document.querySelectorAll('[id]').forEach((node) => seen.set(node.id, (seen.get(node.id) ?? 0) + 1));
      return [...seen].filter(([, count]) => count > 1).map(([id]) => id);
    });
    expect(duplicates).toEqual([]);
  });

  test('hero states the name, tagline and proposal status', async ({ page }) => {
    await openProposal(page);
    const hero = page.locator('#top');
    await expect(hero.locator('h1')).toContainText('المشفرة وتقنيات البلوك تشين');
    await expect(hero.getByText('تصوّر عراقي لبناء سوق أكثر شفافية').first()).toBeVisible();
    await expect(page.getByText('مشروع مقترح قيد الدراسة والتطوير').first()).toBeVisible();
  });

  test('contains no legacy brand traces or prohibited claims', async ({ page }) => {
    await openProposal(page);
    const text = await page.locator('body').innerText();
    for (const term of FORBIDDEN_TEXT) {
      expect(text, `unexpected text: ${term}`).not.toContain(term);
    }
    const title = await page.title();
    expect(title).toContain('للعملات المشفرة');
    expect(title).not.toContain('مضمون');
  });

  test('offers no trading, signup, wallet or live price features', async ({ page }) => {
    await openProposal(page);
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /تداول الآن|إنشاء حساب|سجّل الآن|إيداع|المحفظة/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /تداول الآن|إنشاء حساب|سجّل الآن|إيداع|المحفظة/ })).toHaveCount(0);
  });

  test('roadmap shows five phases and the conditional warning', async ({ page }) => {
    await openProposal(page);
    const roadmap = page.locator('#roadmap');
    await expect(roadmap.locator('ol > li')).toHaveCount(5);
    await expect(roadmap.getByText('المراحل اللاحقة مشروطة بالنتائج والموافقات ولا تمثل جدول إطلاق معتمداً')).toBeVisible();
  });

  test('ecosystem tabs switch panels with mouse and keyboard', async ({ page }) => {
    await openProposal(page);
    const tabs = page.locator('#ecosystem [role="tab"]');
    await expect(tabs).toHaveCount(6);
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');

    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#eco-panel')).toContainText('منصة تداول مركزية');

    await tabs.nth(1).focus();
    await page.keyboard.press('ArrowDown');
    await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
  });

  test('primary navigation scrolls to its sections', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openProposal(page);
    const nav = page.getByRole('navigation', { name: 'التنقل الرئيسي' });
    await nav.getByRole('link', { name: 'الحوكمة والامتثال' }).click();
    await expect(page.locator('#governance')).toBeInViewport();
  });

  test('"more" menu links reach each separate media section', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openProposal(page);
    const nav = page.getByRole('navigation', { name: 'التنقل الرئيسي' });
    const targets: ReadonlyArray<readonly [string, string]> = [
      ['وثيقة المشروع', '#media-document'],
      ['العرض التقديمي', '#media-presentation'],
      ['البودكاست', '#media-podcast'],
      ['الفيديو التعريفي', '#media-video'],
    ];
    for (const [label, selector] of targets) {
      await nav.getByRole('button', { name: 'المزيد' }).click();
      await nav.getByRole('link', { name: label, exact: true }).click();
      await expect(page.locator(selector)).toBeInViewport();
    }
  });

  test('mobile menu links reach the podcast section', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openProposal(page);
    await page.getByRole('button', { name: 'فتح القائمة' }).click();
    await page.getByRole('navigation', { name: 'قائمة الجوال' }).getByRole('link', { name: 'البودكاست', exact: true }).click();
    await expect(page.locator('#media-podcast')).toBeInViewport();
  });

  test('media types have their own sections and placeholders instead of broken downloads', async ({ page }) => {
    await openProposal(page);
    const video = page.locator('#media-video');
    const podcast = page.locator('#media-podcast');
    const presentation = page.locator('#media-presentation');
    const document = page.locator('#media-document');
    await expect(video).toContainText('فيديو تعريفي بالمشروع');
    await expect(podcast).toContainText('بودكاست المشروع');
    await expect(presentation).toContainText('استعرض العرض الاستثماري للمشروع');
    await expect(document).toContainText('الوثيقة الاستثمارية');
    // The presentation is ready: its own viewer section (tests/presentation.spec.ts) offers the real PDF.
    await expect(presentation.locator('a[download]')).toHaveAttribute('href', '/slides/presentation.pdf');
    // The investment study and the technical blueprint are both real PDFs (tests/documents.spec.ts).
    await expect(document.locator('a[download]')).toHaveCount(2);
    await expect(video.getByText('قيد الإعداد', { exact: true }).first()).toBeVisible();
    await expect(video.locator('a[download]')).toHaveCount(0);
  });

  test('podcast section is ready with its own cover, details and topics', async ({ page }) => {
    await openProposal(page);
    const podcast = page.locator('#media-podcast');
    await expect(podcast.getByText('متاح', { exact: true })).toBeVisible();
    await expect(podcast.getByRole('img', { name: /غلاف/ })).toBeVisible();
    await expect(podcast.getByRole('heading', { name: 'ما الذي ستسمعه؟' })).toBeVisible();
    const topics = podcast.getByTestId('podcast-topics').getByRole('listitem');
    await expect(topics).toHaveCount(7);
    await expect(topics.first()).toContainText('مؤشر نشاط العملات المشفرة');
    await expect(podcast.getByTestId('podcast-topics-pending')).toHaveCount(0);
    const details = podcast.getByTestId('podcast-details');
    await expect(details).toContainText('MP3');
    await expect(details).toContainText('21.9 ميغابايت');
    const download = podcast.getByRole('link', { name: 'تنزيل الحلقة' });
    await expect(download).toHaveAttribute('href', '/audio/audio-iraq_digital_economy.mp3');
    await expect(download).toHaveAttribute('download', 'iraq-crypto-blockchain-podcast.mp3');
    const response = await page.request.get('/audio/audio-iraq_digital_economy.mp3', { headers: { Range: 'bytes=0-1023' } });
    expect(response.status()).toBe(206);
    expect(response.headers()['content-type']).toBe('audio/mpeg');
  });

  test('podcast player loads real duration, plays, pauses, seeks and changes volume', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openProposal(page);
    const podcast = page.locator('#media-podcast');
    await podcast.scrollIntoViewIfNeeded();
    const audio = podcast.locator('audio');
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration), { timeout: 20_000 }).toBeGreaterThan(60);
    const realDuration = await audio.evaluate((el: HTMLAudioElement) => el.duration);
    const minutes = Math.floor(realDuration / 60);
    const seconds = String(Math.floor(realDuration % 60)).padStart(2, '0');
    await expect(podcast.getByTestId('podcast-total')).toHaveText(`${minutes}:${seconds}`);
    await expect(podcast.getByTestId('podcast-details')).toContainText(`${minutes}:${seconds}`);

    await audio.evaluate((el: HTMLAudioElement) => { el.muted = true; });
    await podcast.getByRole('button', { name: 'تشغيل البودكاست' }).click();
    await expect(podcast.getByTestId('podcast-state')).toHaveText('قيد التشغيل', { timeout: 15_000 });
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 15_000 }).toBeGreaterThan(0.5);
    await podcast.getByRole('button', { name: 'إيقاف البودكاست مؤقتاً' }).click();
    await expect(podcast.getByTestId('podcast-state')).toHaveText('متوقف مؤقتاً');
    expect(await audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);

    const seek = podcast.getByRole('slider', { name: 'موضع التشغيل في الحلقة' });
    await seek.fill('600');
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => Math.round(el.currentTime))).toBe(600);
    await expect(podcast.getByTestId('podcast-current')).toHaveText('10:00');
    await podcast.getByRole('button', { name: 'تقديم 15 ثانية' }).click();
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => Math.round(el.currentTime))).toBe(615);
    await podcast.getByRole('button', { name: 'رجوع 15 ثانية' }).click();
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => Math.round(el.currentTime))).toBe(600);

    await podcast.getByRole('slider', { name: 'مستوى الصوت' }).fill('0.3');
    expect(await audio.evaluate((el: HTMLAudioElement) => el.volume)).toBeCloseTo(0.3);
    await seek.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => Math.round(el.currentTime))).not.toBe(600);
  });

  test('contact form validates required fields and keeps consent unchecked', async ({ page }) => {
    await openProposal(page);
    const form = page.getByRole('form', { name: 'نموذج طلب اجتماع تعريفي' });
    await expect(form.locator('#consent')).not.toBeChecked();

    await form.getByRole('button', { name: 'إرسال الطلب' }).click();
    await expect(form.getByText('يرجى إدخال الاسم')).toBeVisible();
    await expect(form.getByText('الموافقة مطلوبة لإرسال الطلب')).toBeVisible();
    await expect(form.locator('#fullName')).toHaveAttribute('aria-invalid', 'true');

    await form.locator('#contactMethod').fill('not-an-email');
    await form.getByRole('button', { name: 'إرسال الطلب' }).click();
    await expect(form.getByText('يرجى إدخال بريد إلكتروني أو رقم هاتف صحيح')).toBeVisible();
  });

  test('partnership call to action focuses the contact form', async ({ page }) => {
    await openProposal(page);
    await page.locator('#partnership').getByRole('button', { name: /اطلب اجتماعاً تعريفياً/ }).click();
    await expect(page.locator('#fullName')).toBeFocused();
    await expect(page.locator('#contact')).toBeInViewport();
  });

  test('header stays pinned to the top while scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openProposal(page);
    await page.locator('#roadmap').scrollIntoViewIfNeeded();
    const top = await page.locator('header').evaluate((node) => Math.round(node.getBoundingClientRect().top));
    expect(top).toBe(0);
  });

  test('footer carries the disclaimer', async ({ page }) => {
    await openProposal(page);
    await expect(page.locator('footer')).toContainText('ليس منصة تداول ولا خدمة مالية');
  });

  test('renders on mobile without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openProposal(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: /القائمة|فتح القائمة/ }).first().click();
    await expect(page.getByRole('link', { name: 'المنظومة المقترحة' }).last()).toBeVisible();
  });
});
