import { useState } from 'react';
import { NavLink } from 'react-router';
import { KeyRound, LogOut, Monitor, ShieldCheck, Smartphone, UserRound } from 'lucide-react';
import { ROLE_LABELS, useAccess } from '../../app/access';
import { cn } from '../../lib/cn';
import { L, useLocale } from '../../lib/locale';
import { ShellSection } from '../../shells/parts';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeSwitcher } from '../../components/ThemeSwitcher';
import { Button } from '../../ui/Button';
import { Card, CardBody, CardHeader, DescriptionList } from '../../ui/display';
import {
  AvailabilityBanner,
  EmptyState,
  NotConnectedNotice,
  PageHeader,
  useUnavailable,
} from '../../ui/feedback';
import { Field, NativeSelect, TextInput } from '../../ui/form';

type Section = 'profile' | 'security' | 'preferences';

const SECTIONS: { id: Section; to: string; label: ReturnType<typeof L>; icon: typeof UserRound }[] =
  [
    { id: 'profile', to: '/app/account', label: L('Profile', 'الملف الشخصي'), icon: UserRound },
    {
      id: 'security',
      to: '/app/account/security',
      label: L('Security', 'الأمان'),
      icon: ShieldCheck,
    },
    {
      id: 'preferences',
      to: '/app/account/preferences',
      label: L('Preferences', 'التفضيلات'),
      icon: Monitor,
    },
  ];

/** Personal account: belongs to the person, not the organization (UI_UX_BLUEPRINT §6, Account). */
export function AccountPage({ section }: { section: Section }) {
  const { tx } = useLocale();
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          title={tx(L('Your account', 'حسابك'))}
          description={tx(
            L(
              'Settings that follow you across every organization you belong to.',
              'إعدادات ترافقك في كل مؤسسة تنتمي إليها.',
            ),
          )}
          status="preview"
        />
        <AvailabilityBanner step={1}>
          {tx(
            L(
              'Sign-in, sessions and profile storage arrive with authentication (Step 1). Language and theme already work and are saved on this device.',
              'تسجيل الدخول والجلسات وحفظ الملف تأتي مع المصادقة (الخطوة 1). اللغة والمظهر يعملان بالفعل ويُحفظان على هذا الجهاز.',
            ),
          )}
        </AvailabilityBanner>
        <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label={tx(L('Account sections', 'أقسام الحساب'))}>
            <ul className="flex gap-1 overflow-x-auto lg:flex-col">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <NavLink
                    to={s.to}
                    end
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-body-sm',
                        isActive
                          ? 'bg-surface-selected font-medium text-text'
                          : 'text-text-muted hover:bg-surface-hover hover:text-text',
                      )
                    }
                  >
                    <s.icon className="size-4" aria-hidden="true" />
                    {tx(s.label)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0 space-y-6">
            {section === 'profile' && <ProfileSection />}
            {section === 'security' && <SecuritySection />}
            {section === 'preferences' && <PreferencesSection />}
          </div>
        </div>
      </div>
    </ShellSection>
  );
}

function ProfileSection() {
  const { tx } = useLocale();
  const { role } = useAccess();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  return (
    <>
      <Card>
        <CardHeader title={tx(L('Profile', 'الملف الشخصي'))} />
        <CardBody>
          <form
            className="max-w-lg space-y-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const ok = name.trim().length >= 2;
              setError(
                ok
                  ? ''
                  : tx(
                      L('Enter your name (at least 2 characters).', 'أدخل اسمك (حرفان على الأقل).'),
                    ),
              );
              setSaved(ok);
            }}
          >
            <Field label={tx(L('Full name', 'الاسم الكامل'))} required error={error}>
              <TextInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </Field>
            <Field
              label={tx(L('Email', 'البريد الإلكتروني'))}
              hint={tx(
                L(
                  'Changing your email requires re-verification.',
                  'تغيير البريد يتطلب إعادة التحقق.',
                ),
              )}
            >
              <TextInput
                type="email"
                dir="ltr"
                disabled
                placeholder={tx(L('Available after sign-in', 'متاح بعد تسجيل الدخول'))}
              />
            </Field>
            {saved && <NotConnectedNotice step={1} />}
            <Button type="submit" variant="primary">
              {tx(L('Save profile', 'حفظ الملف'))}
            </Button>
          </form>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={tx(L('Your organizations', 'مؤسساتك'))} />
        <CardBody>
          <DescriptionList
            items={[
              {
                label: tx(L('Role being previewed', 'الدور المعروض')),
                value: tx(ROLE_LABELS[role]),
              },
            ]}
          />
        </CardBody>
      </Card>
    </>
  );
}

function SecuritySection() {
  const { tx } = useLocale();
  const unavailable = useUnavailable();
  return (
    <>
      <Card>
        <CardHeader
          title={tx(L('Password', 'كلمة المرور'))}
          description={tx(
            L(
              'Use a long passphrase you do not use anywhere else.',
              'استخدم عبارة مرور طويلة لا تستخدمها في أي مكان آخر.',
            ),
          )}
          actions={
            <Button size="sm" icon={KeyRound} disabledReason={unavailable(1)}>
              {tx(L('Change password', 'تغيير كلمة المرور'))}
            </Button>
          }
        />
      </Card>
      <Card>
        <CardHeader
          title={tx(L('Two-step verification', 'التحقق بخطوتين'))}
          description={tx(
            L(
              'Adds a code from an authenticator app when you sign in.',
              'يضيف رمزًا من تطبيق المصادقة عند تسجيل الدخول.',
            ),
          )}
          actions={
            <Button
              size="sm"
              icon={Smartphone}
              disabledReason={tx(
                L(
                  'Planned — not yet scheduled in the roadmap',
                  'مخطط — غير مجدول بعد في خارطة الطريق',
                ),
              )}
            >
              {tx(L('Set up', 'إعداد'))}
            </Button>
          }
        />
      </Card>
      <Card>
        <CardHeader
          title={tx(L('Active sessions', 'الجلسات النشطة'))}
          actions={
            <Button size="sm" variant="danger-soft" icon={LogOut} disabledReason={unavailable(1)}>
              {tx(L('Sign out other sessions', 'تسجيل الخروج من الجلسات الأخرى'))}
            </Button>
          }
        />
        <EmptyState
          compact
          framed={false}
          icon={Monitor}
          title={tx(L('No sessions to show', 'لا توجد جلسات لعرضها'))}
          body={tx(
            L(
              'Real device sessions appear here once sign-in exists.',
              'تظهر جلسات الأجهزة الحقيقية هنا بعد توفر تسجيل الدخول.',
            ),
          )}
        />
      </Card>
    </>
  );
}

function PreferencesSection() {
  const { tx } = useLocale();
  return (
    <Card>
      <CardHeader
        title={tx(L('Display', 'العرض'))}
        description={tx(
          L(
            'Saved on this device now; synced to your account after Step 1.',
            'تُحفظ على هذا الجهاز الآن؛ وتُزامن مع حسابك بعد الخطوة 1.',
          ),
        )}
      />
      <CardBody className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-body-sm font-medium text-text">{tx(L('Language', 'اللغة'))}</p>
            <p className="text-caption text-text-muted">
              {tx(
                L('Arabic uses right-to-left layout.', 'العربية تستخدم تخطيطًا من اليمين لليسار.'),
              )}
            </p>
          </div>
          <LanguageSwitcher />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-body-sm font-medium text-text">{tx(L('Theme', 'المظهر'))}</p>
          <ThemeSwitcher />
        </div>
        <Field
          label={tx(L('Number format', 'تنسيق الأرقام'))}
          hint={tx(
            L(
              'Western digits are used in both languages for scanning accuracy.',
              'تُستخدم الأرقام الغربية في اللغتين لدقة المسح.',
            ),
          )}
        >
          <NativeSelect disabled defaultValue="latn" className="sm:w-64">
            <option value="latn">0123456789</option>
          </NativeSelect>
        </Field>
      </CardBody>
    </Card>
  );
}
