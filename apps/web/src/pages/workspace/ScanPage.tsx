import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowDownToLine,
  Camera,
  CameraOff,
  ExternalLink,
  Keyboard,
  ScanLine,
  Usb,
} from 'lucide-react';
import { rolesWith, useAccess } from '../../app/access';
import { FrameCorners } from '../../brand/FrameCorners';
import { formatDate, formatNumber } from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import { SAMPLE_ITEMS, type SampleItem } from '../../sample/data';
import { ShellSection } from '../../shells/parts';
import { Button } from '../../ui/Button';
import { Card, CardBody, CardHeader, DescriptionList, Ltr, SampleTag } from '../../ui/display';
import {
  AvailabilityBanner,
  EmptyState,
  Notice,
  PageHeader,
  PermissionState,
} from '../../ui/feedback';
import { Field, SegmentedControl, TextInput } from '../../ui/form';
import { HealthBadge } from './common';

/**
 * Minimal GS1 element-string parser for the identifiers used in inventory labels:
 * (01) GTIN-14, (17) expiry YYMMDD, (10) batch/lot. Accepts bracketed or raw form.
 */
export function parseGs1(input: string): { gtin?: string; expiry?: string; lot?: string } | null {
  const value = input.trim();
  const out: { gtin?: string; expiry?: string; lot?: string } = {};
  if (value.startsWith('(')) {
    for (const [, ai, data] of value.matchAll(/\((\d{2,4})\)([^(]+)/g)) {
      if (ai === '01') out.gtin = data;
      if (ai === '17') out.expiry = data;
      if (ai === '10') out.lot = data;
    }
  } else if (/^01\d{14}/.test(value)) {
    out.gtin = value.slice(2, 16);
    let rest = value.slice(16);
    if (rest.startsWith('17')) {
      out.expiry = rest.slice(2, 8);
      rest = rest.slice(8);
    }
    if (rest.startsWith('10')) out.lot = rest.slice(2).split('\u001d')[0];
  } else return null;
  if (out.expiry && /^\d{6}$/.test(out.expiry)) {
    const year = 2000 + Number(out.expiry.slice(0, 2));
    const month = out.expiry.slice(2, 4);
    // GS1: day "00" means the last day of the month.
    const day =
      out.expiry.slice(4, 6) === '00'
        ? String(new Date(Date.UTC(year, Number(month), 0)).getUTCDate())
        : out.expiry.slice(4, 6);
    out.expiry = `${year}-${month}-${day.padStart(2, '0')}`;
  }
  return out.gtin || out.lot ? out : null;
}

function lookup(code: string): SampleItem | undefined {
  const gs1 = parseGs1(code);
  const key = gs1?.gtin ? gs1.gtin.replace(/^0/, '') : code.trim();
  return SAMPLE_ITEMS.find((i) => i.barcode === key || i.sku.toLowerCase() === key.toLowerCase());
}

type Mode = 'camera' | 'scanner' | 'manual';

export function ScanPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const [mode, setMode] = useState<Mode>('manual');
  const [code, setCode] = useState('');
  const [result, setResult] = useState<{
    code: string;
    item?: SampleItem;
    gs1: ReturnType<typeof parseGs1>;
  } | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [camera, setCamera] = useState<'idle' | 'starting' | 'on' | 'blocked' | 'unsupported'>(
    'idle',
  );
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => {
    if (mode !== 'camera') input.current?.focus();
  }, [mode]);

  const changeMode = (next: Mode) => {
    if (next !== 'camera') {
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
      setCamera('idle');
    }
    setMode(next);
  };

  if (!can('scan.use')) {
    return (
      <ShellSection>
        <PermissionState roles={rolesWith('scan.use')} />
      </ShellSection>
    );
  }

  const submit = (value: string) => {
    const v = value.trim();
    if (!v) return;
    setResult({ code: v, item: lookup(v), gs1: parseGs1(v) });
    setRecent((r) => [v, ...r.filter((x) => x !== v)].slice(0, 5));
    setCode('');
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera('unsupported');
      return;
    }
    setCamera('starting');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      stream.current = s;
      if (video.current) video.current.srcObject = s;
      setCamera('on');
    } catch {
      setCamera('blocked');
    }
  };

  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          title={tx(L('Scan', 'المسح'))}
          description={tx(
            L(
              'Identify any item, lot or asset by its code.',
              'تعرّف على أي صنف أو دفعة أو أصل من خلال الكود.',
            ),
          )}
          status="preview"
        />
        <AvailabilityBanner step={5}>
          {tx(
            L(
              'Manual and USB-scanner lookup work now against the Sample catalog, including GS1 parsing. Camera decoding (zxing-wasm) connects in Step 5.',
              'البحث اليدوي وبماسح USB يعملان الآن على كتالوج العيّنة بما في ذلك تحليل GS1. فك ترميز الكاميرا (zxing-wasm) يُربط في الخطوة 5.',
            ),
          )}
        </AvailabilityBanner>
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardBody className="space-y-4 pt-5">
              <SegmentedControl<Mode>
                label={tx(L('Input method', 'طريقة الإدخال'))}
                value={mode}
                onValueChange={changeMode}
                options={[
                  { value: 'camera', label: tx(L('Camera', 'الكاميرا')), icon: Camera },
                  { value: 'scanner', label: tx(L('USB scanner', 'ماسح USB')), icon: Usb },
                  { value: 'manual', label: tx(L('Manual', 'يدوي')), icon: Keyboard },
                ]}
              />
              {mode === 'camera' ? (
                <div className="space-y-3">
                  <FrameCorners
                    tone="accent"
                    size={22}
                    className="aspect-[4/3] overflow-hidden rounded-lg bg-brand-ink"
                  >
                    <video
                      ref={video}
                      autoPlay
                      playsInline
                      muted
                      className="size-full object-cover"
                      aria-label={tx(L('Camera preview', 'معاينة الكاميرا'))}
                    />
                    {camera !== 'on' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-console-chrome-fg">
                        {camera === 'blocked' || camera === 'unsupported' ? (
                          <CameraOff className="size-8" aria-hidden="true" />
                        ) : (
                          <Camera className="size-8" aria-hidden="true" />
                        )}
                        <p className="text-body-sm">
                          {camera === 'blocked'
                            ? tx(
                                L(
                                  'Camera access was blocked. Allow it in your browser’s site settings, or use manual entry.',
                                  'تم حظر الوصول للكاميرا. اسمح به من إعدادات الموقع في المتصفح، أو استخدم الإدخال اليدوي.',
                                ),
                              )
                            : camera === 'unsupported'
                              ? tx(
                                  L(
                                    'This browser cannot open the camera here (HTTPS is required).',
                                    'لا يستطيع هذا المتصفح فتح الكاميرا هنا (يلزم HTTPS).',
                                  ),
                                )
                              : tx(
                                  L(
                                    'The camera is used only while this screen is open.',
                                    'تُستخدم الكاميرا فقط أثناء فتح هذه الشاشة.',
                                  ),
                                )}
                        </p>
                        {camera !== 'unsupported' && (
                          <Button
                            variant="primary"
                            size="sm"
                            loading={camera === 'starting'}
                            onClick={() => void startCamera()}
                          >
                            {tx(L('Start camera', 'تشغيل الكاميرا'))}
                          </Button>
                        )}
                      </div>
                    )}
                  </FrameCorners>
                  {camera === 'on' && (
                    <Notice tone="info">
                      {tx(
                        L(
                          'Preview only: barcode decoding from the camera arrives in Step 5. Use the scanner or manual mode meanwhile.',
                          'معاينة فقط: فك ترميز الباركود من الكاميرا يأتي في الخطوة 5. استخدم الماسح أو الوضع اليدوي حاليًا.',
                        ),
                      )}
                    </Notice>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit(code);
                  }}
                  className="space-y-3"
                >
                  <FrameCorners
                    className="flex flex-col items-center gap-3 rounded-lg bg-surface-sunken px-6 py-8 text-center"
                    size={18}
                  >
                    <ScanLine className="size-8 text-primary" aria-hidden="true" />
                    <p className="text-body-sm text-text-muted">
                      {mode === 'scanner'
                        ? tx(
                            L(
                              'Keep the cursor in the field below and scan. The scanner types the code and presses Enter.',
                              'أبقِ المؤشر في الحقل أدناه وامسح. يكتب الماسح الكود ويضغط Enter.',
                            ),
                          )
                        : tx(
                            L(
                              'Type a barcode, SKU or GS1 string.',
                              'اكتب باركود أو كود صنف أو سلسلة GS1.',
                            ),
                          )}
                    </p>
                  </FrameCorners>
                  <Field
                    label={tx(L('Code', 'الكود'))}
                    hint={tx(
                      L(
                        'Try 6221025004512 or (01)06221025004512(17)270108(10)PCM-2611-A',
                        'جرّب 6221025004512 أو (01)06221025004512(17)270108(10)PCM-2611-A',
                      ),
                    )}
                  >
                    <TextInput
                      ref={input}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      dir="ltr"
                      className="font-mono"
                      autoComplete="off"
                      autoFocus
                      size="lg"
                    />
                  </Field>
                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full"
                    size="lg"
                    icon={ScanLine}
                  >
                    {tx(L('Look up', 'بحث'))}
                  </Button>
                </form>
              )}
            </CardBody>
          </Card>

          <div className="space-y-6 lg:col-span-7">
            <Card aria-live="polite">
              <CardHeader title={tx(L('Result', 'النتيجة'))} meta={result?.item && <SampleTag />} />
              <CardBody>
                {!result ? (
                  <EmptyState
                    compact
                    framed={false}
                    icon={ScanLine}
                    title={tx(L('Nothing scanned yet', 'لم يُمسح شيء بعد'))}
                    body={tx(
                      L(
                        'The item, lot or asset appears here with what you can do next.',
                        'يظهر الصنف أو الدفعة أو الأصل هنا مع ما يمكنك فعله بعد ذلك.',
                      ),
                    )}
                  />
                ) : result.item ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-h2 text-text">{tx(result.item.name)}</p>
                        <p className="text-body-sm text-text-muted">
                          <Ltr mono>{result.item.sku}</Ltr> · {tx(result.item.category)}
                        </p>
                      </div>
                      <HealthBadge item={result.item} />
                    </div>
                    <DescriptionList
                      columns={2}
                      items={[
                        {
                          label: tx(L('On hand', 'المتاح')),
                          value: `${formatNumber(result.item.onHand, locale)} ${tx(result.item.unit)}`,
                        },
                        {
                          label: tx(L('Locations', 'المواقع')),
                          value: formatNumber(result.item.locations, locale),
                        },
                        ...(result.gs1?.lot
                          ? [
                              {
                                label: tx(L('Lot (from GS1)', 'الدفعة (من GS1)')),
                                value: <Ltr mono>{result.gs1.lot}</Ltr>,
                              },
                            ]
                          : []),
                        ...(result.gs1?.expiry
                          ? [
                              {
                                label: tx(L('Expiry (from GS1)', 'الصلاحية (من GS1)')),
                                value: formatDate(result.gs1.expiry, locale),
                              },
                            ]
                          : []),
                      ]}
                    />
                    <div className="flex flex-wrap gap-2">
                      {can('stock.move') && (
                        <Button variant="primary" size="sm" asChild>
                          <Link to={`/app/stock/receive?item=${result.item.id}`}>
                            <ArrowDownToLine className="size-4" aria-hidden="true" />
                            {tx(L('Receive', 'استلام'))}
                          </Link>
                        </Button>
                      )}
                      <Button size="sm" asChild>
                        <Link to={`/app/inventory/${result.item.id}`}>
                          <ExternalLink className="size-4" aria-hidden="true" />
                          {tx(L('Open item', 'فتح الصنف'))}
                        </Link>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Notice
                    tone="warning"
                    title={tx(L('No item with this code', 'لا يوجد صنف بهذا الكود'))}
                    action={
                      can('items.write') && (
                        <Button size="sm" asChild>
                          <Link to="/app/inventory/new">{tx(L('Add item', 'إضافة صنف'))}</Link>
                        </Button>
                      )
                    }
                  >
                    <Ltr mono>{result.code}</Ltr>
                  </Notice>
                )}
              </CardBody>
            </Card>
            {recent.length > 0 && (
              <Card>
                <CardHeader title={tx(L('Recent scans', 'آخر عمليات المسح'))} />
                <CardBody>
                  <ul className="flex flex-wrap gap-2">
                    {recent.map((r) => (
                      <li key={r}>
                        <button
                          type="button"
                          onClick={() => submit(r)}
                          className="rounded-md border border-border px-2.5 py-1 font-mono text-caption text-text-muted hover:bg-surface-hover"
                          dir="ltr"
                        >
                          {r}
                        </button>
                      </li>
                    ))}
                  </ul>
                </CardBody>
              </Card>
            )}
          </div>
        </div>
      </div>
    </ShellSection>
  );
}
