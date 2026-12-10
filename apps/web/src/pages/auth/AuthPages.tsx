import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  LogIn,
  MailCheck,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { ROLE_LABELS, ROLES, type Role } from '../../app/access';
import { L, useLocale } from '../../lib/locale';
import { FocusShell } from '../../shells/OtherShells';
import { Button, IconButton } from '../../ui/Button';
import { Card, CardBody, DescriptionList, SampleTag } from '../../ui/display';
import {
  AvailabilityBanner,
  ErrorState,
  NotConnectedNotice,
  Notice,
  useUnavailable,
} from '../../ui/feedback';
import { Checkbox, Field, NativeSelect, RadioCards, TextInput } from '../../ui/form';
import { Stepper } from '../../ui/misc';
import { INDUSTRIES, type Industry } from '../shared/industries';

/**
 * Proposed minimum — the final password policy is decided with authentication (Step 1).
 * Kept in one place so the UI and the docs can be updated together.
 */
export const PROPOSED_PASSWORD_MIN = 12;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AuthHeading({ title, body }: { title: string; body?: ReactNode }) {
  return (
    <div className="mb-6 space-y-1.5">
      <h1 className="text-h1 text-text">{title}</h1>
      {body && <p className="text-body text-text-muted">{body}</p>}
    </div>
  );
}

function AuthBanner() {
  const { tx } = useLocale();
  return (
    <AvailabilityBanner step={1}>
      {tx(
        L(
          'Authentication is being built (Step 1). Forms validate, but nothing is sent and no account is created.',
          'المصادقة قيد البناء (الخطوة 1). النماذج تتحقق من المدخلات، لكن لا يُرسل شيء ولا يُنشأ أي حساب.',
        ),
      )}
    </AvailabilityBanner>
  );
}

function PasswordInput(props: React.ComponentProps<typeof TextInput>) {
  const { tx } = useLocale();
  const [show, setShow] = useState(false);
  return (
    <TextInput
      {...props}
      type={show ? 'text' : 'password'}
      dir="ltr"
      endSlot={
        <IconButton
          size="sm"
          variant="ghost"
          icon={show ? EyeOff : Eye}
          label={
            show
              ? tx(L('Hide password', 'إخفاء كلمة المرور'))
              : tx(L('Show password', 'إظهار كلمة المرور'))
          }
          hideTooltip
          onClick={() => setShow((s) => !s)}
        />
      }
    />
  );
}

/* ───────────────────────── Sign in ───────────────────────── */

const signInSchema = z.object({
  email: z.string().trim().regex(EMAIL),
  password: z.string().min(1),
});

export function SignInPage() {
  const { tx } = useLocale();
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof signInSchema>>({ resolver: zodResolver(signInSchema) });
  return (
    <>
      <AuthHeading
        title={tx(L('Sign in', 'تسجيل الدخول'))}
        body={tx(
          L('Welcome back. Sign in to your organization.', 'مرحبًا بعودتك. سجّل الدخول إلى مؤسستك.'),
        )}
      />
      <div className="space-y-5">
        <AuthBanner />
        <form noValidate className="space-y-4" onSubmit={handleSubmit(() => setSubmitted(true))}>
          <Field
            label={tx(L('Email', 'البريد الإلكتروني'))}
            required
            error={
              errors.email && tx(L('Enter a valid email address.', 'أدخل بريدًا إلكترونيًا صحيحًا.'))
            }
          >
            <TextInput type="email" dir="ltr" autoComplete="email" {...register('email')} />
          </Field>
          <Field
            label={tx(L('Password', 'كلمة المرور'))}
            required
            error={errors.password && tx(L('Enter your password.', 'أدخل كلمة المرور.'))}
          >
            <PasswordInput autoComplete="current-password" {...register('password')} />
          </Field>
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-body-sm text-primary hover:underline">
              {tx(L('Forgot password?', 'نسيت كلمة المرور؟'))}
            </Link>
          </div>
          {submitted && <NotConnectedNotice step={1} />}
          <Button type="submit" variant="primary" size="lg" className="w-full" icon={LogIn}>
            {tx(L('Sign in', 'تسجيل الدخول'))}
          </Button>
        </form>
        <p className="text-center text-body-sm text-text-muted">
          {tx(L('New here?', 'جديد هنا؟'))}{' '}
          <Link to="/sign-up" className="font-medium text-primary hover:underline">
            {tx(L('Create an organization', 'أنشئ مؤسسة'))}
          </Link>
        </p>
        <Card className="bg-surface-sunken p-4 text-body-sm text-text-muted">
          {tx(
            L(
              'Reviewing the design? Open the workspace preview without signing in.',
              'تراجع التصميم؟ افتح معاينة مساحة العمل دون تسجيل الدخول.',
            ),
          )}{' '}
          <Link to="/app" className="font-medium text-primary hover:underline">
            {tx(L('Open workspace preview', 'فتح معاينة مساحة العمل'))}
          </Link>
        </Card>
      </div>
    </>
  );
}

/* ───────────────────────── Sign up ───────────────────────── */

const signUpSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().regex(EMAIL),
  password: z.string().min(PROPOSED_PASSWORD_MIN).max(256),
  organization: z.string().trim().min(2).max(120),
  terms: z.literal(true),
});

export function SignUpPage() {
  const { tx } = useLocale();
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<z.input<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { terms: false as unknown as true },
  });
  const terms = useWatch({ control, name: 'terms' });
  return (
    <>
      <AuthHeading
        title={tx(L('Create your organization', 'أنشئ مؤسستك'))}
        body={tx(
          L(
            'Your account and organization are created together. You become its Owner.',
            'يُنشأ حسابك ومؤسستك معًا. وتصبح مالكها.',
          ),
        )}
      />
      <div className="space-y-5">
        <AuthBanner />
        <form noValidate className="space-y-4" onSubmit={handleSubmit(() => setSubmitted(true))}>
          <Field
            label={tx(L('Your name', 'اسمك'))}
            required
            error={
              errors.name && tx(L('Enter your name (2–120 characters).', 'أدخل اسمك (2–120 حرفًا).'))
            }
          >
            <TextInput autoComplete="name" {...register('name')} />
          </Field>
          <Field
            label={tx(L('Work email', 'بريد العمل'))}
            required
            error={
              errors.email && tx(L('Enter a valid email address.', 'أدخل بريدًا إلكترونيًا صحيحًا.'))
            }
          >
            <TextInput type="email" dir="ltr" autoComplete="email" {...register('email')} />
          </Field>
          <Field
            label={tx(L('Password', 'كلمة المرور'))}
            required
            hint={tx(
              L(
                `At least ${PROPOSED_PASSWORD_MIN} characters (proposed — the final policy is set in Step 1).`,
                `${PROPOSED_PASSWORD_MIN} حرفًا على الأقل (مقترح — تُحدَّد السياسة النهائية في الخطوة 1).`,
              ),
            )}
            error={
              errors.password &&
              tx(
                L(
                  `Use at least ${PROPOSED_PASSWORD_MIN} characters.`,
                  `استخدم ${PROPOSED_PASSWORD_MIN} حرفًا على الأقل.`,
                ),
              )
            }
          >
            <PasswordInput autoComplete="new-password" {...register('password')} />
          </Field>
          <Field
            label={tx(L('Organization name', 'اسم المؤسسة'))}
            required
            error={
              errors.organization && tx(L('Enter the organization name.', 'أدخل اسم المؤسسة.'))
            }
          >
            <TextInput autoComplete="organization" {...register('organization')} />
          </Field>
          <div>
            <Checkbox
              checked={Boolean(terms)}
              onCheckedChange={(c) => setValue('terms', c as true, { shouldValidate: true })}
              label={
                <span>
                  {tx(L('I agree to the', 'أوافق على'))}{' '}
                  <Link to="/legal/terms" className="text-primary hover:underline">
                    {tx(L('terms', 'الشروط'))}
                  </Link>{' '}
                  {tx(L('and', 'و'))}{' '}
                  <Link to="/legal/privacy" className="text-primary hover:underline">
                    {tx(L('privacy policy', 'سياسة الخصوصية'))}
                  </Link>
                </span>
              }
            />
            {errors.terms && (
              <p className="mt-1 text-caption text-danger">
                {tx(L('You need to accept the terms to continue.', 'يجب قبول الشروط للمتابعة.'))}
              </p>
            )}
          </div>
          {submitted && <NotConnectedNotice step={1} />}
          <Button type="submit" variant="primary" size="lg" className="w-full" icon={UserPlus}>
            {tx(L('Create organization', 'إنشاء المؤسسة'))}
          </Button>
        </form>
        <p className="text-center text-body-sm text-text-muted">
          {tx(L('Already have an account?', 'لديك حساب بالفعل؟'))}{' '}
          <Link to="/sign-in" className="font-medium text-primary hover:underline">
            {tx(L('Sign in', 'تسجيل الدخول'))}
          </Link>
        </p>
      </div>
    </>
  );
}

/* ───────────────────────── Password recovery ───────────────────────── */

export function ForgotPasswordPage() {
  const { tx } = useLocale();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  return (
    <>
      <AuthHeading
        title={tx(L('Reset your password', 'إعادة تعيين كلمة المرور'))}
        body={tx(
          L(
            'Enter your email and we will send a reset link.',
            'أدخل بريدك وسنرسل رابط إعادة التعيين.',
          ),
        )}
      />
      <div className="space-y-5">
        <AuthBanner />
        {done ? (
          <>
            <Notice
              tone="neutral"
              icon={MailCheck}
              title={tx(L('Check your inbox', 'تحقق من بريدك'))}
            >
              {tx(
                L(
                  'If an account exists for this address, a reset link is on its way. The answer is the same either way, so nobody can test which emails are registered.',
                  'إن وُجد حساب لهذا العنوان فرابط إعادة التعيين في الطريق. الرد واحد في الحالتين، فلا يمكن لأحد اختبار أي البريد مسجّل.',
                ),
              )}
            </Notice>
            <NotConnectedNotice step={1} />
          </>
        ) : (
          <form
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const ok = EMAIL.test(email.trim());
              setError(
                ok ? '' : tx(L('Enter a valid email address.', 'أدخل بريدًا إلكترونيًا صحيحًا.')),
              );
              setDone(ok);
            }}
          >
            <Field label={tx(L('Email', 'البريد الإلكتروني'))} required error={error}>
              <TextInput
                type="email"
                dir="ltr"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Button type="submit" variant="primary" size="lg" className="w-full">
              {tx(L('Send reset link', 'إرسال رابط إعادة التعيين'))}
            </Button>
          </form>
        )}
        <Link
          to="/sign-in"
          className="inline-flex items-center gap-1.5 text-body-sm text-primary hover:underline"
        >
          <ArrowLeft className="flip-rtl size-4" aria-hidden="true" />
          {tx(L('Back to sign in', 'العودة لتسجيل الدخول'))}
        </Link>
      </div>
    </>
  );
}

export function ResetPasswordPage() {
  const { tx } = useLocale();
  const [params] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  if (!params.get('token')) {
    return (
      <>
        <AuthHeading title={tx(L('Reset your password', 'إعادة تعيين كلمة المرور'))} />
        <ErrorState
          title={tx(L('This reset link is not valid', 'رابط إعادة التعيين غير صالح'))}
          body={
            <span>
              {tx(
                L(
                  'Links expire after use or after a short time. Request a new one.',
                  'تنتهي صلاحية الروابط بعد استخدامها أو بعد وقت قصير. اطلب رابطًا جديدًا.',
                ),
              )}{' '}
              <Link to="/forgot-password" className="text-primary hover:underline">
                {tx(L('Request a new link', 'اطلب رابطًا جديدًا'))}
              </Link>
            </span>
          }
        />
      </>
    );
  }
  return (
    <>
      <AuthHeading title={tx(L('Choose a new password', 'اختر كلمة مرور جديدة'))} />
      <div className="space-y-5">
        <AuthBanner />
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const next: Record<string, string> = {};
            if (password.length < PROPOSED_PASSWORD_MIN)
              next.password = tx(
                L(
                  `Use at least ${PROPOSED_PASSWORD_MIN} characters.`,
                  `استخدم ${PROPOSED_PASSWORD_MIN} حرفًا على الأقل.`,
                ),
              );
            if (confirm !== password)
              next.confirm = tx(L('The passwords do not match.', 'كلمتا المرور غير متطابقتين.'));
            setErrors(next);
            setDone(Object.keys(next).length === 0);
          }}
        >
          <Field
            label={tx(L('New password', 'كلمة المرور الجديدة'))}
            required
            error={errors.password}
          >
            <PasswordInput
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field
            label={tx(L('Confirm password', 'تأكيد كلمة المرور'))}
            required
            error={errors.confirm}
          >
            <PasswordInput
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          {done && <NotConnectedNotice step={1} />}
          <Button type="submit" variant="primary" size="lg" className="w-full">
            {tx(L('Save new password', 'حفظ كلمة المرور الجديدة'))}
          </Button>
        </form>
        <p className="text-caption text-text-muted">
          {tx(
            L(
              'Saving signs you out of every other device.',
              'الحفظ يسجّل خروجك من كل الأجهزة الأخرى.',
            ),
          )}
        </p>
      </div>
    </>
  );
}

export function VerifyEmailPage() {
  const { tx } = useLocale();
  const unavailable = useUnavailable();
  return (
    <>
      <AuthHeading
        title={tx(L('Verify your email', 'تحقق من بريدك'))}
        body={tx(
          L(
            'We sent a link to confirm your address. It expires in 24 hours.',
            'أرسلنا رابطًا لتأكيد عنوانك. تنتهي صلاحيته خلال 24 ساعة.',
          ),
        )}
      />
      <div className="space-y-5">
        <AuthBanner />
        <Card className="flex items-start gap-3 p-5">
          <MailCheck className="mt-0.5 size-5 text-primary" aria-hidden="true" />
          <p className="text-body-sm text-text-muted">
            {tx(
              L(
                'Open the email on this device or any other. Didn’t get it? Check spam, or resend.',
                'افتح الرسالة على هذا الجهاز أو أي جهاز آخر. لم تصلك؟ تحقق من الرسائل غير المرغوبة أو أعد الإرسال.',
              ),
            )}
          </p>
        </Card>
        <Button className="w-full" disabledReason={unavailable(1)}>
          {tx(L('Resend email', 'إعادة إرسال البريد'))}
        </Button>
      </div>
    </>
  );
}

export function InvitePage() {
  const { token } = useParams();
  const { tx } = useLocale();
  const unavailable = useUnavailable();
  return (
    <>
      <AuthHeading
        title={tx(L('You’re invited', 'لقد تمت دعوتك'))}
        body={tx(
          L('Join the organization with the role below.', 'انضم إلى المؤسسة بالدور الموضح أدناه.'),
        )}
      />
      <div className="space-y-5">
        <AuthBanner />
        <Card>
          <CardBody className="space-y-4 pt-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary-soft-fg">
                <Building2 className="size-5" aria-hidden="true" />
              </span>
              <div className="flex-1">
                <p className="text-body font-semibold text-text">
                  {tx(L('Al-Shifa Pharmacies', 'صيدليات الشفاء'))}
                </p>
                <p className="text-caption text-text-muted">
                  {tx(L('Invited by Nour Hamdy', 'دعاك نور حمدي'))}
                </p>
              </div>
              <SampleTag />
            </div>
            <DescriptionList
              items={[
                { label: tx(L('Role', 'الدور')), value: tx(ROLE_LABELS.staff) },
                { label: tx(L('Expires', 'تنتهي')), value: tx(L('in 5 days', 'خلال 5 أيام')) },
              ]}
            />
            <p className="sr-only">{token}</p>
          </CardBody>
        </Card>
        <Button variant="primary" size="lg" className="w-full" disabledReason={unavailable(1)}>
          {tx(L('Accept invitation', 'قبول الدعوة'))}
        </Button>
        <p className="text-center text-caption text-text-muted">
          {tx(
            L(
              'Not expecting this? You can ignore it; the invitation expires on its own.',
              'لم تكن تتوقع هذه الدعوة؟ يمكنك تجاهلها؛ تنتهي صلاحيتها تلقائيًا.',
            ),
          )}
        </p>
      </div>
    </>
  );
}

/* ───────────────────────── Onboarding ───────────────────────── */

export function OnboardingPage() {
  const { tx } = useLocale();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [org, setOrg] = useState({ en: '', ar: '', country: 'EG' });
  const [industry, setIndustry] = useState<Industry['id'] | undefined>();
  const [branch, setBranch] = useState('');
  const [locations, setLocations] = useState<string[]>(['']);
  const [invites, setInvites] = useState<{ email: string; role: Role }[]>([
    { email: '', role: 'manager' },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const steps = [
    L('Organization', 'المؤسسة'),
    L('Industry', 'القطاع'),
    L('First branch', 'أول فرع'),
    L('Team', 'الفريق'),
  ].map((s) => tx(s));
  const chosen = INDUSTRIES.find((i) => i.id === industry);

  const validate = () => {
    const e: Record<string, string> = {};
    if (step === 0) {
      if (org.en.trim().length < 2)
        e.en = tx(L('Enter the English name.', 'أدخل الاسم بالإنجليزية.'));
      if (org.ar.trim().length < 2) e.ar = tx(L('Enter the Arabic name.', 'أدخل الاسم بالعربية.'));
    }
    if (step === 1 && !industry)
      e.industry = tx(L('Choose the industry closest to yours.', 'اختر القطاع الأقرب لقطاعك.'));
    if (step === 2) {
      if (branch.trim().length < 2) e.branch = tx(L('Name your first branch.', 'سمِّ فرعك الأول.'));
      if (!locations.some((l) => l.trim()))
        e.locations = tx(L('Add at least one location.', 'أضف موقعًا واحدًا على الأقل.'));
    }
    if (step === 3)
      invites.forEach(
        (i, idx) =>
          i.email &&
          !EMAIL.test(i.email.trim()) &&
          (e[`invite-${idx}`] = tx(
            L('Enter a valid email or leave it empty.', 'أدخل بريدًا صحيحًا أو اتركه فارغًا.'),
          )),
      );
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  return (
    <FocusShell
      title={tx(L('Set up your organization', 'إعداد مؤسستك'))}
      exitTo="/"
      exitLabel={tx(L('Leave setup', 'مغادرة الإعداد'))}
    >
      <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8">
        <Stepper steps={steps} current={step} />
        <AvailabilityBanner step={1}>
          {tx(
            L(
              'Setup validates every step. Creating the organization connects in Step 1; templates in Step 2; branches in Step 3.',
              'الإعداد يتحقق من كل خطوة. إنشاء المؤسسة يُربط في الخطوة 1، والقوالب في الخطوة 2، والفروع في الخطوة 3.',
            ),
          )}
        </AvailabilityBanner>
        <Card>
          <CardBody className="space-y-5 pt-6">
            <h2 className="text-h1 text-text">{steps[step]}</h2>
            {step === 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label={tx(L('Name (English)', 'الاسم (بالإنجليزية)'))}
                  required
                  error={errors.en}
                >
                  <TextInput
                    dir="ltr"
                    lang="en"
                    value={org.en}
                    onChange={(e) => setOrg({ ...org, en: e.target.value })}
                  />
                </Field>
                <Field
                  label={tx(L('Name (Arabic)', 'الاسم (بالعربية)'))}
                  required
                  error={errors.ar}
                >
                  <TextInput
                    dir="rtl"
                    lang="ar"
                    value={org.ar}
                    onChange={(e) => setOrg({ ...org, ar: e.target.value })}
                  />
                </Field>
                <Field
                  label={tx(L('Country', 'الدولة'))}
                  hint={tx(
                    L(
                      'Sets the default currency and time zone.',
                      'تحدد العملة والمنطقة الزمنية الافتراضيتين.',
                    ),
                  )}
                >
                  <NativeSelect
                    value={org.country}
                    onChange={(e) => setOrg({ ...org, country: e.target.value })}
                  >
                    <option value="EG">{tx(L('Egypt', 'مصر'))}</option>
                    <option value="SA">{tx(L('Saudi Arabia', 'السعودية'))}</option>
                    <option value="AE">{tx(L('United Arab Emirates', 'الإمارات'))}</option>
                  </NativeSelect>
                </Field>
              </div>
            )}
            {step === 1 && (
              <div className="space-y-4">
                <RadioCards
                  label={tx(L('Industry', 'القطاع'))}
                  value={industry}
                  onValueChange={setIndustry}
                  columns={2}
                  options={INDUSTRIES.map((i) => ({
                    value: i.id,
                    title: tx(i.name),
                    description: tx(i.short),
                    icon: i.icon,
                  }))}
                />
                {errors.industry && <p className="text-caption text-danger">{errors.industry}</p>}
                {chosen && (
                  <Card className="bg-surface-sunken p-4">
                    <p className="text-body-sm font-medium text-text">
                      {tx(L('This template adds', 'يضيف هذا القالب'))}
                    </p>
                    <p className="mt-1 text-body-sm text-text-muted">
                      {chosen.fields.map((f) => tx(f)).join(' · ')}
                    </p>
                    <p className="mt-1 text-caption text-text-subtle">
                      {tx(chosen.tracking)} · {tx(chosen.units)}
                    </p>
                  </Card>
                )}
              </div>
            )}
            {step === 2 && (
              <div className="space-y-4">
                <Field label={tx(L('Branch name', 'اسم الفرع'))} required error={errors.branch}>
                  <TextInput
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder={tx(
                      L('e.g. Main branch — Nasr City', 'مثال: الفرع الرئيسي — مدينة نصر'),
                    )}
                  />
                </Field>
                <fieldset className="space-y-2">
                  <legend className="mb-1.5 text-body-sm font-medium text-text">
                    {tx(L('Locations inside it', 'المواقع داخله'))}
                  </legend>
                  {locations.map((l, i) => (
                    <div key={i} className="flex gap-2">
                      <TextInput
                        aria-label={`${tx(L('Location', 'الموقع'))} ${i + 1}`}
                        value={l}
                        onChange={(e) =>
                          setLocations((ls) => ls.map((x, j) => (j === i ? e.target.value : x)))
                        }
                        placeholder={tx(L('e.g. Shelf A1, Cold fridge', 'مثال: الرف أ1، الثلاجة'))}
                      />
                      <IconButton
                        icon={Trash2}
                        label={tx(L('Remove location', 'إزالة الموقع'))}
                        disabled={locations.length === 1}
                        onClick={() => setLocations((ls) => ls.filter((_, j) => j !== i))}
                      />
                    </div>
                  ))}
                  {errors.locations && (
                    <p className="text-caption text-danger">{errors.locations}</p>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Plus}
                    onClick={() => setLocations((ls) => [...ls, ''])}
                  >
                    {tx(L('Add location', 'إضافة موقع'))}
                  </Button>
                </fieldset>
              </div>
            )}
            {step === 3 && (
              <fieldset className="space-y-3">
                <legend className="mb-1.5 text-body-sm text-text-muted">
                  {tx(
                    L(
                      'Optional — you can invite people later from Administration.',
                      'اختياري — يمكنك دعوة الأشخاص لاحقًا من الإدارة.',
                    ),
                  )}
                </legend>
                {invites.map((inv, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-[1fr_12rem_auto]">
                    <Field
                      label={`${tx(L('Email', 'البريد'))} ${i + 1}`}
                      labelHidden
                      error={errors[`invite-${i}`]}
                    >
                      <TextInput
                        type="email"
                        dir="ltr"
                        placeholder="name@example.org"
                        value={inv.email}
                        onChange={(e) =>
                          setInvites((xs) =>
                            xs.map((x, j) => (j === i ? { ...x, email: e.target.value } : x)),
                          )
                        }
                      />
                    </Field>
                    <NativeSelect
                      aria-label={`${tx(L('Role', 'الدور'))} ${i + 1}`}
                      value={inv.role}
                      onChange={(e) =>
                        setInvites((xs) =>
                          xs.map((x, j) => (j === i ? { ...x, role: e.target.value as Role } : x)),
                        )
                      }
                    >
                      {ROLES.filter((r) => r !== 'owner').map((r) => (
                        <option key={r} value={r}>
                          {tx(ROLE_LABELS[r])}
                        </option>
                      ))}
                    </NativeSelect>
                    <IconButton
                      icon={Trash2}
                      label={tx(L('Remove', 'إزالة'))}
                      disabled={invites.length === 1}
                      onClick={() => setInvites((xs) => xs.filter((_, j) => j !== i))}
                    />
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Plus}
                  onClick={() => setInvites((xs) => [...xs, { email: '', role: 'staff' }])}
                >
                  {tx(L('Add another', 'إضافة آخر'))}
                </Button>
              </fieldset>
            )}
            {finished && <NotConnectedNotice step={1} />}
          </CardBody>
          <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
            <Button
              variant="ghost"
              icon={ArrowLeft}
              directionalIcon
              disabled={step === 0}
              onClick={() => setStep((s) => s - 1)}
            >
              {tx(L('Back', 'السابق'))}
            </Button>
            {step < 3 ? (
              <Button
                variant="primary"
                iconEnd={ArrowRight}
                directionalIcon
                onClick={() => validate() && setStep((s) => s + 1)}
              >
                {tx(L('Continue', 'متابعة'))}
              </Button>
            ) : finished ? (
              <Button
                variant="primary"
                iconEnd={ArrowRight}
                directionalIcon
                onClick={() => void navigate('/app')}
              >
                {tx(L('Open workspace preview', 'فتح معاينة مساحة العمل'))}
              </Button>
            ) : (
              <Button variant="primary" onClick={() => validate() && setFinished(true)}>
                {tx(L('Finish setup', 'إنهاء الإعداد'))}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </FocusShell>
  );
}
