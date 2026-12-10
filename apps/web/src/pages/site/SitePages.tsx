import { useState, type ReactNode } from 'react';
import { Link, useParams, type RouteObject } from 'react-router';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FileClock,
  Languages,
  Lock,
  ScanLine,
  ShieldCheck,
  Undo2,
  Users,
} from 'lucide-react';
import type { LocalizedText } from '@scanflow/shared';
import { cn } from '../../lib/cn';
import { L, useLocale } from '../../lib/locale';
import { FrameCorners } from '../../brand/FrameCorners';
import { Button } from '../../ui/Button';
import { Badge, Card, Ltr, ProgressBar } from '../../ui/display';
import { AvailabilityBanner, Notice, StatusBadge, type FeatureStatus } from '../../ui/feedback';
import { Field, NativeSelect, TextInput, Textarea } from '../../ui/form';
import { NotFoundPage } from '../NotFoundPage';
import { INDUSTRIES } from '../shared/industries';

/* ───────────────────────── Layout helpers ───────────────────────── */

function Section({
  children,
  className,
  labelledBy,
  tone = 'default',
}: {
  children: ReactNode;
  className?: string;
  labelledBy?: string;
  tone?: 'default' | 'sunken';
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(tone === 'sunken' && 'border-y border-border bg-surface-sunken')}
    >
      <div
        className={cn(
          'mx-auto max-w-[var(--sf-content-max)] px-4 py-16 sm:px-6 lg:px-8 lg:py-20',
          className,
        )}
      >
        {children}
      </div>
    </section>
  );
}

function SectionHeading({
  id,
  overline,
  title,
  body,
}: {
  id: string;
  overline?: string;
  title: string;
  body?: string;
}) {
  return (
    <div className="max-w-2xl space-y-3">
      {overline && <p className="text-overline text-primary uppercase">{overline}</p>}
      <h2 id={id} className="text-display text-text">
        {title}
      </h2>
      {body && <p className="text-body-lg text-text-muted">{body}</p>}
    </div>
  );
}

function PageIntro({
  overline,
  title,
  body,
  children,
}: {
  overline?: string;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="border-b border-border">
      <div className="mx-auto max-w-[var(--sf-content-max)] space-y-4 px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        {overline && <p className="text-overline text-primary uppercase">{overline}</p>}
        <h1 className="max-w-3xl text-display-lg text-text">{title}</h1>
        <p className="max-w-2xl text-body-lg text-text-muted">{body}</p>
        {children}
      </div>
    </div>
  );
}

/* ───────────────────────── Landing ───────────────────────── */

/** A static, labelled illustration of the counting screen — built from real components. */
function HeroIllustration() {
  const { tx } = useLocale();
  const rows: [LocalizedText, string, boolean][] = [
    [L('Paracetamol 500 mg', 'باراسيتامول 500 مجم'), '48', true],
    [L('Insulin pen 100 IU', 'قلم إنسولين 100 وحدة'), '12', true],
    [L('Surgical gloves (M)', 'قفازات جراحية (M)'), '—', false],
  ];
  return (
    <figure className="relative">
      <FrameCorners size={26} className="rounded-xl p-3 sm:p-4">
        <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-body-sm font-semibold text-text">
              {tx(L('Cycle count — Shelf A', 'جرد دوري — الرف أ'))}
            </span>
            <Badge tone="primary">2/3</Badge>
          </div>
          <div className="space-y-3 p-4">
            <div className="flex items-center gap-2 rounded-md border border-border-strong px-3 py-2.5 text-body-sm text-text-subtle">
              <ScanLine className="size-4 text-primary" aria-hidden="true" />
              <Ltr mono>6221025004512</Ltr>
            </div>
            <ul className="divide-y divide-border rounded-md border border-border">
              {rows.map(([name, qty, done]) => (
                <li key={name.en} className="flex items-center gap-3 px-3 py-2.5 text-body-sm">
                  <span
                    className={cn(
                      'inline-flex size-5 items-center justify-center rounded-full border',
                      done
                        ? 'border-success bg-success-solid text-on-primary'
                        : 'border-border-strong',
                    )}
                  >
                    {done && <CheckCircle2 className="size-3.5" aria-hidden="true" />}
                  </span>
                  <span className="flex-1 text-text">{tx(name)}</span>
                  <span className="tabular font-medium text-text">{qty}</span>
                </li>
              ))}
            </ul>
            <ProgressBar
              value={2}
              max={3}
              label={tx(L('Items counted', 'الأصناف المعدودة'))}
              showValue="2/3"
            />
          </div>
        </div>
      </FrameCorners>
      <figcaption className="mt-2 text-center text-caption text-text-subtle">
        {tx(L('Design preview of the counting screen', 'معاينة تصميم شاشة العدّ'))}
      </figcaption>
    </figure>
  );
}

function LandingPage() {
  const { tx } = useLocale();
  const steps: [typeof ScanLine, LocalizedText, LocalizedText][] = [
    [
      ScanLine,
      L('Scan', 'امسح'),
      L(
        'Camera, USB scanner or typed code — barcodes, QR and GS1 with lot and expiry.',
        'كاميرا أو ماسح USB أو كود مكتوب — باركود وQR وGS1 بالدفعة والصلاحية.',
      ),
    ],
    [
      FileClock,
      L('Record', 'سجّل'),
      L(
        'Every receipt, issue and transfer is a permanent ledger entry. Corrections are reversals, never edits.',
        'كل استلام وصرف وتحويل قيد دائم في السجل. التصحيح بعكس القيد لا بالتعديل.',
      ),
    ],
    [
      ClipboardCheck,
      L('Count', 'اجرد'),
      L(
        'Blind counts on phones, recounts by a second person, approval before the ledger changes.',
        'جرد أعمى على الهواتف، وإعادة عدّ بشخص ثانٍ، واعتماد قبل تغيير السجل.',
      ),
    ],
    [
      BarChart3,
      L('Understand', 'افهم'),
      L(
        'Each report answers one question, with definitions you can check.',
        'كل تقرير يجيب عن سؤال واحد، بتعريفات يمكنك التحقق منها.',
      ),
    ],
  ];
  const promises: [typeof Lock, LocalizedText, LocalizedText][] = [
    [
      Lock,
      L('Your data stays yours', 'بياناتك ملكك'),
      L(
        'Each organization is isolated in the database itself, not only in the app.',
        'كل مؤسسة معزولة داخل قاعدة البيانات نفسها، وليس في التطبيق فقط.',
      ),
    ],
    [
      Undo2,
      L('Nothing disappears', 'لا شيء يختفي'),
      L(
        'History is append-only. You can always see who changed what, and why.',
        'السجل إلحاقي فقط. يمكنك دائمًا معرفة من غيّر ماذا ولماذا.',
      ),
    ],
    [
      Languages,
      L('Arabic and English, equally', 'العربية والإنجليزية بالتساوي'),
      L(
        'Both directions are designed and tested — not translated at the end.',
        'الاتجاهان مصممان ومختبران — وليسا ترجمة في النهاية.',
      ),
    ],
    [
      Eye,
      L('Honest by design', 'صادق بالتصميم'),
      L(
        'If a figure is a sample or a feature is not ready, the screen says so.',
        'إذا كان الرقم عيّنة أو الميزة غير جاهزة، تقول الشاشة ذلك.',
      ),
    ],
  ];
  return (
    <>
      <div className="border-b border-border">
        <div className="mx-auto grid max-w-[var(--sf-content-max)] items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div className="space-y-6">
            <Badge tone="accent">
              {tx(L('Early access — in development', 'وصول مبكر — قيد التطوير'))}
            </Badge>
            <h1 className="text-display-lg text-text">
              {tx(
                L('Know exactly what you have, and where it is.', 'اعرف بالضبط ما لديك، وأين هو.'),
              )}
            </h1>
            <p className="max-w-xl text-body-lg text-text-muted">
              {tx(
                L(
                  'Inventory and asset management for pharmacies, restaurants, universities and factories — scan, record, count and understand stock across every branch.',
                  'إدارة المخزون والأصول للصيدليات والمطاعم والجامعات والمصانع — امسح وسجّل واجرد وافهم المخزون في كل الفروع.',
                ),
              )}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="primary" size="lg">
                <Link to="/sign-up">{tx(L('Create an organization', 'أنشئ مؤسسة'))}</Link>
              </Button>
              <Button asChild size="lg">
                <Link to="/app">
                  {tx(L('Explore the workspace preview', 'استكشف معاينة مساحة العمل'))}
                  <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
          <HeroIllustration />
        </div>
      </div>

      <Section labelledBy="how">
        <SectionHeading
          id="how"
          overline={tx(L('How it works', 'كيف يعمل'))}
          title={tx(L('From the shelf to the decision', 'من الرف إلى القرار'))}
        />
        <ol className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {steps.map(([Icon, title, body], i) => (
            <li key={title.en} className="space-y-3">
              <span className="flex items-center gap-3">
                <span className="inline-flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary-soft-fg">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="tabular text-caption text-text-subtle">0{i + 1}</span>
              </span>
              <h3 className="text-h2 text-text">{tx(title)}</h3>
              <p className="text-body text-text-muted">{tx(body)}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section labelledBy="sectors" tone="sunken">
        <SectionHeading
          id="sectors"
          overline={tx(L('Solutions', 'الحلول'))}
          title={tx(L('One engine, your vocabulary', 'محرك واحد، بمصطلحاتك'))}
          body={tx(
            L(
              'Each industry template brings its own fields, units and workflows.',
              'كل قالب قطاع يأتي بحقوله ووحداته وسير عمله.',
            ),
          )}
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {INDUSTRIES.map((i) => (
            <Link
              key={i.id}
              to={`/solutions/${i.slug}`}
              className="group rounded-lg border border-border bg-surface p-5 shadow-xs hover:border-border-strong"
            >
              <i.icon className="size-6 text-primary" aria-hidden="true" />
              <h3 className="mt-4 text-h3 text-text group-hover:underline">{tx(i.name)}</h3>
              <p className="mt-1.5 text-body-sm text-text-muted">{tx(i.pain)}</p>
            </Link>
          ))}
        </div>
      </Section>

      <Section labelledBy="principles">
        <SectionHeading
          id="principles"
          overline={tx(L('Principles', 'المبادئ'))}
          title={tx(L('Built to be trusted', 'مبني ليكون موثوقًا'))}
        />
        <div className="mt-10 grid gap-x-8 gap-y-8 md:grid-cols-2">
          {promises.map(([Icon, title, body]) => (
            <div key={title.en} className="flex gap-4">
              <Icon className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h3 className="text-h3 text-text">{tx(title)}</h3>
                <p className="mt-1 text-body text-text-muted">{tx(body)}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section labelledBy="status" tone="sunken">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <SectionHeading
            id="status"
            overline={tx(L('Where we are', 'أين وصلنا'))}
            title={tx(L('Being built in the open', 'يُبنى بشفافية'))}
            body={tx(
              L(
                'The design of every screen is complete. The backend is being delivered step by step; each screen says which step connects it.',
                'تصميم كل شاشة مكتمل. يُسلَّم الجزء الخلفي خطوة بخطوة؛ وكل شاشة توضح الخطوة التي تربطها.',
              ),
            )}
          />
          <Card className="p-5">
            <ul className="space-y-3 text-body-sm">
              {(
                [
                  [
                    'implemented',
                    L(
                      'Database foundation with tenant isolation',
                      'أساس قاعدة البيانات مع عزل المؤسسات',
                    ),
                  ],
                  ['implemented', L('Health and readiness API', 'واجهة السلامة والجاهزية')],
                  [
                    'inProgress',
                    L('Accounts and organizations (Step 1)', 'الحسابات والمؤسسات (الخطوة 1)'),
                  ],
                  [
                    'preview',
                    L(
                      'Catalog, stock, scanning, stocktaking, insights',
                      'الكتالوج والمخزون والمسح والجرد والتحليلات',
                    ),
                  ],
                  [
                    'planned',
                    L('Billing, purchasing, predictions', 'الفوترة والمشتريات والتنبؤات'),
                  ],
                ] as [FeatureStatus, LocalizedText][]
              ).map(([status, label]) => (
                <li key={label.en} className="flex items-center justify-between gap-3">
                  <span className="text-text">{tx(label)}</span>
                  <StatusBadge status={status} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Section>
    </>
  );
}

/* ───────────────────────── Product ───────────────────────── */

function ProductPage() {
  const { tx } = useLocale();
  const modules: [typeof Boxes, LocalizedText, LocalizedText, string][] = [
    [
      Boxes,
      L('Catalog', 'الكتالوج'),
      L(
        'Items with industry fields, units and conversions, barcodes and labels. Lots and expiry where they matter; serials for assets.',
        'أصناف بحقول القطاع والوحدات والتحويلات والباركود والملصقات. دفعات وصلاحية حيث يلزم؛ وأرقام تسلسلية للأصول.',
      ),
      '/app/inventory',
    ],
    [
      FileClock,
      L('Stock ledger', 'سجل المخزون'),
      L(
        'Receipts, issues, transfers and adjustments as permanent entries. Adjustments above your threshold need approval.',
        'الاستلام والصرف والتحويل والتسوية كقيود دائمة. التسويات فوق الحد تحتاج اعتمادًا.',
      ),
      '/app/stock',
    ],
    [
      ScanLine,
      L('Scanning', 'المسح'),
      L(
        'Look up anything by its code with a phone camera, a USB scanner or the keyboard.',
        'ابحث عن أي شيء بالكود عبر كاميرا الهاتف أو ماسح USB أو لوحة المفاتيح.',
      ),
      '/app/scan',
    ],
    [
      ClipboardCheck,
      L('Stocktaking', 'الجرد'),
      L(
        'Plan sessions, count blind on phones, review differences by value, reconcile with approval.',
        'خطّط للجلسات، واجرد بشكل أعمى على الهواتف، وراجع الفروقات حسب القيمة، وسوِّ مع الاعتماد.',
      ),
      '/app/stocktaking',
    ],
    [
      BarChart3,
      L('Insights', 'التحليلات'),
      L(
        'Valuation, movement, accuracy and expiry reports with definitions and exports.',
        'تقارير التقييم والحركة والدقة والصلاحية بتعريفات وتصدير.',
      ),
      '/app/insights',
    ],
    [
      Users,
      L('Administration', 'الإدارة'),
      L(
        'Five roles, branch-level access, an append-only audit log and organization rules.',
        'خمسة أدوار، وصلاحيات على مستوى الفرع، وسجل تدقيق إلحاقي، وقواعد المؤسسة.',
      ),
      '/app/admin',
    ],
  ];
  return (
    <>
      <PageIntro
        overline={tx(L('Product', 'المنتج'))}
        title={tx(
          L('One system from receiving to reconciliation', 'نظام واحد من الاستلام إلى التسوية'),
        )}
        body={tx(
          L(
            'Every part of the product is designed. Open any module in the workspace preview to see the final screens with clearly marked sample data.',
            'كل جزء من المنتج مصمم. افتح أي وحدة في معاينة مساحة العمل لترى الشاشات النهائية مع بيانات عيّنة موضحة.',
          ),
        )}
      />
      <Section>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {modules.map(([Icon, title, body, to]) => (
            <Card key={title.en} className="flex flex-col p-6">
              <Icon className="size-6 text-primary" aria-hidden="true" />
              <h2 className="mt-4 text-h2 text-text">{tx(title)}</h2>
              <p className="mt-2 flex-1 text-body text-text-muted">{tx(body)}</p>
              <Link
                to={to}
                className="mt-4 inline-flex items-center gap-1.5 text-body-sm font-medium text-primary hover:underline"
              >
                {tx(L('Open preview', 'فتح المعاينة'))}
                <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
              </Link>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}

/* ───────────────────────── Features ───────────────────────── */

function FeaturesPage() {
  const { tx } = useLocale();
  const groups: [LocalizedText, [LocalizedText, FeatureStatus][]][] = [
    [
      L('Know what you have', 'اعرف ما لديك'),
      [
        [L('Item catalog with industry templates', 'كتالوج الأصناف بقوالب القطاعات'), 'preview'],
        [L('Units and conversions', 'الوحدات والتحويلات'), 'preview'],
        [L('Lots, expiry and serials', 'الدفعات والصلاحية والأرقام التسلسلية'), 'preview'],
        [L('Barcode and QR labels', 'ملصقات الباركود وQR'), 'preview'],
      ],
    ],
    [
      L('Move stock safely', 'حرّك المخزون بأمان'),
      [
        [L('Immutable stock ledger', 'سجل مخزون غير قابل للتعديل'), 'preview'],
        [L('Approval for adjustments', 'اعتماد التسويات'), 'preview'],
        [L('Two-stage transfers', 'تحويلات على مرحلتين'), 'preview'],
      ],
    ],
    [
      L('Count with confidence', 'اجرد بثقة'),
      [
        [L('Blind counting on phones', 'جرد أعمى على الهواتف'), 'preview'],
        [L('Recounts and reconciliation', 'إعادة العدّ والتسوية'), 'preview'],
        [L('Camera scanning', 'المسح بالكاميرا'), 'preview'],
      ],
    ],
    [
      L('Run the organization', 'أدِر المؤسسة'),
      [
        [L('Five roles and branch access', 'خمسة أدوار وصلاحيات الفروع'), 'inProgress'],
        [L('Tenant isolation in the database', 'عزل المؤسسات في قاعدة البيانات'), 'implemented'],
        [L('Audit log', 'سجل التدقيق'), 'preview'],
        [L('Billing and plans', 'الفوترة والخطط'), 'planned'],
      ],
    ],
    [
      L('Understand', 'افهم'),
      [
        [L('Reports with definitions', 'تقارير بتعريفات'), 'preview'],
        [L('Alerts for low stock and expiry', 'تنبيهات النقص والصلاحية'), 'preview'],
        [L('Inventory trust score', 'مؤشر الثقة في المخزون'), 'planned'],
      ],
    ],
  ];
  return (
    <>
      <PageIntro
        overline={tx(L('Features', 'المزايا'))}
        title={tx(L('What it does — and what is ready', 'ماذا يفعل — وما الجاهز منه'))}
        body={tx(
          L(
            'Every capability carries its real status. “Preview” means the screen is designed and built; the server side is on the way.',
            'كل قدرة تحمل حالتها الحقيقية. «معاينة» تعني أن الشاشة مصممة ومبنية؛ والجزء الخلفي في الطريق.',
          ),
        )}
      />
      <Section className="space-y-10">
        {groups.map(([title, items]) => (
          <div key={title.en} className="grid gap-4 lg:grid-cols-[16rem_1fr]">
            <h2 className="text-h2 text-text">{tx(title)}</h2>
            <Card>
              <ul className="divide-y divide-border">
                {items.map(([label, status]) => (
                  <li
                    key={label.en}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <span className="text-body text-text">{tx(label)}</span>
                    <StatusBadge status={status} />
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        ))}
      </Section>
    </>
  );
}

/* ───────────────────────── Solutions ───────────────────────── */

function SolutionPage() {
  const { sector } = useParams();
  const { tx } = useLocale();
  const industry = INDUSTRIES.find((i) => i.slug === sector);
  if (!industry) return <NotFoundPage />;
  return (
    <>
      <PageIntro
        overline={tx(L('Solutions', 'الحلول'))}
        title={tx(industry.name)}
        body={tx(industry.pain)}
      >
        <nav aria-label={tx(L('Industries', 'القطاعات'))} className="flex flex-wrap gap-2 pt-2">
          {INDUSTRIES.map((i) => (
            <Link
              key={i.id}
              to={`/solutions/${i.slug}`}
              aria-current={i.id === industry.id ? 'page' : undefined}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-body-sm',
                i.id === industry.id
                  ? 'border-primary bg-primary-soft text-primary-soft-fg'
                  : 'border-border text-text-muted hover:text-text',
              )}
            >
              <i.icon className="size-4" aria-hidden="true" />
              {tx(i.name)}
            </Link>
          ))}
        </nav>
      </PageIntro>
      <Section>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6">
            <h2 className="text-h3 text-text">{tx(L('Fields that fit', 'حقول مناسبة'))}</h2>
            <ul className="mt-3 space-y-2 text-body text-text-muted">
              {industry.fields.map((f) => (
                <li key={f.en} className="flex gap-2">
                  <CheckCircle2 className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
                  {tx(f)}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-6">
            <h2 className="text-h3 text-text">{tx(L('Tracking and units', 'التتبع والوحدات'))}</h2>
            <dl className="mt-3 space-y-3 text-body">
              <div>
                <dt className="text-caption text-text-subtle">{tx(L('Tracking', 'التتبع'))}</dt>
                <dd className="text-text">{tx(industry.tracking)}</dd>
              </div>
              <div>
                <dt className="text-caption text-text-subtle">{tx(L('Units', 'الوحدات'))}</dt>
                <dd className="text-text">{tx(industry.units)}</dd>
              </div>
            </dl>
          </Card>
          <Card className="p-6">
            <h2 className="text-h3 text-text">{tx(L('Daily workflows', 'سير العمل اليومي'))}</h2>
            <ul className="mt-3 space-y-2 text-body text-text-muted">
              {industry.workflows.map((w) => (
                <li key={w.en} className="flex gap-2">
                  <ArrowRight
                    className="flip-rtl mt-1 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {tx(w)}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="primary">
            <Link to="/sign-up">{tx(L('Create an organization', 'أنشئ مؤسسة'))}</Link>
          </Button>
          <Button asChild>
            <Link to="/app">
              {tx(L('Explore the workspace preview', 'استكشف معاينة مساحة العمل'))}
            </Link>
          </Button>
        </div>
      </Section>
    </>
  );
}

/* ───────────────────────── Pricing ───────────────────────── */

function PricingPage() {
  const { tx } = useLocale();
  return (
    <>
      <PageIntro
        overline={tx(L('Pricing', 'الأسعار'))}
        title={tx(L('Not on sale yet', 'غير معروض للبيع بعد'))}
        body={tx(
          L(
            'During early access there are no prices, no limits and no payments. Plans will be announced before billing starts.',
            'خلال الوصول المبكر لا توجد أسعار ولا حدود ولا مدفوعات. ستُعلن الخطط قبل بدء الفوترة.',
          ),
        )}
      />
      <Section className="space-y-6">
        <AvailabilityBanner status="planned" phase={3}>
          {tx(
            L(
              'Billing is planned for Phase 3. Nothing on this site takes payment.',
              'الفوترة مخططة للمرحلة 3. لا شيء في هذا الموقع يتقاضى مدفوعات.',
            ),
          )}
        </AvailabilityBanner>
        <Card className="max-w-2xl p-6">
          <h2 className="text-h2 text-text">
            {tx(L('How plans are likely to differ', 'كيف يُرجح أن تختلف الخطط'))}
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 ps-5 text-body text-text-muted">
            <li>
              {tx(L('Number of branches, members and items', 'عدد الفروع والأعضاء والأصناف'))}
            </li>
            <li>{tx(L('How long history is kept', 'مدة الاحتفاظ بالسجل'))}</li>
            <li>{tx(L('Assets, insights and API access', 'الأصول والتحليلات والوصول عبر API'))}</li>
          </ul>
          <p className="mt-4 text-caption text-text-subtle">
            {tx(
              L(
                'Draft structure for owner review — not an offer.',
                'هيكل مسودة لمراجعة المالكين — وليس عرضًا.',
              ),
            )}
          </p>
        </Card>
      </Section>
    </>
  );
}

/* ───────────────────────── Contact ───────────────────────── */

function ContactPage() {
  const { tx } = useLocale();
  const [v, setV] = useState({ name: '', email: '', topic: 'sales', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);
  return (
    <>
      <PageIntro
        overline={tx(L('Contact', 'تواصل معنا'))}
        title={tx(L('Talk to the team', 'تحدث مع الفريق'))}
        body={tx(
          L(
            'Questions about the product, early access or your industry.',
            'أسئلة حول المنتج أو الوصول المبكر أو قطاعك.',
          ),
        )}
      />
      <Section>
        <Card className="max-w-2xl p-6">
          <form
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const next: Record<string, string> = {};
              if (v.name.trim().length < 2) next.name = tx(L('Enter your name.', 'أدخل اسمك.'));
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))
                next.email = tx(L('Enter a valid email address.', 'أدخل بريدًا إلكترونيًا صحيحًا.'));
              if (v.message.trim().length < 10)
                next.message = tx(L('Write at least 10 characters.', 'اكتب 10 أحرف على الأقل.'));
              setErrors(next);
              setOk(Object.keys(next).length === 0);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={tx(L('Name', 'الاسم'))} required error={errors.name}>
                <TextInput
                  autoComplete="name"
                  value={v.name}
                  onChange={(e) => setV({ ...v, name: e.target.value })}
                />
              </Field>
              <Field label={tx(L('Email', 'البريد الإلكتروني'))} required error={errors.email}>
                <TextInput
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  value={v.email}
                  onChange={(e) => setV({ ...v, email: e.target.value })}
                />
              </Field>
            </div>
            <Field label={tx(L('Topic', 'الموضوع'))}>
              <NativeSelect value={v.topic} onChange={(e) => setV({ ...v, topic: e.target.value })}>
                <option value="sales">{tx(L('Early access', 'الوصول المبكر'))}</option>
                <option value="support">{tx(L('Support', 'الدعم'))}</option>
                <option value="other">{tx(L('Something else', 'شيء آخر'))}</option>
              </NativeSelect>
            </Field>
            <Field label={tx(L('Message', 'الرسالة'))} required error={errors.message}>
              <Textarea
                rows={5}
                value={v.message}
                onChange={(e) => setV({ ...v, message: e.target.value })}
              />
            </Field>
            {ok && (
              <Notice tone="warning">
                {tx(
                  L(
                    'Your message is valid, but sending is not available yet — there is no mail endpoint. Nothing was sent.',
                    'رسالتك صالحة، لكن الإرسال غير متاح بعد — لا توجد خدمة بريد. لم يُرسل شيء.',
                  ),
                )}
              </Notice>
            )}
            <Button type="submit" variant="primary">
              {tx(L('Send message', 'إرسال الرسالة'))}
            </Button>
          </form>
        </Card>
      </Section>
    </>
  );
}

/* ───────────────────────── Legal ───────────────────────── */

const LEGAL: Record<string, { title: LocalizedText; sections: LocalizedText[] }> = {
  privacy: {
    title: L('Privacy policy', 'سياسة الخصوصية'),
    sections: [
      L('What we collect', 'ما نجمعه'),
      L('How organization data is isolated', 'كيف تُعزل بيانات المؤسسات'),
      L('Support access and its limits', 'وصول الدعم وحدوده'),
      L('Retention and deletion', 'الاحتفاظ والحذف'),
      L('Your rights and how to contact us', 'حقوقك وكيفية التواصل معنا'),
    ],
  },
  terms: {
    title: L('Terms of service', 'شروط الخدمة'),
    sections: [
      L('The service', 'الخدمة'),
      L('Accounts and organizations', 'الحسابات والمؤسسات'),
      L('Acceptable use', 'الاستخدام المقبول'),
      L('Early access and availability', 'الوصول المبكر والإتاحة'),
      L('Liability', 'المسؤولية'),
    ],
  },
};

function LegalPage() {
  const { doc } = useParams();
  const { tx } = useLocale();
  const page = doc ? LEGAL[doc] : undefined;
  if (!page) return <NotFoundPage />;
  return (
    <>
      <PageIntro
        overline={tx(L('Legal', 'قانوني'))}
        title={tx(page.title)}
        body={tx(
          L(
            'Draft structure only. The final text needs owner and legal review before it applies to anyone.',
            'هيكل مسودة فقط. يحتاج النص النهائي إلى مراجعة المالكين والمراجعة القانونية قبل أن يسري على أي أحد.',
          ),
        )}
      />
      <Section className="max-w-[var(--sf-reading-max)] space-y-6">
        <AvailabilityBanner status="planned">
          {tx(
            L(
              'Not legal text. Headings show what the final document will cover.',
              'ليس نصًا قانونيًا. العناوين توضح ما ستغطيه الوثيقة النهائية.',
            ),
          )}
        </AvailabilityBanner>
        <ol className="list-decimal space-y-3 ps-5 text-body text-text marker:text-text-subtle">
          {page.sections.map((s) => (
            <li key={s.en}>{tx(s)}</li>
          ))}
        </ol>
        <p className="flex items-center gap-2 text-caption text-text-muted">
          <ShieldCheck className="size-4" aria-hidden="true" />
          {tx(L('Questions meanwhile?', 'لديك أسئلة في الأثناء؟'))}{' '}
          <Link to="/contact" className="text-primary hover:underline">
            {tx(L('Contact us', 'تواصل معنا'))}
          </Link>
        </p>
      </Section>
    </>
  );
}

/* ───────────────────────── Routes ───────────────────────── */

export const SITE_ROUTES: RouteObject[] = [
  { index: true, element: <LandingPage /> },
  { path: 'product', element: <ProductPage /> },
  { path: 'features', element: <FeaturesPage /> },
  { path: 'solutions/:sector', element: <SolutionPage /> },
  { path: 'pricing', element: <PricingPage /> },
  { path: 'contact', element: <ContactPage /> },
  { path: 'legal/:doc', element: <LegalPage /> },
];
