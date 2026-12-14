import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ShieldCheck,
  Settings,
  Layers,
  ShoppingBag,
  CreditCard,
  FileEdit,
  FileText,
  ListOrdered,
  Plus,
  Trash2,
  Check,
  RotateCcw,
  TrendingUp,
  Activity,
  Edit3,
  Save,
  Star,
  RefreshCw,
  Link2,
  BarChart3,
  Users,
  Clock,
  ArrowRightLeft,
  ClipboardCheck,
  HeartHandshake,
  Globe,
  Download,
  Search,
  Tags,
} from 'lucide-react';
import {
  EstateService,
  GroceryProduct,
  ServiceDepartment,
  GroceryCategory,
  Language,
  CurrencyCode,
  BRAND_IMAGES,
  SERVICE_DEPT_FA,
  GROCERY_CAT_FA,
  formatPrice,
} from '../data/catalogData';
import {
  RegisteredFamilyUser,
  BackdoorOrderRecord,
} from './AuthProfileModal';
import { supabase } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';
import { AdminPricingSection } from './AdminPricingSection';
import { AdminProductsSection } from './AdminProductsSection';
import { AdminContentSection } from './AdminContentSection';
import { AdminListsSection } from './AdminListsSection';
import { AdminTeamSection } from './AdminTeamSection';
import { AdminOrdersSection } from './AdminOrdersSection';
import { AdminCrmSection } from './AdminCrmSection';
import { AdminReportsQaSection } from './AdminReportsQaSection';
import { AdminCompanionsSection } from './AdminCompanionsSection';
import { AdminConciergeInboxSection } from './AdminConciergeInboxSection';

export interface PaymentGatewayConfig {
  id: 'gateway-intl-card' | 'gateway-shetab-irr' | 'gateway-crypto-transfer';
  code: string;
  nameFa: string;
  nameEn: string;
  subtitleFa: string;
  subtitleEn: string;
  badgeFa: string;
  badgeEn: string;
  supportedCurrencies: CurrencyCode[];
  merchantIdOrEndpoint: string;
  enabled: boolean;
  instructionsFa: string;
  instructionsEn: string;
}

export interface SiteContentConfig {
  brandNameFa: string;
  brandNameEn: string;
  brandMottoFa: string;
  brandMottoEn: string;
  operationalCityNoteFa: string;
  operationalCityNoteEn: string;
  heroTitleFa: string;
  heroHighlightFa: string;
  heroTitleEn: string;
  heroHighlightEn: string;
  heroSubtitleFa: string;
  heroSubtitleEn: string;
}

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currency: CurrencyCode;
  services: EstateService[];
  onUpdateServices: (services: EstateService[]) => void;
  products: GroceryProduct[];
  onUpdateProducts: (products: GroceryProduct[]) => void;
  paymentGateways: PaymentGatewayConfig[];
  onUpdatePaymentGateways: (gateways: PaymentGatewayConfig[]) => void;
  siteConfig: SiteContentConfig;
  onUpdateSiteConfig: (config: SiteContentConfig) => void;
  onResetAllToDefaults: () => void;
  registeredUsers?: RegisteredFamilyUser[];
  onUpdateRegisteredUser?: (updated: RegisteredFamilyUser) => void;
  backdoorOrders?: BackdoorOrderRecord[];
  onUpdateBackdoorOrder?: (updated: BackdoorOrderRecord) => void;
}

type AdminTab =
  | 'localization'
  | 'analytics'
  | 'live-ops'
  | 'crm'
  | 'reports-qa'
  | 'companions'
  | 'users'
  | 'services'
  | 'pricing'
  | 'content'
  | 'lists'
  | 'team'
  | 'products'
  | 'gateways'
  | 'pages';

/**
 * Admin → Operations overview. Real counts only, read live from
 * Supabase (orders, leads, concierge messages, reports). The old
 * analytics tab showed invented revenue/growth figures — removed
 * 2026-12-14 at Ashkan's review; nothing here is estimated.
 */
const AdminOverviewSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const isFa = lang === 'fa';
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const tables: [string, string][] = [
        ['newRequests', 'orders'],
        ['leads', 'leads'],
        ['unreadMessages', 'concierge_messages'],
        ['reportsAwaitingQa', 'reports'],
      ];
      const out: Record<string, number | null> = {};
      for (const [key, table] of tables) {
        let q = supabase.from(table).select('id', { count: 'exact', head: true });
        if (key === 'newRequests') q = q.eq('status', 'request');
        if (key === 'unreadMessages') q = q.eq('status', 'unread');
        if (key === 'reportsAwaitingQa') q = q.eq('status', 'submitted');
        const { count, error } = await q;
        out[key] = error ? null : count ?? 0;
        if (error) setFailed(true);
      }
      if (!cancelled) setCounts(out);
    })();
    return () => { cancelled = true; };
  }, []);
  const cards: [string, string, string][] = [
    ['newRequests', 'درخواست‌های جدید در انتظار بررسی', 'New requests awaiting review'],
    ['leads', 'سرنخ‌های CRM', 'CRM leads'],
    ['unreadMessages', 'پیام‌های خوانده‌نشده میز هماهنگی', 'Unread concierge messages'],
    ['reportsAwaitingQa', 'گزارش‌های در انتظار بررسی کیفیت', 'Reports awaiting QA'],
  ];
  return (
    <div className="space-y-4">
      <p className="text-xs text-[var(--asa-muted)]">
        {isFa
          ? 'عددهای واقعی و زنده از پایگاه داده؛ هیچ برآورد یا عدد ساختگی در این بخش نیست. جزئیات هر مورد در زبانه خودش است.'
          : 'Real, live counts from the database — no estimates or invented figures. Details live in each tab.'}
      </p>
      {failed && (
        <p className="text-xs text-[#C85A5A]">
          {isFa ? 'خواندن برخی شمارش‌ها ناموفق بود؛ دسترسی مدیر را بررسی کنید.' : 'Some counts could not be read; check admin access.'}
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(([key, fa, en]) => (
          <div key={key} className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-4">
            <span className="text-xs text-[var(--asa-muted)] block mb-1">{isFa ? fa : en}</span>
            <span className="font-mono text-2xl text-[var(--asa-gold)] font-bold block">
              {counts[key] === undefined ? '…' : counts[key] === null ? '—' : counts[key]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Admin → Customer profiles. Real rows from public.profiles
 * (staff-read RLS). Read-only here; role changes are deliberately
 * not offered in the UI — they are done in the Supabase dashboard.
 */
const AdminUsersSection: React.FC<{ lang: Language }> = ({ lang }) => {
  const isFa = lang === 'fa';
  const [rows, setRows] = useState<Record<string, string | null>[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, role, full_name, email, whatsapp, country_of_residence, created_at')
        .order('created_at', { ascending: false });
      if (cancelled) return;
      if (error) setFailed(true);
      else setRows(data ?? []);
    })();
    return () => { cancelled = true; };
  }, []);
  if (failed)
    return <p className="text-xs text-[#C85A5A]">{isFa ? 'خواندن پروفایل‌ها ناموفق بود.' : 'Could not read profiles.'}</p>;
  if (rows === null)
    return <p className="text-xs text-[var(--asa-muted)]">{isFa ? 'در حال بارگذاری…' : 'Loading…'}</p>;
  if (rows.length === 0)
    return (
      <p className="text-xs text-[var(--asa-muted)]">
        {isFa
          ? 'هنوز هیچ حساب کاربری ثبت نشده است. اولین حساب، حساب مدیر است که با ثبت‌نام و تعیین نقش مدیر در داشبورد Supabase ساخته می‌شود.'
          : 'No user accounts yet. The first account is the admin account, created by signing up and setting the admin role in the Supabase dashboard.'}
      </p>
    );
  return (
    <div className="space-y-3">
      {rows.map((u) => (
        <div key={u.id ?? ''} className="bg-[var(--asa-surface)] border border-white/15 p-4 text-xs flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-serif text-base text-[var(--asa-ink)] font-semibold block">{u.full_name || '—'}</span>
            <span className="font-mono text-[var(--asa-gold)]">{u.email || ''} · {u.whatsapp || ''} · {u.country_of_residence || ''}</span>
          </div>
          <span className="px-3 py-1 bg-[var(--asa-gold)]/20 border border-[var(--asa-gold)] text-[var(--asa-gold)] font-semibold">{u.role}</span>
        </div>
      ))}
    </div>
  );
};

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  isOpen,
  onClose,
  lang,
  services,
  onUpdateServices,
  products,
  onUpdateProducts,
  paymentGateways,
  onUpdatePaymentGateways,
  siteConfig,
  onUpdateSiteConfig,
  onResetAllToDefaults,
  registeredUsers = [],
  onUpdateRegisteredUser,
  backdoorOrders = [],
  onUpdateBackdoorOrder,
}) => {
  const {
    t,
    flatEntries,
    updateTranslationKey,
    resetDictionariesToDefault,
    exportActiveLocaleJson,
  } = useLocalization();
  const isFa = lang === 'fa';
  const [activeTab, setActiveTab] = useState<AdminTab>('live-ops');
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [i18nSearchQuery, setI18nSearchQuery] = useState<string>('');

  // Service editing / adding state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [newServiceTitleFa, setNewServiceTitleFa] = useState('');
  const [newServiceTitleEn, setNewServiceTitleEn] = useState('');
  const [newServiceDept, setNewServiceDept] = useState<Exclude<ServiceDepartment, 'All Divisions'>>('Asa Hamrah');
  const [newServicePrice, setNewServicePrice] = useState('35');
  const [newServiceDescFa, setNewServiceDescFa] = useState('');

  // Product adding state
  const [newProdNameFa, setNewProdNameFa] = useState('');
  const [newProdNameEn, setNewProdNameEn] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<Exclude<GroceryCategory, 'All Provisions'>>('Asa Khoraak Prepared Meals');
  const [newProdPrice, setNewProdPrice] = useState('12');
  const [newProdUnitFa, setNewProdUnitFa] = useState('بسته ۱ کیلوگرمی');

  const triggerSavedToast = (msgFa: string, msgEn: string) => {
    setSavedToast(isFa ? msgFa : msgEn);
    setTimeout(() => setSavedToast(null), 2600);
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceTitleFa.trim() && !newServiceTitleEn.trim()) return;

    const created: EstateService = {
      id: `asa-custom-${Date.now()}`,
      indexNumber: String(services.length + 1).padStart(2, '0'),
      title: newServiceTitleEn.trim() || newServiceTitleFa.trim(),
      titleFa: newServiceTitleFa.trim() || newServiceTitleEn.trim(),
      department: newServiceDept,
      departmentFa: SERVICE_DEPT_FA[newServiceDept] || 'آسا همراه',
      shortDescription:
        newServiceDescFa.trim() ||
        'Dedicated Asa non-clinical family support with store-receipt transparency and Family Update.',
      shortDescriptionFa:
        newServiceDescFa.trim() ||
        'خدمت اختصاصی آسا با رعایت کامل استانداردهای آسایش، سهولت و آرامش و ارسال گزارش مستند خانواده.',
      fullProtocol:
        'Executed by vetted Asa specialists with transparent billing and post-visit Family Update.',
      fullProtocolFa:
        'توسط همراهان احراز هویت‌شده آسا با شفافیت مالی و ارسال گزارش واقعی خانواده انجام می‌شود.',
      deliverables: [
        'Dedicated Asa specialist coordination',
        'Consented Factual Family Update upon completion',
      ],
      deliverablesFa: [
        'هماهنگی و اجرای اختصاصی توسط همراه امین آسا',
        'ارسال گزارش واقعی خانواده به همراه مستندات و فاکتور رسمی',
      ],
      exclusions: ['Clinical or emergency medical intervention'],
      exclusionsFa: ['هرگونه مداخله درمانی یا بالینی پزشکی'],
      executionSteps: ['1. Schedule slot', '2. Vetted execution', '3. Family Update sent'],
      executionStepsFa: ['۱. ثبت و هماهنگی تلفنی', '۲. اجرای محترمانه خدمت', '۳. ارسال گزارش خانواده'],
      specialistTeam: 'Asa Dedicated Steward',
      specialistTeamFa: 'همراه اختصاصی آسا',
      materialsUsed: 'Official ID Badge · Family Update Dossier',
      materialsUsedFa: 'کارت شناسایی رسمی · فرم گزارش خانواده',
      duration: '2–3 Hours',
      durationFa: 'بازه ۲ تا ۳ ساعته',
      leadTime: '24h Notice',
      leadTimeFa: 'هماهنگی از ۲۴ ساعت قبل',
      price: Math.max(0, Number(newServicePrice) || 35),
      billingUnit: 'service fee (+ pass-through store receipt)',
      billingUnitFa: 'کارمزد خدمت (+ فاکتور رسمی خرید)',
      image: BRAND_IMAGES.serviceConcierge,
      featuredMetric: 'Custom Asa Service · Verified Stewardship',
      featuredMetricFa: 'سرویس اختصاصی آسا · آسایش، سهولت، آرامش',
    };

    onUpdateServices([created, ...services]);
    setNewServiceTitleFa('');
    setNewServiceTitleEn('');
    setNewServiceDescFa('');
    triggerSavedToast('خدمت جدید با موفقیت به سایت اضافه شد.', 'New service added to live catalog.');
  };

  const handleDeleteService = (id: string) => {
    onUpdateServices(services.filter((s) => s.id !== id));
    triggerSavedToast('خدمت انتخاب‌شده حذف گردید.', 'Service removed from catalog.');
  };

  const handleUpdateServiceField = (
    id: string,
    field: keyof EstateService,
    value: string | number | boolean
  ) => {
    onUpdateServices(
      services.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdNameFa.trim() && !newProdNameEn.trim()) return;

    const createdProd: GroceryProduct = {
      id: `prd-custom-${Date.now()}`,
      name: newProdNameEn.trim() || newProdNameFa.trim(),
      nameFa: newProdNameFa.trim() || newProdNameEn.trim(),
      category: newProdCategory,
      categoryFa: GROCERY_CAT_FA[newProdCategory] || 'سوپرمارکت خانواده',
      origin: 'Bought by ASA at the Market',
      originFa: 'خرید توسط آسا از بازار',
      unitSize: newProdUnitFa.trim() || '1 Pack',
      unitSizeFa: newProdUnitFa.trim() || '۱ بسته استاندارد',
      price: Math.max(0.5, Number(newProdPrice) || 10),
      shortDescription: 'Hand-selected Grade-A family provision at exact store receipt price.',
      shortDescriptionFa: 'کالای درجه یک دست‌چین‌شده برای منزل والدین به قیمت خالص فاکتور فروشگاه.',
      provenanceNote: 'Audited for freshness and latest production date.',
      provenanceNoteFa: 'کنترل کیفیت و تاریخ تولید روز توسط همراه خرید آسا.',
      dietaryMeta: 'Grade-A · 0% Markup',
      dietaryMetaFa: 'درجه یک · ۰٪ سود پنهان',
      harvestAvailability: 'Available Daily',
      harvestAvailabilityFa: 'موجود در تامین روزانه',
      image: BRAND_IMAGES.marketHarvest,
    };

    onUpdateProducts([createdProd, ...products]);
    setNewProdNameFa('');
    setNewProdNameEn('');
    triggerSavedToast('کالای جدید به سوپرمارکت اضافه شد.', 'New product added to Supermarket.');
  };

  const handleDeleteProduct = (id: string) => {
    onUpdateProducts(products.filter((p) => p.id !== id));
    triggerSavedToast('کالا از سوپرمارکت حذف شد.', 'Product removed from Supermarket.');
  };

  const handleUpdateProductPrice = (id: string, newPrice: number) => {
    onUpdateProducts(
      products.map((p) =>
        p.id === id ? { ...p, price: Math.max(0.5, newPrice) } : p
      )
    );
  };

  const handleUpdateGateway = (
    id: PaymentGatewayConfig['id'],
    patch: Partial<PaymentGatewayConfig>
  ) => {
    onUpdatePaymentGateways(
      paymentGateways.map((gw) => (gw.id === id ? { ...gw, ...patch } : gw))
    );
    triggerSavedToast('تنظیمات درگاه پرداخت بروزرسانی شد.', 'Payment gateway updated.');
  };

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badgeCount?: number;
  }[] = [
    {
      id: 'analytics',
      label: t('admin.tabs.analytics'),
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'live-ops',
      label: t('admin.tabs.orders'),
      icon: <ArrowRightLeft className="w-4 h-4" />,
    },
    {
      id: 'crm',
      label: t('admin.tabs.crm'),
      icon: <TrendingUp className="w-4 h-4" />,
    },
    {
      id: 'reports-qa',
      label: t('admin.tabs.reportsQa'),
      icon: <ClipboardCheck className="w-4 h-4" />,
    },
    {
      id: 'companions',
      label: t('admin.tabs.companions'),
      icon: <HeartHandshake className="w-4 h-4" />,
    },
    {
      id: 'users',
      label: t('admin.tabs.customerProfiles', { count: registeredUsers.length }),
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'services',
      label: t('admin.tabs.services', { count: services.length }),
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'pricing',
      label: t('admin.tabs.pricing'),
      icon: <Tags className="w-4 h-4" />,
    },
    {
      id: 'content',
      label: t('admin.tabs.content'),
      icon: <FileText className="w-4 h-4" />,
    },
    {
      id: 'lists',
      label: t('admin.tabs.lists'),
      icon: <ListOrdered className="w-4 h-4" />,
    },
    {
      id: 'team',
      label: t('admin.tabs.team'),
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'products',
      label: t('admin.tabs.products', { count: products.length }),
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      id: 'gateways',
      label: t('admin.tabs.gateways'),
      icon: <CreditCard className="w-4 h-4" />,
    },
    {
      id: 'pages',
      label: t('admin.tabs.siteSettings'),
      icon: <FileEdit className="w-4 h-4" />,
    },
    {
      id: 'localization',
      label: t('admin.tabs.localization'),
      icon: <Globe className="w-4 h-4" />,
    },
  ];

  const filteredI18nEntries = flatEntries.filter((entry) => {
    const q = i18nSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.keyPath.toLowerCase().includes(q) ||
      entry.faValue.toLowerCase().includes(q) ||
      entry.enValue.toLowerCase().includes(q)
    );
  });


  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[var(--asa-surface-2)] border-2 border-[var(--asa-gold)]/60 max-w-6xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-[0_35px_100px_rgba(0,0,0,0.95)]"
          >
            {/* Top Header */}
            <div className="p-4 sm:p-6 bg-[var(--asa-surface)] border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[var(--asa-gold)] font-semibold mb-1">
                  <Settings className="w-4 h-4" />
                  <span>{t('admin.badge')}</span>
                </div>
                <h2 className="font-serif text-xl sm:text-3xl text-[var(--asa-ink)]">
                  {t('admin.title')}
                </h2>
              </div>

              <div className="flex items-center gap-2.5 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllToDefaults();
                    resetDictionariesToDefault();
                    triggerSavedToast(
                      'تمامی تنظیمات و دیکشنری ترجمه به حالت پیش‌فرض بازگردانی شد.',
                      'Reset all settings and translation dictionaries to defaults.'
                    );
                  }}
                  className="px-3 py-2 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-muted)] hover:text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
                  <span>{t('admin.resetDefaults')}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Admin Panel"
                  className="w-9 h-9 bg-[var(--asa-bg)] border border-white/15 flex items-center justify-center text-[var(--asa-muted)] hover:text-[var(--asa-ink)] hover:border-[var(--asa-gold)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="bg-[var(--asa-bg)] border-b border-white/10 px-4 sm:px-6 py-2.5 flex flex-wrap gap-1.5 shrink-0">
              {tabs.map((tabItem) => {
                const active = activeTab === tabItem.id;
                return (
                  <button
                    key={tabItem.id}
                    type="button"
                    onClick={() => setActiveTab(tabItem.id)}
                    className={`px-3 py-2 text-xs font-medium flex items-center gap-1.5 border transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)] border-[var(--asa-gold)] font-semibold shadow-sm'
                        : 'bg-[var(--asa-surface)] text-[var(--asa-muted)] border-white/10 hover:text-[var(--asa-ink)] hover:border-[var(--asa-gold)]/45'
                    }`}
                  >
                    {tabItem.icon}
                    <span>{tabItem.label}</span>
                    {tabItem.badgeCount && tabItem.badgeCount > 0 ? (
                      <span
                        className={`px-1.5 py-0.2 text-[10px] font-mono font-bold ${
                          active
                            ? 'bg-[var(--asa-bg)] text-[var(--asa-gold)]'
                            : 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)]'
                        }`}
                      >
                        {tabItem.badgeCount}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              {savedToast && (
                <div className="ms-auto inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--asa-green-deep)]/40 border border-[var(--asa-green-mid)] text-xs text-[var(--asa-ink)]">
                  <Check className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
                  <span>{savedToast}</span>
                </div>
              )}
            </div>

            {/* Scrollable Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* TAB 1: RECHARTS SALES ANALYTICS */}
              {activeTab === 'analytics' && <AdminOverviewSection lang={lang} />}

              {activeTab === 'live-ops' && (
                <div className="space-y-6">
                  {/* Live orders board (Phase A — Supabase public.orders) */}
                  <AdminOrdersSection lang={lang} />

                  {/* Concierge inbox — real rows from public.concierge_messages */}
                  <AdminConciergeInboxSection lang={lang} />
                </div>
              )}

              {/* TAB: CRM PIPELINE (Phase A — Supabase public.leads) */}
              {activeTab === 'crm' && <AdminCrmSection lang={lang} />}

              {/* TAB: VISIT REPORTS QA (Phase 4 — Supabase public.reports) */}
              {activeTab === 'reports-qa' && (
                <AdminReportsQaSection lang={lang} />
              )}

              {/* TAB: COMPANIONS ROSTER (Phase 4 — Supabase public.companions) */}
              {activeTab === 'companions' && (
                <AdminCompanionsSection lang={lang} />
              )}

              {/* TAB 3: CUSTOMER PROFILES & PARENT CARE DOSSIERS MANAGEMENT */}
              {activeTab === 'users' && <AdminUsersSection lang={lang} />}

              {activeTab === 'services' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddService}
                    className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 space-y-4"
                  >
                    <h3 className="font-serif text-lg text-[var(--asa-gold)] flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      <span>
                        {isFa
                          ? 'افزودن خدمت جدید به فهرست خدمات آسا'
                          : 'Add New Service to Asa Directory'}
                      </span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={newServiceTitleFa}
                        onChange={(e) => setNewServiceTitleFa(e.target.value)}
                        placeholder={isFa ? 'عنوان خدمت (فارسی)...' : 'Service Title (Farsi)...'}
                        className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                      />
                      <input
                        type="text"
                        value={newServiceTitleEn}
                        onChange={(e) => setNewServiceTitleEn(e.target.value)}
                        placeholder={
                          isFa ? 'عنوان انگلیسی (اختیاری)...' : 'Service Title (English)...'
                        }
                        className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                      />
                      <select
                        value={newServiceDept}
                        onChange={(e) =>
                          setNewServiceDept(
                            e.target.value as Exclude<ServiceDepartment, 'All Divisions'>
                          )
                        }
                        className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                      >
                        <option value="Asa Hamrah">آسا همراه (Asa Hamrah)</option>
                        <option value="Asa Khoraak">آسا خوراک (Asa Khoraak)</option>
                        <option value="Asa Pezeshk">آسا سلامت (Asa Salamat)</option>
                      </select>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={newServicePrice}
                          onChange={(e) => setNewServicePrice(e.target.value)}
                          placeholder="Price (USD)"
                          className="w-28 bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] font-mono outline-none"
                        />
                        <button
                          type="submit"
                          className="flex-1 py-2 px-3 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isFa ? 'افزودن خدمت' : 'Add'}</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {services.map((srv) => {
                      const isEditing = editingServiceId === srv.id;
                      return (
                        <div
                          key={srv.id}
                          className="bg-[var(--asa-surface)] border border-white/10 p-4 flex flex-col gap-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <span className="text-[10px] uppercase tracking-wider text-[var(--asa-gold)] block">
                                {isFa ? SERVICE_DEPT_FA[srv.department] : srv.department}
                              </span>
                              <p className="font-serif text-base text-[var(--asa-ink)] truncate">
                                {isFa ? srv.titleFa : srv.title}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="flex items-center gap-1 bg-[var(--asa-bg)] border border-white/15 px-2.5 py-1">
                                <span className="text-[10px] text-[var(--asa-muted)]">$</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={srv.price}
                                  onChange={(e) =>
                                    handleUpdateServiceField(
                                      srv.id,
                                      'price',
                                      Math.max(0, Number(e.target.value) || 0)
                                    )
                                  }
                                  className="w-16 bg-transparent text-xs font-mono text-[var(--asa-gold)] outline-none"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setEditingServiceId(isEditing ? null : srv.id)
                                }
                                className="px-3 py-1.5 bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-xs text-[var(--asa-ink)] flex items-center gap-1 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
                                <span>{isFa ? 'ویرایش متن' : 'Edit Text'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteService(srv.id)}
                                className="p-1.5 bg-[var(--asa-bg)] border border-white/15 hover:border-[#C85A5A] text-[var(--asa-muted)] hover:text-[#C85A5A] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {isEditing && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/10">
                              <input
                                type="text"
                                value={srv.titleFa}
                                onChange={(e) =>
                                  handleUpdateServiceField(srv.id, 'titleFa', e.target.value)
                                }
                                className="w-full bg-[var(--asa-bg)] border border-white/15 px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                              />
                              <input
                                type="text"
                                value={srv.title}
                                onChange={(e) =>
                                  handleUpdateServiceField(srv.id, 'title', e.target.value)
                                }
                                className="w-full bg-[var(--asa-bg)] border border-white/15 px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB: PACKAGES & PRICING (LIVE SUPABASE) */}
              {activeTab === 'pricing' && <AdminPricingSection lang={lang} />}

              {/* TAB: SITE CONTENT (LIVE SUPABASE, CMS STEP 1) */}
              {activeTab === 'content' && <AdminContentSection lang={lang} />}

              {/* TAB: REPEATABLE LISTS (LIVE SUPABASE, PHASE 6) */}
              {activeTab === 'lists' && <AdminListsSection lang={lang} />}

              {/* TAB: TEAM BIOGRAPHIES (LIVE SUPABASE, PHASE 6) */}
              {activeTab === 'team' && <AdminTeamSection lang={lang} />}

              {/* TAB 6: MANAGE SUPERMARKET PRODUCTS */}
              {activeTab === 'products' && (
                <div className="space-y-6">
                  {/* Live catalogue in Supabase (Phase B, Khoraak) — this is
                      what the public supermarket renders whenever the
                      products table has active rows. */}
                  <AdminProductsSection lang={lang} />

                  <p className="text-xs text-[var(--asa-muted)] bg-[var(--asa-surface)] border border-white/10 px-4 py-3 leading-relaxed">
                    {t('admin.products.fallbackNote')}
                  </p>

                  <form
                    onSubmit={handleAddProduct}
                    className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 space-y-4"
                  >
                    <h3 className="font-serif text-lg text-[var(--asa-gold)] flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      <span>
                        {isFa
                          ? 'افزودن کالای جدید به سوپرمارکت و آسا خوراک'
                          : 'Add New Grocery or Meal Product'}
                      </span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      <input
                        type="text"
                        value={newProdNameFa}
                        onChange={(e) => setNewProdNameFa(e.target.value)}
                        placeholder={isFa ? 'نام کالا (فارسی)...' : 'Product Name (Farsi)...'}
                        className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                      />
                      <input
                        type="text"
                        value={newProdNameEn}
                        onChange={(e) => setNewProdNameEn(e.target.value)}
                        placeholder={isFa ? 'نام انگلیسی (اختیاری)...' : 'Product Name (EN)...'}
                        className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                      />
                      <select
                        value={newProdCategory}
                        onChange={(e) =>
                          setNewProdCategory(
                            e.target.value as Exclude<GroceryCategory, 'All Provisions'>
                          )
                        }
                        className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                      >
                        <option value="Asa Khoraak Prepared Meals">آسا خوراک (غذاهای آماده)</option>
                        <option value="Fresh Tehran Orchard Produce">میوه و سبزیجات دست‌چین</option>
                        <option value="Sangak Bakery & Traditional Dairy">نان سنگک و لبنیات</option>
                        <option value="Persian Pantry & Healthy Oils">برنج، زعفران و روغن سالم</option>
                        <option value="Fresh Butcher & Daily Catch">گوشت و پروتئین تازه</option>
                        <option value="Home Comfort & Senior Care Essentials">مراقبت و بهداشت منزل</option>
                      </select>
                      <input
                        type="text"
                        value={newProdUnitFa}
                        onChange={(e) => setNewProdUnitFa(e.target.value)}
                        placeholder={isFa ? 'واحد (مثلاً ۱ کیلوگرم)...' : 'Unit size...'}
                        className="bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0.5"
                          step="0.5"
                          value={newProdPrice}
                          onChange={(e) => setNewProdPrice(e.target.value)}
                          className="w-20 bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-2.5 py-2 text-xs font-mono text-[var(--asa-ink)] outline-none"
                        />
                        <button
                          type="submit"
                          className="flex-1 py-2 px-3 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isFa ? 'افزودن' : 'Add'}</span>
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {products.map((prod) => (
                      <div
                        key={prod.id}
                        className="bg-[var(--asa-surface)] border border-white/10 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={prod.image}
                            alt={prod.nameFa}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 object-cover border border-white/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] text-[var(--asa-gold)] block truncate">
                              {isFa ? GROCERY_CAT_FA[prod.category] : prod.category}
                            </span>
                            <p className="text-xs sm:text-sm text-[var(--asa-ink)] font-medium truncate">
                              {isFa ? prod.nameFa : prod.name}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1 bg-[var(--asa-bg)] border border-white/15 px-2 py-1">
                            <span className="text-[10px] text-[var(--asa-muted)]">$</span>
                            <input
                              type="number"
                              min="0.5"
                              step="0.5"
                              value={prod.price}
                              onChange={(e) =>
                                handleUpdateProductPrice(
                                  prod.id,
                                  Number(e.target.value) || prod.price
                                )
                              }
                              className="w-14 bg-transparent text-xs font-mono text-[var(--asa-gold)] outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod.id)}
                            className="p-1.5 bg-[var(--asa-bg)] border border-white/15 hover:border-[#C85A5A] text-[var(--asa-muted)] hover:text-[#C85A5A] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 7: 3 PAYMENT GATEWAYS CONFIGURATION */}
              {activeTab === 'gateways' && (
                <div className="space-y-4">
                  <p className="text-xs text-[var(--asa-gold)] bg-[var(--asa-gold)]/10 border border-[var(--asa-gold)]/35 px-3.5 py-2.5 leading-relaxed">
                    {isFa
                      ? 'به‌زودی: آسا هنوز هیچ درگاه پرداختی ندارد. پرداخت‌ها تا زمان اتصال درگاه‌ها به‌صورت دستی تأیید می‌شوند؛ این بخش غیرفعال است.'
                      : 'Coming soon: ASA has no payment gateways yet. Until gateways are connected, payments are confirmed manually — this section is disabled.'}
                  </p>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {paymentGateways.map((gw, idx) => (
                    <div
                      key={gw.id}
                      className={`bg-[var(--asa-surface)] border p-5 flex flex-col justify-between space-y-4 ${
                        gw.enabled ? 'border-[var(--asa-gold)]/55' : 'border-white/10 opacity-65'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--asa-gold)]">
                            {isFa ? `درگاه شماره ${idx + 1}` : `Gateway #${idx + 1}`}
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={gw.enabled}
                              disabled
                              onChange={(e) =>
                                handleUpdateGateway(gw.id, { enabled: e.target.checked })
                              }
                              className="accent-[var(--asa-gold)]"
                            />
                            <span
                              className={
                                gw.enabled ? 'text-[var(--asa-green-mid)] font-semibold' : 'text-[var(--asa-muted)]'
                              }
                            >
                              {gw.enabled ? (isFa ? 'فعال' : 'Active') : isFa ? 'غیرفعال' : 'Disabled'}
                            </span>
                          </label>
                        </div>

                        <input
                          type="text"
                          value={gw.nameFa}
                          disabled
                          onChange={(e) =>
                            handleUpdateGateway(gw.id, { nameFa: e.target.value })
                          }
                          className="w-full bg-[var(--asa-bg)] border border-white/15 px-3 py-2 text-xs text-[var(--asa-ink)] outline-none"
                        />

                        <input
                          type="text"
                          value={gw.merchantIdOrEndpoint}
                          disabled
                          onChange={(e) =>
                            handleUpdateGateway(gw.id, {
                              merchantIdOrEndpoint: e.target.value,
                            })
                          }
                          className="w-full bg-[var(--asa-bg)] border border-[var(--asa-gold)]/40 px-3 py-2 text-xs font-mono text-[var(--asa-gold)] outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                </div>
              )}

              {/* TAB 8: EDIT PAGES & BRAND MOTTO */}
              {activeTab === 'pages' && (
                <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 sm:p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-[var(--asa-gold)] block mb-1.5">
                        {isFa ? 'نام برند در کنار لوگو (فارسی):' : 'Brand Name beside Logo (FA):'}
                      </label>
                      <input
                        type="text"
                        value={siteConfig.brandNameFa}
                        onChange={(e) =>
                          onUpdateSiteConfig({ ...siteConfig, brandNameFa: e.target.value })
                        }
                        className="w-full bg-[var(--asa-bg)] border border-white/15 px-3.5 py-2.5 text-xs text-[var(--asa-ink)] outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs text-[var(--asa-gold)] block mb-1.5">
                        {isFa ? 'شعار رسمی آسا (معنای واژه ASA به فارسی):' : 'Official ASA Motto:'}
                      </label>
                      <input
                        type="text"
                        value={siteConfig.brandMottoFa}
                        onChange={(e) =>
                          onUpdateSiteConfig({ ...siteConfig, brandMottoFa: e.target.value })
                        }
                        className="w-full bg-[var(--asa-bg)] border border-[var(--asa-gold)]/50 px-3.5 py-2.5 text-xs text-[var(--asa-gold)] font-semibold outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 9: BILINGUAL JSON LOCALIZATION DICTIONARY MANAGER */}
              {activeTab === 'localization' && (
                <div className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 p-5 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                    <div>
                      <h4 className="font-serif text-xl text-[var(--asa-ink)] flex items-center gap-2">
                        <Globe className="w-5 h-5 text-[var(--asa-gold)]" />
                        <span>{t('admin.localizationEditor.title')}</span>
                      </h4>
                      <p className="text-xs text-[var(--asa-muted)] mt-1">
                        {t('admin.localizationEditor.subtitle')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          resetDictionariesToDefault();
                          triggerSavedToast(
                            t('admin.localizationEditor.savedToast'),
                            t('admin.localizationEditor.savedToast')
                          );
                        }}
                        className="px-3 py-2 bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-xs text-[var(--asa-muted)] hover:text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
                        <span>{t('admin.localizationEditor.resetTranslations')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={exportActiveLocaleJson}
                        className="px-3 py-2 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t('admin.localizationEditor.exportJson')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Search Input */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-[var(--asa-gold)] absolute top-3 start-3.5" />
                    <input
                      type="text"
                      value={i18nSearchQuery}
                      onChange={(e) => setI18nSearchQuery(e.target.value)}
                      placeholder={t('admin.localizationEditor.searchPlaceholder')}
                      className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] ps-10 pe-4 py-2.5 text-xs text-[var(--asa-ink)] outline-none"
                    />
                  </div>

                  {/* Editable JSON Key-Value Table */}
                  <div className="max-h-[420px] overflow-y-auto border border-white/10">
                    <table className="w-full text-start text-xs border-collapse">
                      <thead className="bg-[var(--asa-bg)] sticky top-0 z-10 border-b border-white/15 text-[var(--asa-gold)]">
                        <tr>
                          <th className="p-3 text-start font-mono w-1/4">
                            {t('admin.localizationEditor.keyColumn')}
                          </th>
                          <th className="p-3 text-start w-3/8">
                            {t('admin.localizationEditor.faColumn')}
                          </th>
                          <th className="p-3 text-start w-3/8">
                            {t('admin.localizationEditor.enColumn')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredI18nEntries.map((item) => (
                          <tr key={item.keyPath} className="hover:bg-white/[0.02]">
                            <td className="p-2.5 font-mono text-[11px] text-[var(--asa-gold)] align-top">
                              {item.keyPath}
                            </td>
                            <td className="p-2 align-top">
                              <input
                                type="text"
                                dir="rtl"
                                value={item.faValue}
                                onChange={(e) =>
                                  updateTranslationKey(
                                    item.keyPath,
                                    'fa',
                                    e.target.value
                                  )
                                }
                                className="w-full bg-[var(--asa-bg)] border border-white/10 focus:border-[var(--asa-gold)] px-2.5 py-1.5 text-xs text-[var(--asa-ink)] outline-none"
                              />
                            </td>
                            <td className="p-2 align-top">
                              <input
                                type="text"
                                dir="ltr"
                                value={item.enValue}
                                onChange={(e) =>
                                  updateTranslationKey(
                                    item.keyPath,
                                    'en',
                                    e.target.value
                                  )
                                }
                                className="w-full bg-[var(--asa-bg)] border border-white/10 focus:border-[var(--asa-gold)] px-2.5 py-1.5 text-xs text-[var(--asa-ink)] outline-none"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 sm:p-5 bg-[var(--asa-surface)] border-t border-white/10 flex items-center justify-between text-xs text-[var(--asa-muted)] shrink-0">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[var(--asa-green-mid)]" />
                {t('admin.badge')}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] font-semibold uppercase tracking-wider cursor-pointer"
              >
                {t('admin.closeAndApply')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
