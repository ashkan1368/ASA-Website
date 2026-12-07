import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShoppingBag,
  Sparkles,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Check,
  ClipboardList,
  Globe,
  Activity,
  Film,
  Home,
  MapPin,
  FileCheck2,
  HelpCircle,
  ChevronDown,
  Mic,
  ShieldCheck,
  Quote,
  Coins,
  Layers,
  LayoutGrid,
  RotateCcw,
  Sun,
  Moon,
  HeartHandshake,
  Camera,
  Settings,
  User,
  RefreshCw,
  Download,
} from 'lucide-react';
import { HERO_FAMILY_TEHRAN_DATA_URI as heroImage } from './assets/heroFamilyTehranData';
import asaBrandLogo from './assets/images/asa_luxury_brand_logo_1794678377299.jpg';
import {
  ESTATE_SERVICES,
  GROCERY_PRODUCTS,
  SERVICE_DEPT_FA,
  GROCERY_CAT_FA,
  TEHRAN_SERVICE_ZONES,
  ASA_FAQS,
  CLIENT_TESTIMONIALS,
  EstateService,
  GroceryProduct,
  CuratedFamilyBundle,
  ServiceDepartment,
  GroceryCategory,
  Language,
  CurrencyCode,
  formatPrice,
} from './data/catalogData';
import {
  SIX_SERVICES_META,
  SIX_SERVICES_CONTENT,
  SIX_SERVICE_SLUGS,
  SixServiceSlug,
} from './data/sixServices';
import { ServicesSection } from './components/ServicesSection';
import { SupermarketSection } from './components/SupermarketSection';
import { TeamSection } from './components/TeamSection';
import {
  OrderDrawer,
  LastOrderSnapshot,
  type OrderDispatchDetails,
} from './components/OrderDrawer';
import {
  OrderTrackingModal,
  ActiveTrackedOrder,
  SubmittedSatisfactionReview,
} from './components/OrderTrackingModal';
import { useTheme } from './lib/useTheme';
import {
  AdminDashboardModal,
  PaymentGatewayConfig,
  SiteContentConfig,
} from './components/AdminDashboardModal';
import {
  ParentCareProfileModal,
  ParentCareProfile,
  INITIAL_PARENT_CARE_PROFILE,
} from './components/ParentCareProfileModal';
import {
  ConciergeChatWidget,
  ConciergeInquiryMessage,
} from './components/ConciergeChatWidget';
import {
  FamilyPeaceSuite,
  PeaceSubscriptionTier,
  SavedFamilyOccasion,
  type LivePackage,
} from './components/FamilyPeaceSuite';
import {
  AuthProfileModal,
  RegisteredFamilyUser,
} from './components/AuthProfileModal';
import { CompanionFieldView } from './components/CompanionFieldView';
import { supabase, type Profile, type AppRole } from './lib/supabase';
import {
  createCheckoutOrders,
  SIGN_IN_REQUIRED_ERROR,
  tomanToUsdDisplayBase,
} from './lib/createOrder';
import { useSiteContent } from './lib/useSiteContent';
import { useLiveProducts } from './lib/useLiveProducts';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import {
  fetchLiveSupermarketPricing,
  DEFAULT_SUPERMARKET_APIS,
  ExternalSupermarketApiConfig,
  PriceSyncStrategy,
  SupermarketSyncReport,
} from './services/supermarketPriceSyncService';
import { WaitlistJoinModal } from './components/WaitlistJoinModal';
import { useLocalization } from './i18n/LocalizationContext';

type ActiveSectionId = 'hero' | 'services' | 'supermarket' | 'team' | 'philosophy';

const SERVICE_DEPARTMENTS: ServiceDepartment[] = [
  'All Divisions',
  'Asa Hamrah',
  'Asa Khoraak',
  'Asa Pezeshk',
];

const GROCERY_CATEGORIES: GroceryCategory[] = [
  'All Provisions',
  'Asa Khoraak Prepared Meals',
  'Fresh Tehran Orchard Produce',
  'Fresh Butcher & Daily Catch',
  'Sangak Bakery & Traditional Dairy',
  'Persian Pantry & Healthy Oils',
  'Home Comfort & Senior Care Essentials',
];

const INITIAL_PAYMENT_GATEWAYS: PaymentGatewayConfig[] = [];

const INITIAL_SITE_CONFIG: SiteContentConfig = {
  brandNameFa: 'آسـا',
  brandNameEn: 'ASA',
  brandMottoFa: 'آسایش · سهولت · آرامش',
  brandMottoEn: 'COMFORT · EASE · PEACE OF MIND',
  operationalCityNoteFa: 'در حال حاضر فعال در مناطق ۱ تا ۶ تهران · گسترش به‌زودی',
  operationalCityNoteEn: 'Currently Operating in Tehran (Districts 1–6)',
  heroTitleFa: 'حتی از راه دور،',
  heroHighlightFa: 'کنار خانواده‌تان باشید.',
  heroTitleEn: 'Even from far away,',
  heroHighlightEn: 'be there for your family.',
  heroSubtitleFa:
    'آسا، خدمات همراهی و حمایت انسانی از عزیزان شما؛ برای روزهایی که نمی‌توانید کنارشان باشید.',
  heroSubtitleEn:
    'ASA is companionship and human support for your loved ones — for the days you cannot be by their side.',
};

const INITIAL_LAST_ORDER: LastOrderSnapshot = {
  referenceCode: 'ASA-841092',
  dateLabelFa: 'هفته گذشته',
  dateLabelEn: 'Last Week',
  serviceIds: ['asa-h-01', 'asa-p-01'],
  productQuantities: {
    'prd-01': 2,
    'prd-05': 1,
    'prd-09': 2,
    'prd-10': 1,
  },
  specialInstructions:
    'رژیم کم‌نمک و کم‌چرب (مناسب فشار خون) · میوه‌ها دست‌چین، نرم و کاملاً رسیده باشند · تماس تلفنی ۱۵ دقیقه قبل از زنگ درب منزل',
  recipientName: 'خانواده نمونه',
  residenceAddress: 'زعفرانیه، منطقه ۱ تهران',
};

/**
 * Phase 1 wiring: the UI renders a RegisteredFamilyUser-shaped object, but
 * it is now derived from the Supabase Auth session + the public.profiles
 * row — never from local demo data. When the profiles row does not exist
 * yet, it falls back to the auth user's metadata / email (see
 * ASA-phase1-wiring/WIRING-PLAN.md §2–§3).
 */
function adaptSessionUser(
  authUser: SupabaseUser,
  profile: Profile | null,
  previous: RegisteredFamilyUser | null
): RegisteredFamilyUser {
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const metaStr = (key: string): string =>
    typeof meta[key] === 'string' ? (meta[key] as string) : '';
  return {
    id: authUser.id,
    fullName:
      profile?.full_name || metaStr('full_name') || authUser.email || '',
    email: profile?.email || authUser.email || '',
    phoneOrWhatsapp: profile?.whatsapp || metaStr('whatsapp'),
    countryOfResidence:
      profile?.country_of_residence || metaStr('country_of_residence'),
    // The schema's app_role enum collapses onto the UI's two labels:
    // only 'admin' opens the admin entry point.
    role: profile?.role === 'admin' ? 'admin_steward' : 'family_member',
    membershipTier: 'Gold',
    verifiedStatus: authUser.email_confirmed_at
      ? 'verified'
      : 'pending_review',
    createdAt: (profile?.created_at || authUser.created_at || '').slice(0, 10),
    // Parent dossier rows (recipients + care_profiles) are wired in a later
    // step; keep the locally edited dossier for the same signed-in user.
    parentProfile:
      previous && previous.id === authUser.id
        ? previous.parentProfile
        : INITIAL_PARENT_CARE_PROFILE,
  };
}

export default function App() {
  // Full JSON-based Localization Framework state ('fa' | 'en')
  const { lang, setLang, isFa, t } = useLocalization();

  // CMS step 1: admin-editable site copy (public.site_content, managed
  // in Admin → Content). Every c()/ct() call falls back to the exact
  // text rendered before the CMS existed, so the page is unchanged
  // until an admin saves a new value. See src/lib/useSiteContent.ts.
  const { get: contentGet, loaded: contentLoaded } = useSiteContent(lang);
  const c = (key: string, faValue: string, enValue: string) =>
    contentGet(key, isFa ? faValue : enValue);
  const ct = (key: string) => contentGet(key, t(key));

  // Fix Package Phase 1: light/dark theme (colours only). Light is the
  // default; the header sun/moon toggle flips the palette and the choice
  // is saved for the next visit.
  const { theme, toggleTheme } = useTheme();

  // Fix Package Phase 1 (plan §3): the chat button no longer greets the
  // visitor at entry — it appears quietly after 20 seconds or once the
  // visitor has scrolled down to the services, whichever comes first.
  const [isChatVisible, setIsChatVisible] = useState<boolean>(false);
  useEffect(() => {
    if (isChatVisible) return;
    const timer = window.setTimeout(() => setIsChatVisible(true), 20000);
    const onScroll = () => {
      if (window.scrollY < 250) return; // entry position never reveals it
      const services = document.getElementById('services');
      if (
        window.scrollY > 600 ||
        (services && services.getBoundingClientRect().top < window.innerHeight)
      ) {
        setIsChatVisible(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isChatVisible]);

  // Global Currency Toggle ('USD' | 'EUR' | 'IRR') for order estimation
  const [currency, setCurrency] = useState<CurrencyCode>('USD');

  // Dynamic Catalog & Site Config States (Editable live via Admin Dashboard)
  const [servicesCatalog, setServicesCatalog] =
    useState<EstateService[]>(ESTATE_SERVICES);
  const [productsCatalog, setProductsCatalog] =
    useState<GroceryProduct[]>(GROCERY_PRODUCTS);

  // Phase B (Khoraak): when public.products has active rows, the live
  // catalogue replaces the built-in one everywhere — the supermarket
  // section renders it and the cart / order drawer resolve items from
  // it, so a product that only exists in the database can still be
  // bought. Null (loading / error / empty table) leaves the built-in
  // catalogue untouched. Live items carry id === slug, so existing
  // cart keys keep working.
  const { products: liveCatalogue } = useLiveProducts();
  useEffect(() => {
    if (liveCatalogue) {
      setProductsCatalog(liveCatalogue);
    }
  }, [liveCatalogue]);
  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayConfig[]>(
    INITIAL_PAYMENT_GATEWAYS
  );
  const [siteConfig, setSiteConfig] =
    useState<SiteContentConfig>(INITIAL_SITE_CONFIG);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);

  // Last Order Snapshot for 1-Click "Reorder from Last"
  const [lastOrder, setLastOrder] =
    useState<LastOrderSnapshot>(INITIAL_LAST_ORDER);
  const [reorderToast, setReorderToast] = useState<boolean>(false);

  // Parent Care Profile Modal State
  const [parentProfile, setParentProfile] = useState<ParentCareProfile>(
    INITIAL_PARENT_CARE_PROFILE
  );
  const [isParentProfileOpen, setIsParentProfileOpen] =
    useState<boolean>(false);

  // Supabase Auth: the session is the single source of truth for the
  // signed-in user (Phase 1 wiring). currentUser is derived from the
  // session + public.profiles row by the effect below.
  const [session, setSession] = useState<Session | null>(null);
  const [currentUser, setCurrentUser] = useState<RegisteredFamilyUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // Phase D: the raw profiles.role drives companion routing — the
  // adapted UI role above collapses everything non-admin onto
  // 'family_member', so the field view keys off this instead.
  const [sessionRole, setSessionRole] = useState<AppRole | null>(null);
  const [isFieldViewOpen, setIsFieldViewOpen] = useState<boolean>(false);
  const fieldAutoOpenedFor = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const applySession = async (nextSession: Session | null) => {
      setSession(nextSession);
      if (!nextSession?.user) {
        setCurrentUser(null);
        setSessionRole(null);
        return;
      }
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', nextSession.user.id)
        .maybeSingle();
      if (cancelled) return;
      const profile = (data as Profile | null) ?? null;
      setSessionRole(profile?.role ?? null);
      setCurrentUser((prev) =>
        adaptSessionUser(nextSession.user, profile, prev)
      );
    };

    supabase.auth
      .getSession()
      .then(({ data }) => applySession(data.session))
      .catch(() => applySession(null));
    const { data: authSubscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        void applySession(nextSession);
      }
    );
    return () => {
      cancelled = true;
      authSubscription.subscription.unsubscribe();
    };
  }, []);

  // Phase D routing: a signed-in companion lands in the field view —
  // that is their whole job surface on the phone. Auto-open once per
  // companion sign-in; they can close it and reopen from the header.
  useEffect(() => {
    if (
      sessionRole === 'companion' &&
      currentUser &&
      fieldAutoOpenedFor.current !== currentUser.id
    ) {
      fieldAutoOpenedFor.current = currentUser.id;
      setIsFieldViewOpen(true);
    }
    if (!currentUser) {
      fieldAutoOpenedFor.current = null;
    }
  }, [sessionRole, currentUser]);

  const [isWaitlistModalOpen, setIsWaitlistModalOpen] = useState<boolean>(false);
  const [waitlistDistrictCode, setWaitlistDistrictCode] = useState<
    string | undefined
  >(undefined);

  // Automated External Supermarket Price Sync Service State
  const [autoPriceSyncEnabled, setAutoPriceSyncEnabled] = useState<boolean>(true);
  const [latestSyncReport, setLatestSyncReport] =
    useState<SupermarketSyncReport | null>(null);

  const handleTriggerLivePriceSync = async (
    apis: ExternalSupermarketApiConfig[] = DEFAULT_SUPERMARKET_APIS,
    strategy: PriceSyncStrategy = 'lowest-receipt'
  ) => {
    const report = await fetchLiveSupermarketPricing(
      productsCatalog,
      apis,
      strategy
    );
    setProductsCatalog(report.updatedProducts);
    setLatestSyncReport(report);
  };

  // Initial & periodic background supermarket price sync simulation
  useEffect(() => {
    if (!autoPriceSyncEnabled) return;
    const initialTimer = window.setTimeout(() => {
      handleTriggerLivePriceSync(DEFAULT_SUPERMARKET_APIS, 'lowest-receipt');
    }, 1200);

    const interval = window.setInterval(() => {
      handleTriggerLivePriceSync(DEFAULT_SUPERMARKET_APIS, 'lowest-receipt');
    }, 45000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [autoPriceSyncEnabled]);

  // Concierge Chat Messages & Satisfaction Reviews for Admin Dashboard
  const [conciergeMessages, setConciergeMessages] = useState<
    ConciergeInquiryMessage[]
  >([
    {
      id: 'msg-1',
      senderName: 'کاوه تهرانی (تورنتو)',
      senderContact: '+1-416-555-0192',
      topic: 'برنامه غذایی کم‌نمک آسا خوراک',
      message:
        'سلام خانم بختیاری، برای مادرم در زعفرانیه پکیج هفتگی آسا خوراک بدون نمک و همراهی نوبت چشم‌پزشکی روز سه‌شنبه را می‌خواستم هماهنگ کنم.',
      createdAt: '۱۱:۲۰ صبح تهران',
      status: 'unread',
    },
  ]);

  const [submittedReviews, setSubmittedReviews] = useState<
    SubmittedSatisfactionReview[]
  >([
    {
      id: 'rev-1',
      referenceCode: 'ASA-841092',
      rating: 5,
      highlights: ['punctuality', 'receipt', 'courtesy'],
      comment:
        'مادرم از ادب و حوصله همراه آسا و چیدمان منظم میوه‌ها در یخچال فوق‌العاده راضی بودند. فاکتور رسمی فروشگاه هم دقیقاً مطابق خرید بود.',
      createdAt: 'دیروز',
      approved: true,
    },
  ]);

  // Simplified Header Flyout Menu state
  const [isFlyoutOpen, setIsFlyoutOpen] = useState<boolean>(false);
  const flyoutRef = useRef<HTMLDivElement | null>(null);

  // Scroll progress state (0 to 100) for the slim gold top viewport indicator
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  // Active viewport section for the Discreet Breadcrumb Trail
  const [activeSection, setActiveSection] = useState<ActiveSectionId>('hero');

  // Lifted nested category states so the Breadcrumb Trail always reflects deep navigation
  const [selectedDept, setSelectedDept] =
    useState<ServiceDepartment>('All Divisions');
  // Fix Package Phase 2: which of the six display services is open in
  // the services section (hero anchors and the header flyout set this;
  // the section's own selector toggles it).
  const [openSixSlug, setOpenSixSlug] = useState<SixServiceSlug | null>(null);
  const [selectedCategory, setSelectedCategory] =
    useState<GroceryCategory>('All Provisions');

  // Tehran neighborhood checker state
  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    TEHRAN_SERVICE_ZONES[0].id
  );
  const [neighborhoodQuery, setNeighborhoodQuery] = useState<string>('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  const handleDownloadStandaloneHtml = async () => {
    try {
      const response = await fetch('/Asa_Luxury_Portal_Standalone.html');
      if (response.ok) {
        const htmlText = await response.text();
        const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'Asa_Luxury_Portal_Standalone.html';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return;
      }
    } catch {
      // Fallback below if fetch fails
    }

    const fallbackHtml =
      '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
    const blob = new Blob([fallbackHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Asa_Luxury_Portal_Standalone.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Close flyout when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (flyoutRef.current && !flyoutRef.current.contains(e.target as Node)) {
        setIsFlyoutOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      if (docHeight > 0) {
        const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
        setScrollProgress(pct);
      }

      const sectionIds: ActiveSectionId[] = [
        'philosophy',
        'team',
        'supermarket',
        'services',
        'hero',
      ];
      for (const secId of sectionIds) {
        const el = document.getElementById(secId);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 220) {
            setActiveSection(secId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fix Package Phase 1: a first-time visitor starts with a completely
  // empty basket — no pre-seeded demo services or products.
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>(
    {}
  );
  const [isOrderDrawerOpen, setIsOrderDrawerOpen] = useState(false);

  // Direct package start: a live Hamrah package chosen on its card
  // ("Start with this package") pre-fills the drawer and, on submit,
  // becomes its own real order (see createOrder.ts, shape 3).
  const [selectedPackage, setSelectedPackage] = useState<LivePackage | null>(
    null
  );

  const handleStartWithPackage = (pkg: LivePackage) => {
    setSelectedPackage(pkg);
    setIsOrderDrawerOpen(true);
  };

  // Real-time Order Tracking Modal state
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const [activeTrackedOrder, setActiveTrackedOrder] =
    useState<ActiveTrackedOrder>({
      referenceCode: 'ASA-849201',
      residenceAddress: 'تهران، زعفرانیه، منطقه ۱',
      deliveryWindow: 'Today · Afternoon Slot (2:00 PM – 5:00 PM)',
      itemsCount: 4,
      currentStageIndex: 2,
      createdAt: 'Today, 09:15 AM',
    });

  const handleReorderFromLast = (openDrawerAfter = false) => {
    setSelectedServiceIds(lastOrder.serviceIds);
    setCartQuantities({ ...lastOrder.productQuantities });
    setReorderToast(true);
    setTimeout(() => setReorderToast(false), 2600);
    if (openDrawerAfter) {
      setIsOrderDrawerOpen(true);
    }
  };

  const handleToggleService = (service: EstateService) => {
    if (service.isComingSoon) return;
    setSelectedServiceIds((prev) =>
      prev.includes(service.id)
        ? prev.filter((id) => id !== service.id)
        : [...prev, service.id]
    );
  };

  // Fix Package Phase 2: a display service's «درخواست مشاوره» CTA.
  // The six display services map onto the three technical services
  // (documented in src/data/sixServices.ts); the CTA pre-selects the
  // mapped flagship technical service and opens the existing order
  // drawer, whose submissions become 'request' orders — the ordering
  // system itself is untouched.
  const handleSixConsultation = (slug: SixServiceSlug) => {
    const meta = SIX_SERVICES_META.find((m) => m.slug === slug);
    const flagship = meta
      ? servicesCatalog.find((s) => s.id === meta.flagshipServiceId)
      : undefined;
    if (flagship && !selectedServiceIds.includes(flagship.id)) {
      handleToggleService(flagship);
    }
    setIsOrderDrawerOpen(true);
  };

  // Hero service-name anchors and the header flyout open the matching
  // display service inside the services section (Phase 2 wiring).
  const openSixService = (slug: SixServiceSlug) => {
    setOpenSixSlug(slug);
    scrollToSection('services');
  };

  const handleAddServiceOnly = (service: EstateService) => {
    if (service.isComingSoon) return;
    setSelectedServiceIds((prev) =>
      prev.includes(service.id) ? prev : [...prev, service.id]
    );
  };

  const handleRemoveService = (serviceId: string) => {
    setSelectedServiceIds((prev) => prev.filter((id) => id !== serviceId));
  };

  const handleUpdateQuantity = (product: GroceryProduct, delta: number) => {
    setCartQuantities((prev) => {
      const current = prev[product.id] || 0;
      const next = Math.max(0, current + delta);
      const copy = { ...prev };
      if (next === 0) {
        delete copy[product.id];
      } else {
        copy[product.id] = next;
      }
      return copy;
    });
  };

  const handleAddBundle = (bundle: CuratedFamilyBundle) => {
    setCartQuantities((prev) => {
      const copy = { ...prev };
      bundle.includedProductIds.forEach((pid) => {
        copy[pid] = (copy[pid] || 0) + 1;
      });
      return copy;
    });
  };

  const handleClearAll = () => {
    setSelectedServiceIds([]);
    setCartQuantities({});
    setSelectedPackage(null);
  };

  // Phase C: submitting the drawer creates REAL orders in Supabase
  // (public.orders — see src/lib/createOrder.ts). Anonymous orders are
  // never created: without a session we open the Phase 1 sign-in flow
  // and reject with the sentinel the drawer maps to a bilingual
  // "please sign in" message.
  const handleCreateOrder = async (
    details: OrderDispatchDetails
  ): Promise<{ referenceCode: string; referenceCodes?: string[] }> => {
    const accountId = session?.user?.id;
    if (!accountId) {
      setIsAuthModalOpen(true);
      throw new Error(SIGN_IN_REQUIRED_ERROR);
    }
    return createCheckoutOrders({
      accountId,
      currency,
      services: selectedServices,
      products: cartProducts,
      pkg: selectedPackage
        ? {
            id: selectedPackage.id,
            nameFa: selectedPackage.name_fa,
            nameEn: selectedPackage.name_en,
            priceToman: selectedPackage.price_toman,
            visitsIncluded: selectedPackage.visits_included,
          }
        : null,
      recipientName: details.recipientName,
      residenceAddress: details.residenceAddress,
      deliveryWindow: details.deliveryWindow,
      substitutionRule: details.substitutionRule,
      specialInstructions: details.specialInstructions,
      personalMessageCard: details.personalMessageCard,
    });
  };

  const selectedServices = useMemo(
    () => servicesCatalog.filter((s) => selectedServiceIds.includes(s.id)),
    [selectedServiceIds, servicesCatalog]
  );

  const cartProducts = useMemo(() => {
    return Object.entries(cartQuantities)
      .map(([id, quantity]) => {
        const product = productsCatalog.find((p) => p.id === id);
        return product ? { product, quantity } : null;
      })
      .filter(
        (item): item is { product: GroceryProduct; quantity: number } =>
          item !== null
      );
  }, [cartQuantities, productsCatalog]);

  const totalOrderCount =
    selectedServices.length +
    cartProducts.reduce((acc, item) => acc + item.quantity, 0) +
    (selectedPackage ? 1 : 0);

  const combinedTotalValue =
    selectedServices.reduce((acc, s) => acc + s.price, 0) +
    cartProducts.reduce(
      (acc, item) => acc + item.product.price * item.quantity,
      0
    ) +
    (selectedPackage?.price_toman != null
      ? tomanToUsdDisplayBase(selectedPackage.price_toman)
      : 0);

  const stageBadgesFa = [
    'هماهنگی تلفنی',
    'تهیه با فاکتور',
    'اعزام همراه',
    'در حال انجام',
    'گزارش خانواده',
  ];
  const stageBadgesEn = [
    'Confirmed',
    'Sourcing',
    'Dispatched',
    'In Progress',
    'Update Sent',
  ];

  const scrollToSection = (id: ActiveSectionId) => {
    setIsFlyoutOpen(false);
    setActiveSection(id);

    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Breadcrumb Trail computation (No "Tehran" next to brand root!)
  const breadcrumbItems = useMemo(() => {
    const items: {
      label: string;
      onClick?: () => void;
      isActive?: boolean;
    }[] = [
      {
        label: isFa ? siteConfig.brandNameFa : siteConfig.brandNameEn,
        onClick: () => scrollToSection('hero'),
        isActive: activeSection === 'hero',
      },
    ];

    if (activeSection === 'services') {
      items.push({
        label: ct('breadcrumbs.services'),
        onClick: () => {
          setSelectedDept('All Divisions');
          setOpenSixSlug(null);
          scrollToSection('services');
        },
        isActive: openSixSlug === null,
      });
      if (openSixSlug) {
        const sixBase = SIX_SERVICES_CONTENT.find(
          (s) => s.slug === openSixSlug
        );
        items.push({
          label: sixBase
            ? c(`six.${openSixSlug}.name`, sixBase.nameFa, sixBase.nameEn)
            : openSixSlug,
          isActive: true,
        });
      }
    } else if (activeSection === 'supermarket') {
      items.push({
        label: ct('breadcrumbs.supermarket'),
        onClick: () => {
          setSelectedCategory('All Provisions');
          scrollToSection('supermarket');
        },
        isActive: selectedCategory === 'All Provisions',
      });
      if (selectedCategory !== 'All Provisions') {
        items.push({
          label: isFa ? GROCERY_CAT_FA[selectedCategory] : selectedCategory,
          isActive: true,
        });
      }
    } else if (activeSection === 'team') {
      items.push({
        label: ct('breadcrumbs.team'),
        isActive: true,
      });
    } else if (activeSection === 'philosophy') {
      items.push({
        label: ct('breadcrumbs.philosophy'),
        isActive: true,
      });
    }

    return items;
  }, [activeSection, selectedDept, selectedCategory, openSixSlug, isFa, siteConfig, t, contentLoaded]);

  const ChevronSeparator = isFa ? ChevronLeft : ChevronRight;

  const activeTehranZone =
    TEHRAN_SERVICE_ZONES.find((z) => z.id === selectedZoneId) ||
    TEHRAN_SERVICE_ZONES[0];

  const matchedNeighborhoodZone = useMemo(() => {
    const q = neighborhoodQuery.trim().toLowerCase();
    if (!q) return null;
    return TEHRAN_SERVICE_ZONES.find(
      (z) =>
        z.districtEn.toLowerCase().includes(q) ||
        z.districtFa.includes(q) ||
        z.nameEn.toLowerCase().includes(q) ||
        z.nameFa.includes(q) ||
        z.partnerClinicsEn.toLowerCase().includes(q) ||
        z.partnerClinicsFa.includes(q)
    );
  }, [neighborhoodQuery]);

  const currencies: CurrencyCode[] = ['USD', 'EUR', 'IRR'];

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className={`min-h-screen overflow-x-hidden pb-16 sm:pb-0 bg-[var(--asa-bg)] text-[var(--asa-ink)] selection:bg-[var(--asa-gold)] selection:text-[var(--asa-on-gold)] ${
        isFa ? 'font-farsi' : 'font-sans'
      }`}
    >
      {/* Companion Field View (Phase D) — rendered for companions;
          the view itself loads only the signed-in companion's work */}
      <CompanionFieldView
        isOpen={isFieldViewOpen}
        onClose={() => setIsFieldViewOpen(false)}
      />

      {/* Comprehensive Admin Dashboard Modal */}
      <AdminDashboardModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        lang={lang}
        currency={currency}
        services={servicesCatalog}
        onUpdateServices={setServicesCatalog}
        products={productsCatalog}
        onUpdateProducts={setProductsCatalog}
        paymentGateways={paymentGateways}
        onUpdatePaymentGateways={setPaymentGateways}
        siteConfig={siteConfig}
        onUpdateSiteConfig={setSiteConfig}
        onResetAllToDefaults={() => {
          setServicesCatalog(ESTATE_SERVICES);
          setProductsCatalog(GROCERY_PRODUCTS);
          setSiteConfig(INITIAL_SITE_CONFIG);
        }}
        activeTrackedOrder={activeTrackedOrder}
        onAdvanceTrackedOrderStage={(stageIdx) =>
          setActiveTrackedOrder((prev) => ({
            ...prev,
            currentStageIndex: stageIdx,
          }))
        }
        submittedReviews={submittedReviews}
        onToggleApproveReview={(id) =>
          setSubmittedReviews((prev) =>
            prev.map((r) => (r.id === id ? { ...r, approved: !r.approved } : r))
          )
        }
        conciergeMessages={conciergeMessages}
        onReplyConciergeMessage={(id, replyText) =>
          setConciergeMessages((prev) =>
            prev.map((m) =>
              m.id === id
                ? { ...m, status: 'replied', adminReply: replyText }
                : m
            )
          )
        }
        registeredUsers={currentUser ? [currentUser] : []}
        onUpdateRegisteredUser={(updated) => {
          if (currentUser?.id === updated.id) {
            setCurrentUser(updated);
            setParentProfile(updated.parentProfile);
          }
        }}
        latestSyncReport={latestSyncReport}
        onTriggerLivePriceSync={handleTriggerLivePriceSync}
        autoPriceSyncEnabled={autoPriceSyncEnabled}
        onToggleAutoPriceSync={setAutoPriceSyncEnabled}
      />

      {/* Sign Up / Login / Family Member Profile Modal */}
      <AuthProfileModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        lang={lang}
        currency={currency}
        currentUser={currentUser}
        onOpenOrderTracking={(ord) => {
          const derivedReceiptItems = [
            ...ord.productSummaries.map((summary, i) => ({
              nameFa: summary,
              nameEn: summary,
              qtyLabelFa: 'طبق سبد سفارش',
              qtyLabelEn: 'Per Order',
              priceUsd: Math.max(
                4,
                Math.round(
                  ord.passThroughTotalUsd /
                    Math.max(1, ord.productSummaries.length)
                )
              ),
            })),
            ...ord.serviceTitles.map((srv) => ({
              nameFa: srv,
              nameEn: srv,
              qtyLabelFa: 'خدمت آسا',
              qtyLabelEn: 'ASA Service',
              priceUsd: Math.max(
                10,
                Math.round(
                  ord.asaServiceFeeUsd / Math.max(1, ord.serviceTitles.length)
                )
              ),
            })),
          ];
          setActiveTrackedOrder({
            referenceCode: ord.referenceCode,
            residenceAddress: ord.residenceAddress,
            deliveryWindow: ord.deliveryWindow,
            itemsCount: ord.serviceTitles.length + ord.productSummaries.length,
            currentStageIndex: ord.currentStageIndex,
            createdAt: ord.createdAt,
            recipientName: ord.recipientName,
            passThroughTotalUsd: ord.passThroughTotalUsd,
            asaServiceFeeUsd: ord.asaServiceFeeUsd,
            personalMessageCard: ord.personalMessageCard,
            stewardNameFa: ord.assignedStewardNameFa,
            stewardNameEn: ord.assignedStewardNameEn,
            receiptItems: derivedReceiptItems,
          });
          setIsTrackingModalOpen(true);
        }}
        onOpenAdminDashboard={() => setIsAdminOpen(true)}
      />

      {/* Waitlist Join Modal for Unserviced Tehran Districts */}
      <WaitlistJoinModal
        isOpen={isWaitlistModalOpen}
        onClose={() => setIsWaitlistModalOpen(false)}
        lang={lang}
        initialDistrictCode={waitlistDistrictCode}
        initialNeighborhoodQuery={
          !matchedNeighborhoodZone ? neighborhoodQuery : ''
        }
      />

      {/* Dedicated Parent Care Profile Modal */}
      <ParentCareProfileModal
        isOpen={isParentProfileOpen}
        onClose={() => setIsParentProfileOpen(false)}
        lang={lang}
        profile={parentProfile}
        onSaveProfile={(updated) => {
          setParentProfile(updated);
          if (currentUser) {
            const nextUser = { ...currentUser, parentProfile: updated };
            setCurrentUser(nextUser);
          }
        }}
      />

      {/* Slim Gold Viewport Scroll Progress Indicator */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-[3px] bg-white/[0.06] pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-[var(--asa-gold)] via-[var(--asa-gold-bright)] to-[var(--asa-gold)] shadow-[0_0_14px_rgba(200,169,106,0.9)] transition-all duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Top Navigation Header — brand name only; the slogan lives
          in exactly one place on the site: the hero (Phase 1). */}
      <header className="sticky top-0 z-40 h-20 bg-[var(--asa-bg)]/94 backdrop-blur-xl border-b border-[var(--asa-gold)]/20 px-3 sm:px-8 lg:px-14">
        <div className="max-w-[1440px] mx-auto h-full flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: 'Asa' Brand Logo + Name */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('hero');
              }}
              aria-label={isFa ? siteConfig.brandNameFa : siteConfig.brandNameEn}
              className="flex items-center gap-2.5 sm:gap-3.5 group"
            >
              <div className="relative h-12 w-12 sm:h-15 sm:w-15 rounded-sm overflow-hidden border border-[var(--asa-gold)]/55 bg-[var(--asa-bg)] shadow-[0_0_25px_rgba(200,169,106,0.22)] group-hover:border-[var(--asa-gold)] transition-all duration-300 shrink-0">
                <img
                  src={asaBrandLogo}
                  alt="Asa Luxury Brand Crest Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div>
                <span className="font-serif text-base sm:text-xl tracking-[0.14em] text-[var(--asa-ink)] block leading-none">
                  {isFa ? siteConfig.brandNameFa : siteConfig.brandNameEn}
                </span>
              </div>
            </a>
          </div>

          {/* Zone 2: Simplified Flyout Navigation Menu + Reorder from Last + Live Order Status */}
          <nav className="flex items-center gap-1.5 sm:gap-3 text-xs">
            {/* Simplified Flyout Menu Trigger for Services & Supermarket */}
            <div
              ref={flyoutRef}
              className="relative"
              onMouseEnter={() => {
                if (window.innerWidth >= 1024) setIsFlyoutOpen(true);
              }}
              onMouseLeave={() => {
                if (window.innerWidth >= 1024) setIsFlyoutOpen(false);
              }}
            >
              <button
                type="button"
                onClick={() => setIsFlyoutOpen((prev) => !prev)}
                aria-expanded={isFlyoutOpen}
                className={`px-2.5 sm:px-4 py-2 border transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
                  isFlyoutOpen ||
                  activeSection === 'services' ||
                  activeSection === 'supermarket'
                    ? 'bg-[var(--asa-surface)] border-[var(--asa-gold)] text-[var(--asa-gold)] shadow-[0_0_20px_rgba(200,169,106,0.18)]'
                    : 'bg-[var(--asa-surface)]/80 border-white/15 text-[var(--asa-ink)] hover:border-[var(--asa-gold)]/60'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[var(--asa-gold)] shrink-0" />
                <span className="font-medium whitespace-nowrap text-[11px] sm:text-xs">
                  {ct('header.servicesAndMarket')}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--asa-gold)] transition-transform duration-200 shrink-0 ${
                    isFlyoutOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Luxury 2-Column Flyout Panel */}
              <AnimatePresence>
                {isFlyoutOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="fixed sm:absolute top-20 sm:top-full left-3 right-3 sm:left-auto sm:right-0 sm:mt-2 sm:w-[640px] max-h-[80vh] overflow-y-auto bg-[var(--asa-surface-2)]/98 backdrop-blur-2xl border border-[var(--asa-gold)]/55 shadow-[0_30px_80px_rgba(0,0,0,0.92)] p-4 sm:p-5 z-50"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      {/* Column 1: 3-Pillar Services */}
                      <div>
                        <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--asa-gold)] font-semibold flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5" />
                            <span>{ct('header.pillarServices')}</span>
                          </span>
                          <span className="text-[10px] text-[var(--asa-muted)] font-mono">
                            {isFa
                              ? `${servicesCatalog.length.toLocaleString('fa-IR')} خدمت`
                              : `${servicesCatalog.length} Services`}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {SERVICE_DEPARTMENTS.map((dept) => {
                            const active =
                              activeSection === 'services' &&
                              selectedDept === dept;
                            const label = isFa ? SERVICE_DEPT_FA[dept] : dept;
                            return (
                              <button
                                key={dept}
                                type="button"
                                onClick={() => {
                                  setSelectedDept(dept);
                                  // Phase 2: a pillar now opens its
                                  // display service (Hamrah→همراه,
                                  // Khoraak→غذا, Pezeshk→سلامت).
                                  openSixService(
                                    dept === 'Asa Khoraak'
                                      ? 'ghaza'
                                      : dept === 'Asa Pezeshk'
                                        ? 'salamat'
                                        : 'hamrah'
                                  );
                                }}
                                className={`w-full text-start px-3 py-2.5 border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                  active
                                    ? 'bg-[var(--asa-gold)]/15 border-[var(--asa-gold)] text-[var(--asa-ink)]'
                                    : 'bg-[var(--asa-bg)]/80 border-white/5 hover:border-[var(--asa-gold)]/45 text-[var(--asa-muted)] hover:text-[var(--asa-ink)]'
                                }`}
                              >
                                <span className="text-xs font-medium truncate">
                                  {label}
                                </span>
                                <ChevronSeparator className="w-3.5 h-3.5 text-[var(--asa-gold)] shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Column 2: Family Supermarket & Asa Khoraak Aisles */}
                      <div>
                        <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
                          <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--asa-gold)] font-semibold flex items-center gap-1.5">
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>
                              {c(
                                'header.familySupermarket',
                                '۲. سوپرمارکت و آسا خوراک',
                                '2. Family Supermarket'
                              )}
                            </span>
                          </span>
                          <span className="text-[10px] text-[var(--asa-green-mid)] font-mono">
                            {c('header.zeroMarkupBadge', '۰٪ سود کالا', '0% Markup')}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto no-scrollbar">
                          {GROCERY_CATEGORIES.map((cat) => {
                            const active =
                              activeSection === 'supermarket' &&
                              selectedCategory === cat;
                            const label = isFa ? GROCERY_CAT_FA[cat] : cat;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(cat);
                                  scrollToSection('supermarket');
                                }}
                                className={`w-full text-start px-3 py-2 border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                                  active
                                    ? 'bg-[var(--asa-gold)]/15 border-[var(--asa-gold)] text-[var(--asa-ink)]'
                                    : 'bg-[var(--asa-bg)]/80 border-white/5 hover:border-[var(--asa-gold)]/45 text-[var(--asa-muted)] hover:text-[var(--asa-ink)]'
                                }`}
                              >
                                <span className="text-xs truncate">{label}</span>
                                <ChevronSeparator className="w-3.5 h-3.5 text-[var(--asa-gold)] shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Flyout Footer Bar: Team Videos, Coverage, Admin Panel & Welcome Tour */}
                    <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            scrollToSection('team')
                          }
                          className="px-3 py-1.5 bg-[var(--asa-bg)] border border-white/10 hover:border-[var(--asa-gold)] text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Film className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
                          <span>
                            {c('header.teamVideos', 'ویدیوی همراهان ما', 'Meet Our Stewards')}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            scrollToSection('philosophy')
                          }
                          className="px-3 py-1.5 bg-[var(--asa-bg)] border border-white/10 hover:border-[var(--asa-gold)] text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
                          <span>
                            {c('header.coverageAndFaqs', 'مناطق پوشش و سوالات', 'Coverage & FAQs')}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsFlyoutOpen(false);
                            setIsAdminOpen(true);
                          }}
                          className="px-3 py-1.5 bg-[var(--asa-bg)] border border-[var(--asa-gold)]/40 hover:border-[var(--asa-gold)] text-[var(--asa-gold)] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>
                            {c('header.adminPanel', 'پنل مدیریت (Admin)', 'Admin Panel')}
                          </span>
                        </button>
                      </div>

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 1-Click 'Reorder from Last' Button in Header */}
            <button
              type="button"
              onClick={() => handleReorderFromLast(true)}
              className={`hidden xl:flex px-3 py-2 border items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                reorderToast
                  ? 'bg-[var(--asa-green-mid)] border-[var(--asa-green-mid)] text-[#FFFFFF]'
                  : 'bg-[var(--asa-surface)] border-[var(--asa-gold)]/40 hover:border-[var(--asa-gold)] text-[var(--asa-gold)]'
              }`}
            >
              {reorderToast ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-semibold">
                    {ct('header.reorderRestored')}
                  </span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-medium">
                    {ct('header.reorderFromLast')}
                  </span>
                </>
              )}
            </button>

            {/* Real-Time Order Lifecycle Status Trigger */}
            <button
              onClick={() => setIsTrackingModalOpen(true)}
              className="hidden md:flex px-3 py-2 bg-[var(--asa-surface)] border border-[var(--asa-green-mid)]/60 hover:border-[var(--asa-gold)] text-[var(--asa-ink)] items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <span className="w-2 h-2 rounded-full bg-[var(--asa-green-mid)] animate-pulse" />
              <span className="text-[11px]">{ct('header.liveTrackingPrefix')}</span>
              <span className="text-[11px] text-[var(--asa-gold)] font-semibold">
                {isFa
                  ? stageBadgesFa[activeTrackedOrder.currentStageIndex]
                  : stageBadgesEn[activeTrackedOrder.currentStageIndex]}
              </span>
            </button>

            <button
              onClick={() => setLang(isFa ? 'en' : 'fa')}
              className="hidden sm:flex px-3 py-2 border border-[var(--asa-gold)]/40 text-[var(--asa-gold)] hover:bg-[var(--asa-gold)] hover:text-[var(--asa-on-gold)] transition-colors items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{ct('header.switchLanguageLabel')}</span>
            </button>

            {/* Theme Toggle (Phase 1): colours only, saved per visitor */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={ct('header.themeToggleLabel')}
              title={ct('header.themeToggleLabel')}
              className="hidden sm:flex px-3 py-2 border border-[var(--asa-gold)]/40 text-[var(--asa-gold)] hover:bg-[var(--asa-gold)] hover:text-[var(--asa-on-gold)] transition-colors items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
              <span>
                {theme === 'dark'
                  ? ct('header.themeLight')
                  : ct('header.themeDark')}
              </span>
            </button>
          </nav>

          {/* Zone 3: Primary Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setIsTrackingModalOpen(true)}
              aria-label="Track live order"
              className="md:hidden px-2 py-2 border border-[var(--asa-green-mid)]/60 bg-[var(--asa-surface)] text-[var(--asa-gold)] text-xs flex items-center gap-1 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5 text-[var(--asa-green-mid)]" />
            </button>

            <button
              onClick={() => setLang(isFa ? 'en' : 'fa')}
              className="sm:hidden px-2 py-2 border border-[var(--asa-gold)]/40 text-[var(--asa-gold)] text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Globe className="w-3 h-3" />
              <span>{isFa ? 'EN' : 'فا'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={ct('header.themeToggleLabel')}
              className="sm:hidden px-2 py-2 border border-[var(--asa-gold)]/40 text-[var(--asa-gold)] text-[11px] flex items-center gap-1 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-3 h-3" />
              ) : (
                <Moon className="w-3 h-3" />
              )}
            </button>

            <button
              id="header-order-btn"
              onClick={() => setIsOrderDrawerOpen(true)}
              className="px-3 sm:px-5 py-2 sm:py-2.5 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-[11px] sm:text-xs uppercase tracking-[0.12em] font-semibold flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer shadow-[0_0_25px_rgba(200,169,106,0.28)]"
            >
              <Mic className="w-3.5 h-3.5 hidden sm:inline" />
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="whitespace-nowrap">
                {ct('header.orderDrawerButton')}
              </span>
              <span className="font-mono bg-[var(--asa-bg)] text-[var(--asa-gold)] px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px]">
                {isFa ? totalOrderCount.toLocaleString('fa-IR') : totalOrderCount}
              </span>
              {combinedTotalValue > 0 && (
                <span className="hidden lg:inline font-mono text-[11px] text-[var(--asa-on-gold)]/85 border-s border-[var(--asa-bg)]/25 ps-2">
                  {formatPrice(combinedTotalValue, lang, '', '', currency).amount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Discreet Breadcrumb Trail + Reorder + Admin Panel + Currency Switcher */}
      <div
        aria-label="Breadcrumb and Quick Controls Bar"
        className="sticky top-20 z-30 bg-[var(--asa-bg)]/95 backdrop-blur-md border-b border-white/[0.08] px-3 sm:px-8 lg:px-14 py-2 transition-all"
      >
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-[11px]">
          {/* Breadcrumb Path */}
          <ol className="flex items-center flex-wrap gap-1.5 text-[var(--asa-muted)]">
            <li className="flex items-center gap-1.5 text-[var(--asa-gold)]">
              <Home className="w-3 h-3 shrink-0" />
            </li>
            {breadcrumbItems.map((crumb, idx) => (
              <li key={idx} className="flex items-center gap-1.5">
                {idx > 0 && (
                  <ChevronSeparator className="w-3 h-3 text-white/25 shrink-0" />
                )}
                {crumb.onClick && !crumb.isActive ? (
                  <button
                    onClick={crumb.onClick}
                    className="hover:text-[var(--asa-gold)] transition-colors cursor-pointer"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span
                    className={
                      crumb.isActive
                        ? 'text-[var(--asa-ink)] font-medium border-b border-[var(--asa-gold)]/60 pb-0.5'
                        : 'text-[var(--asa-muted)]'
                    }
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>

          {/* Right/Left: Reorder from Last + Admin Dashboard + Welcome Tour + Multi-Currency Toggle */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Reorder from Last Button (Visible on tablet/mobile where xl header button is hidden) */}
            <button
              type="button"
              onClick={() => handleReorderFromLast(true)}
              className="xl:hidden px-2.5 py-1 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 hover:border-[var(--asa-gold)] text-[var(--asa-gold)] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isFa ? 'تکرار سفارش قبلی' : 'Reorder Last'}</span>
            </button>

            {/* User Sign Up / Login / Profile Trigger */}
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="px-2.5 py-1 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/55 hover:bg-[var(--asa-gold)] hover:text-[var(--asa-on-gold)] text-[var(--asa-ink)] flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
            >
              <User className="w-3 h-3 text-[var(--asa-gold)]" />
              <span>
                {currentUser
                  ? `${ct('header.myAccountPrefix')} (${currentUser.fullName.split(' ')[0]})`
                  : ct('header.signInOrJoin')}
              </span>
            </button>

            {/* Companion Field View Trigger (Phase D, companions only) */}
            {sessionRole === 'companion' && (
              <button
                type="button"
                onClick={() => setIsFieldViewOpen(true)}
                className="px-2.5 py-1 bg-[var(--asa-green)] border border-[var(--asa-green)]/60 hover:bg-[var(--asa-green)] hover:text-[var(--asa-on-gold)] text-[#FFFFFF] flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
              >
                <ClipboardList className="w-3 h-3" />
                <span>{ct('header.fieldView')}</span>
              </button>
            )}

            {/* Admin Dashboard Trigger */}
            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="px-2.5 py-1 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 hover:bg-[var(--asa-gold)] hover:text-[var(--asa-on-gold)] text-[var(--asa-gold)] flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
            >
              <Settings className="w-3 h-3" />
              <span>{ct('header.adminPanel')}</span>
            </button>

            {/* Live Supermarket Price Sync Status Badge */}
            {latestSyncReport && (
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                className="hidden lg:inline-flex px-2.5 py-1 bg-[var(--asa-surface)] border border-[var(--asa-green-mid)]/60 hover:border-[var(--asa-gold)] text-[var(--asa-green-bright)] items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3 text-[var(--asa-gold)]" />
                <span>
                  {contentGet(
                    'header.livePricesConnected',
                    t('header.livePricesConnected', {
                      count: latestSyncReport.connectedStoresCount,
                    })
                  ).replace(
                    '{count}',
                    String(latestSyncReport.connectedStoresCount)
                  )}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadStandaloneHtml}
              className="px-2.5 py-1 bg-[var(--asa-surface)] border border-[var(--asa-green-mid)]/70 hover:bg-[var(--asa-gold)] hover:text-[var(--asa-on-gold)] hover:border-[var(--asa-gold)] text-[var(--asa-green-bright)] inline-flex items-center gap-1.5 transition-colors cursor-pointer font-medium"
            >
              <Download className="w-3 h-3 text-[var(--asa-gold)]" />
              <span>{ct('header.standaloneHtml')}</span>
            </button>

            {/* Multi-Currency Toggle */}
            <div className="inline-flex items-center bg-[var(--asa-surface)] border border-white/15 p-0.5">
              {currencies.map((code) => {
                const active = currency === code;
                const label =
                  code === 'USD'
                    ? isFa
                      ? 'دلار ($)'
                      : 'USD ($)'
                    : code === 'EUR'
                    ? isFa
                      ? 'یورو (€)'
                      : 'EUR (€)'
                    : isFa
                    ? 'ریال (IRR)'
                    : 'Rial (IRR)';
                return (
                  <button
                    key={code}
                    onClick={() => setCurrency(code)}
                    className={`px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-mono transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--asa-gold)] text-[var(--asa-on-gold)] font-bold shadow-sm'
                        : 'text-[var(--asa-muted)] hover:text-[var(--asa-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Hero — Fix Package Phase 1: family photo, brand name, ONE slogan,
          the six service names, ONE consultation CTA and a trust strip.
          Nothing else lives here: no express checkout, no extra CTAs,
          no metrics strip, no pre-filled cart. */}
      <section
        id="hero"
        className="relative overflow-hidden border-b border-white/10"
      >
        <div className="relative max-w-[1440px] mx-auto w-full px-4 sm:px-8 lg:px-14 py-12 sm:py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Copy (7 Cols) */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="lg:col-span-7 space-y-6 sm:space-y-7"
            >
              {/* Brand name + the site's single slogan */}
              <div className="space-y-3">
                <span className="font-serif text-lg sm:text-xl tracking-[0.14em] text-[var(--asa-ink)] block leading-none">
                  {c('brand.name', siteConfig.brandNameFa, siteConfig.brandNameEn)}
                </span>
                <span className="inline-flex items-center gap-2 text-[var(--asa-gold)] font-semibold tracking-[0.08em] text-sm sm:text-base">
                  <Sparkles className="w-4 h-4" />
                  {c(
                    'brand.motto',
                    siteConfig.brandMottoFa,
                    siteConfig.brandMottoEn
                  )}
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl leading-[1.15] tracking-tight text-[var(--asa-ink)]">
                {c('hero.title', siteConfig.heroTitleFa, siteConfig.heroTitleEn)}{' '}
                <span className="italic font-normal text-[var(--asa-gold)]">
                  {c(
                    'hero.highlight',
                    siteConfig.heroHighlightFa,
                    siteConfig.heroHighlightEn
                  )}
                </span>
              </h1>

              <p className="text-sm sm:text-lg text-[var(--asa-muted)] max-w-xl leading-relaxed">
                {c(
                  'hero.subtitle',
                  siteConfig.heroSubtitleFa,
                  siteConfig.heroSubtitleEn
                )}
              </p>

              {/* The six services — a readable row that is also the
                  anchor path into the services section */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm sm:text-base font-medium text-[var(--asa-green)]">
                {ct('hero.serviceNames')
                  .split('·')
                  .map((name) => name.trim())
                  .filter(Boolean)
                  .map((name, idx, arr) => (
                    <span key={name} className="inline-flex items-center gap-2">
                      <a
                        href="#services"
                        onClick={(e) => {
                          e.preventDefault();
                          // Phase 2: each name opens its own service
                          // in the six-services selector below. The
                          // canonical slug order matches the name order
                          // in both languages (see sixServices.ts).
                          const slug = SIX_SERVICE_SLUGS[idx];
                          if (slug) openSixService(slug);
                          else scrollToSection('services');
                        }}
                        className="hover:text-[var(--asa-gold)] transition-colors"
                      >
                        {name}
                      </a>
                      {idx < arr.length - 1 && (
                        <span className="text-[var(--asa-gold)]">·</span>
                      )}
                    </span>
                  ))}
              </div>

              {/* ONE call to action: request a consultation. It opens the
                  existing request flow (the order drawer, whose submissions
                  become 'request' orders for manual follow-up); the
                  dedicated consultation form page arrives in Phase 4. */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setIsOrderDrawerOpen(true)}
                  className="px-6 sm:px-8 py-4 bg-[var(--asa-gold)] hover:bg-[var(--asa-gold-bright)] text-[var(--asa-on-gold)] text-sm uppercase tracking-[0.15em] font-semibold inline-flex items-center gap-2 transition-all shadow-[0_10px_30px_-8px_rgba(193,154,61,0.55)] cursor-pointer"
                >
                  <span>
                    {c('hero.consultCta', 'درخواست مشاوره', 'Request Consultation')}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

              {/* Trust strip */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs sm:text-sm text-[var(--asa-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[var(--asa-green)]" />
                  {c(
                    'hero.trustDistricts',
                    'مناطق ۱ تا ۶ تهران',
                    'Tehran districts 1–6'
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4 text-[var(--asa-green)]" />
                  {c(
                    'hero.trustCompanion',
                    'همراه انسانی',
                    'Human companionship'
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[var(--asa-green)]" />
                  {c(
                    'hero.trustReport',
                    'گزارش تصویری بعد از هر ملاقات',
                    'Photo report after every visit'
                  )}
                </span>
              </div>
            </motion.div>

            {/* Family photo (5 Cols) — AI-generated for ASA (Phase 1):
                an Iranian family at home in Tehran, mid-life parents and
                their adult daughter with an ASA companion; warm daylight,
                no elderly people, per the locked imagery rule. */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className="lg:col-span-5"
            >
              <div className="relative overflow-hidden rounded-md border border-[var(--asa-gold)]/35 shadow-[0_30px_60px_-20px_rgba(22,33,29,0.35)]">
                <motion.img
                  initial={{ scale: 1.08 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 8, ease: 'easeOut' }}
                  src={heroImage}
                  alt={
                    isFa
                      ? 'خانواده‌ای ایرانی در خانه‌ای روشن در تهران، در کنار همراه آسا'
                      : 'An Iranian family at home in Tehran with their ASA companion'
                  }
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center aspect-[4/3]"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Main Content Part 1: Fix Package Phase 2 — the six-services
          selector (display model) with in-place expansion. Ordering
          still runs on the technical services via the drawer. */}
      <div>
        <ServicesSection
          lang={lang}
          openSlug={openSixSlug}
          onOpenSlugChange={setOpenSixSlug}
          onRequestConsultation={handleSixConsultation}
        />
      </div>

      {/* Main Content Part 2: Streamlined Asa Khoraak & Online Family Supermarket */}
      <div>
        <SupermarketSection
          lang={lang}
          currency={currency}
          products={productsCatalog}
          cartQuantities={cartQuantities}
          onUpdateQuantity={handleUpdateQuantity}
          onAddBundle={handleAddBundle}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />
      </div>

      {/* Main Content Part 2.5: Monthly Peace-of-Mind Subscriptions, Zero-Markup Calculator, Occasions & Receipt Proof Lightbox */}
      <FamilyPeaceSuite
        lang={lang}
        currency={currency}
        onStartWithPackage={handleStartWithPackage}
        onEnrollSubscription={(tier: PeaceSubscriptionTier) => {
          setSelectedServiceIds(tier.serviceIdsToEnroll);
          setCartQuantities(tier.productIdsToEnroll);
          setIsOrderDrawerOpen(true);
        }}
        onScheduleOccasionGift={(occ: SavedFamilyOccasion) => {
          setSelectedServiceIds((prev) =>
            prev.includes('asa-h-04') ? prev : [...prev, 'asa-h-04']
          );
          setCartQuantities((prev) => ({
            ...prev,
            'prd-05': (prev['prd-05'] || 0) + 1,
            'prd-15': (prev['prd-15'] || 0) + 1,
          }));
          setIsOrderDrawerOpen(true);
        }}
        onOpenParentProfile={() => setIsParentProfileOpen(true)}
      />

      {/* Main Content Part 3: Meet Our Stewards Video Grid */}
      <TeamSection lang={lang} />

      {/* Main Content Part 4: Operational Coverage Checker, Sample Family Update, Testimonials & FAQs */}
      <section
        id="philosophy"
        className="py-16 sm:py-20 px-4 sm:px-8 lg:px-14 max-w-[1440px] mx-auto border-t border-white/10 space-y-16 sm:space-y-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Operational Coverage Checker (6 Cols) */}
          <div className="lg:col-span-6 bg-[var(--asa-surface)] border border-white/10 p-5 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[var(--asa-gold)] mb-2">
                <MapPin className="w-4 h-4" />
                <span>
                  {c(
                    'coverage.eyebrow',
                    'محدوده فعلی عملیات آسا (تهران)',
                    'Current Operational Coverage (Tehran)'
                  )}
                </span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mb-3">
                {c(
                  'coverage.title',
                  'بررسی سریع محله خانواده (در حال حاضر فعال در تهران)',
                  'Check Your Family’s Neighborhood (Currently Active in Tehran)'
                )}
              </h3>

              <input
                type="text"
                value={neighborhoodQuery}
                onChange={(e) => setNeighborhoodQuery(e.target.value)}
                placeholder={c(
                  'coverage.searchPlaceholder',
                  'جستجوی محله (مثلاً: زعفرانیه، نیاوران، سعادت‌آباد، ونک)...',
                  'Type a neighborhood (e.g., Zafaranieh, Niavaran, Vanak)...'
                )}
                className="w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-4 py-2.5 text-sm text-[var(--asa-ink)] placeholder-[var(--asa-muted)]/60 outline-none mb-4"
              />

              {neighborhoodQuery.trim() !== '' && (
                <div className="mb-4 p-3.5 bg-[var(--asa-bg)] border border-[var(--asa-gold)]/40 text-xs">
                  {matchedNeighborhoodZone ? (
                    <div className="flex items-start gap-2 text-[var(--asa-green-mid)]">
                      <Check className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[var(--asa-ink)] font-semibold">
                          {c('coverage.activePrefix', 'تحت پوشش فعال: ', 'Active Coverage: ')}
                          {isFa
                            ? matchedNeighborhoodZone.nameFa
                            : matchedNeighborhoodZone.nameEn}
                        </p>
                        <p className="text-[var(--asa-muted)]">
                          {isFa
                            ? matchedNeighborhoodZone.responseTimeFa
                            : matchedNeighborhoodZone.responseTimeEn}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <p className="text-[var(--asa-gold)]">
                        {c('coverage.expansionPrefix', 'محله «', '"')}
                        {neighborhoodQuery}
                        {c(
                          'coverage.expansionSuffix',
                          '» در فاز بعدی توسعه آسا در تهران قرار دارد.',
                          '" is in our upcoming Tehran expansion phase.'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setWaitlistDistrictCode(undefined);
                          setIsWaitlistModalOpen(true);
                        }}
                        className="px-3 py-1.5 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
                      >
                        {c(
                          'coverage.waitlistCta',
                          'ثبت در فهرست انتظار محله ←',
                          'Join District Waitlist →'
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
                {TEHRAN_SERVICE_ZONES.slice(0, 4).map((zone) => {
                  const active = zone.id === selectedZoneId;
                  return (
                    <button
                      key={zone.id}
                      onClick={() => setSelectedZoneId(zone.id)}
                      className={`p-3 text-start border transition-all cursor-pointer ${
                        active
                          ? 'bg-[var(--asa-gold)]/15 border-[var(--asa-gold)] text-[var(--asa-ink)]'
                          : 'bg-[var(--asa-bg)] border-white/10 text-[var(--asa-muted)] hover:border-white/25'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[var(--asa-ink)] truncate">
                        {isFa ? zone.nameFa : zone.nameEn}
                      </p>
                      <p className="text-[11px] text-[var(--asa-gold)]">
                        {isFa ? zone.districtFa : zone.districtEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[var(--asa-bg)] border border-white/10 p-3.5 text-xs space-y-2.5">
              <div>
                <p className="text-[var(--asa-gold)] font-medium mb-1">
                  {isFa
                    ? activeTehranZone.responseTimeFa
                    : activeTehranZone.responseTimeEn}
                </p>
                <p className="text-[var(--asa-muted)] truncate">
                  {isFa
                    ? activeTehranZone.partnerClinicsFa
                    : activeTehranZone.partnerClinicsEn}
                </p>
              </div>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--asa-muted)]">
                  {c(
                    'coverage.outsidePrompt',
                    'محله والدین شما خارج از مناطق ۱ تا ۶ است؟',
                    'Parents live outside Districts 1–6?'
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setWaitlistDistrictCode(undefined);
                    setIsWaitlistModalOpen(true);
                  }}
                  className="text-[var(--asa-gold)] hover:underline font-semibold text-xs cursor-pointer"
                >
                  {c(
                    'coverage.waitlistCtaLong',
                    'ثبت در فهرست انتظار افتتاح محله ←',
                    'Join Expansion Waitlist →'
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Sample Factual Family Update Showcase (6 Cols) */}
          <div className="lg:col-span-6 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/35 p-5 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs uppercase tracking-[0.18em] text-[var(--asa-gold)] flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4" />
                  <span>
                    {c(
                      'familyUpdate.eyebrow',
                      'نمونه «گزارش واقعی خانواده»',
                      'Sample Factual Family Update'
                    )}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-[var(--asa-green-mid)] bg-[var(--asa-green-mid)]/15 px-2.5 py-0.5 border border-[var(--asa-green-mid)]/30">
                  {c('familyUpdate.badge', 'پس از هر خدمت', 'After Every Visit')}
                </span>
              </div>

              <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mb-4">
                {c(
                  'familyUpdate.title',
                  'گزارش مستند به همراه تصویر فاکتور رسمی',
                  'Documented Summary & Official Store Receipt'
                )}
              </h3>

              <div className="bg-[var(--asa-bg)] border border-white/15 p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-[var(--asa-gold)] font-mono">
                    REF: ASA-849201 ·{' '}
                    {c(
                      'familyUpdate.sampleFamily',
                      'خانواده نمونه (زعفرانیه)',
                      'Sample family (Zafaranieh)'
                    )}
                  </span>
                  <span className="text-[11px] text-[var(--asa-green-mid)]">
                    {c('familyUpdate.verified', 'تاییدشده', 'Verified')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                  <div className="bg-[var(--asa-surface)] p-2.5 border border-white/5">
                    <span className="text-[var(--asa-muted)] block">
                      {c('familyUpdate.visitTimeLabel', 'ساعت حضور:', 'Visit Time:')}
                    </span>
                    <span className="font-mono text-[var(--asa-ink)]">
                      14:10 – 16:05 IRST
                    </span>
                  </div>
                  <div className="bg-[var(--asa-surface)] p-2.5 border border-white/5">
                    <span className="text-[var(--asa-muted)] block">
                      {c('familyUpdate.receiptLabel', 'فاکتور رسمی فروشگاه:', 'Store Receipt:')}
                    </span>
                    <span className="font-mono text-[var(--asa-gold)]">
                      {c('familyUpdate.receiptValue', 'پیوست شده (۱۰۰٪ منطبق)', 'Attached (100% Match)')}
                    </span>
                  </div>
                </div>

                <p className="text-[var(--asa-ink)]/85 leading-relaxed">
                  {c(
                    'familyUpdate.body',
                    'تمامی اقلام میوه دست‌چین، لبنیات و بسته‌های کم‌نمک «آسا خوراک» در یخچال چیده شد و برگه نوبت کلینیک چشم‌پزشکی روز سه‌شنبه تحویل گردید.',
                    'All hand-picked produce, dairy, and dated low-sodium Asa Khoraak meals were arranged in the fridge, and Tuesday’s clinic appointment slip was confirmed.'
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="text-[var(--asa-muted)]">
                {c(
                  'familyUpdate.channels',
                  'ارسال از طریق پنل، واتساپ و ایمیل',
                  'Sent via Portal, WhatsApp & Email'
                )}
              </span>
              <button
                onClick={() => setIsTrackingModalOpen(true)}
                className="text-[var(--asa-gold)] hover:underline font-medium cursor-pointer"
              >
                {c('familyUpdate.trackerCta', 'مشاهده رهگیری زنده ←', 'Open Live Tracker →')}
              </button>
            </div>
          </div>
        </div>

        {/* Social Proof: Verified Diaspora Testimonials */}
        <div className="border-t border-white/10 pt-14 sm:pt-16">
          <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mb-8 flex items-center gap-2.5">
            <Quote className="w-5 h-5 text-[var(--asa-gold)]" />
            <span>
              {c(
                'testimonials.title',
                'تجربه خانواده‌ها با آسا',
                'What Families Say About ASA'
              )}
            </span>
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {CLIENT_TESTIMONIALS.map((t, idx) => {
              const quote = c(`testimonials.t${idx + 1}.quote`, t.quoteFa, t.quote);
              const author = c(`testimonials.t${idx + 1}.author`, t.authorFa, t.author);
              const role = c(`testimonials.t${idx + 1}.role`, t.roleFa, t.role);
              return (
              <blockquote
                key={idx}
                className="bg-[var(--asa-surface)] border border-[var(--asa-gold)]/30 p-5 sm:p-6 flex flex-col justify-between"
              >
                <p className="font-serif text-sm sm:text-base text-[var(--asa-ink)]/90 leading-relaxed mb-4">
                  {isFa ? quote : `“${quote}”`}
                </p>
                <footer className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                  <div>
                    <strong className="text-[var(--asa-gold)] block">
                      {author}
                    </strong>
                    <span className="text-[var(--asa-muted)]">
                      {role}
                    </span>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-[var(--asa-green-mid)]" />
                </footer>
              </blockquote>
              );
            })}
          </div>
        </div>

        {/* Concise FAQs */}
        <div className="border-t border-white/10 pt-14 sm:pt-16">
          <h3 className="font-serif text-2xl sm:text-3xl text-[var(--asa-ink)] mb-6 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[var(--asa-gold)]" />
            <span>{c('faq.title', 'پرسش‌های متداول', 'Frequently Asked Questions')}</span>
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {ASA_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              const question = c(`faq.q${idx + 1}.question`, faq.qFa, faq.qEn);
              const answer = c(`faq.q${idx + 1}.answer`, faq.aFa, faq.aEn);
              return (
                <div
                  key={idx}
                  className={`bg-[var(--asa-surface)] border transition-colors ${
                    isOpen ? 'border-[var(--asa-gold)]/60' : 'border-white/10'
                  }`}
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="w-full p-4 text-start flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="font-serif text-base sm:text-lg text-[var(--asa-ink)]">
                      {question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--asa-gold)] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 text-xs text-[var(--asa-muted)] leading-relaxed border-t border-white/5">
                      {answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer — Brand Identity without Tehran beside Logo */}
      <footer className="bg-[var(--asa-bg-deep)] border-t border-white/10 py-12 px-4 sm:px-8 lg:px-14">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={asaBrandLogo}
              alt="Asa Brand Crest"
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-cover border border-[var(--asa-gold)]/45 shrink-0"
            />
            <div>
              <span className="font-serif text-lg sm:text-xl tracking-[0.12em] text-[var(--asa-ink)] block">
                {c('brand.name', siteConfig.brandNameFa, siteConfig.brandNameEn)}
              </span>
              <p className="text-xs text-[var(--asa-muted)]">
                {isFa
                  ? `آسا همراه · آسا غذا · آسا سلامت · آسا نشاط · آسا خانه · آسا گزارش (${c(
                      'brand.coverageNote',
                      siteConfig.operationalCityNoteFa,
                      siteConfig.operationalCityNoteEn
                    )})`
                  : `Asa Hamrah · Asa Ghaza · Asa Salamat · Asa Neshat · Asa Khaneh · Asa Gozaresh (${c(
                      'brand.coverageNote',
                      siteConfig.operationalCityNoteFa,
                      siteConfig.operationalCityNoteEn
                    )})`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--asa-muted)]">
            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="hover:text-[var(--asa-gold)] transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
              <span>{isFa ? 'پنل مدیریت سایت' : 'Admin Dashboard'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleReorderFromLast(true)}
              className="hover:text-[var(--asa-gold)] transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
              <span>{isFa ? 'تکرار آخرین سفارش' : 'Reorder from Last'}</span>
            </button>
            <button
              onClick={() => setIsTrackingModalOpen(true)}
              className="hover:text-[var(--asa-gold)] transition-colors cursor-pointer"
            >
              {isFa ? 'رهگیری زنده سفارش' : 'Live Order Tracker'}
            </button>
            <button
              onClick={() => setIsOrderDrawerOpen(true)}
              className="text-[var(--asa-gold)] hover:underline cursor-pointer flex items-center gap-1.5 font-semibold"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>
                {isFa
                  ? `تکمیل سفارش (${
                      formatPrice(combinedTotalValue, lang, '', '', currency)
                        .amount
                    })`
                  : `Checkout (${
                      formatPrice(combinedTotalValue, lang, '', '', currency)
                        .amount
                    })`}
              </span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Quick-Action Bar (For Phone Screens) */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--asa-bg)]/96 backdrop-blur-xl border-t border-[var(--asa-gold)]/35 px-3 py-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleReorderFromLast(true)}
          className="px-2.5 py-2 bg-[var(--asa-surface)] border border-[var(--asa-gold)]/45 text-[var(--asa-gold)] text-[11px] flex items-center gap-1 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isFa ? 'تکرار سفارش' : 'Reorder'}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsAdminOpen(true)}
          className="px-2.5 py-2 bg-[var(--asa-surface)] border border-white/15 text-[var(--asa-muted)] text-[11px] flex items-center gap-1 shrink-0"
        >
          <Settings className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
          <span>{isFa ? 'مدیریت' : 'Admin'}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsOrderDrawerOpen(true)}
          className="flex-1 py-2 px-3 bg-[var(--asa-gold)] text-[var(--asa-on-gold)] text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>
            {isFa
              ? `سبد (${totalOrderCount.toLocaleString('fa-IR')}) · ${
                  formatPrice(combinedTotalValue, lang, '', '', currency).amount
                }`
              : `Cart (${totalOrderCount}) · ${
                  formatPrice(combinedTotalValue, lang, '', '', currency).amount
                }`}
          </span>
        </button>
      </div>

      {/* Unified Slide-Over Order Drawer with Reorder, Dietary Textarea, 3 Payment Gateways & Voice-to-Cart */}
      <OrderDrawer
        lang={lang}
        currency={currency}
        onSelectCurrency={setCurrency}
        isOpen={isOrderDrawerOpen}
        onClose={() => setIsOrderDrawerOpen(false)}
        servicesCatalog={servicesCatalog}
        productsCatalog={productsCatalog}
        selectedServices={selectedServices}
        onAddService={handleAddServiceOnly}
        onRemoveService={handleRemoveService}
        selectedPackage={selectedPackage}
        onRemovePackage={() => setSelectedPackage(null)}
        cartProducts={cartProducts}
        onUpdateProductQuantity={handleUpdateQuantity}
        onClearAll={handleClearAll}
        lastOrder={lastOrder}
        onReorderFromLast={() => handleReorderFromLast(false)}
        paymentGateways={paymentGateways}
        parentProfile={parentProfile}
        onCreateOrder={handleCreateOrder}
        onOrderDispatched={(details) => {
          // Phase C: the real order(s) already exist in Supabase at
          // this point (created by handleCreateOrder, with the
          // database-issued reference code in details). What remains
          // here is purely local bookkeeping: the reorder snapshot and
          // the live-tracking modal's view of the just-placed order.
          setLastOrder({
            referenceCode: details.referenceCode,
            dateLabelFa: 'همین الان',
            dateLabelEn: 'Just Now',
            serviceIds: [...selectedServiceIds],
            productQuantities: { ...cartQuantities },
            specialInstructions: details.specialInstructions,
            recipientName: details.recipientName,
            residenceAddress: details.residenceAddress,
            personalMessageCard: details.personalMessageCard,
          });
          const liveReceiptItems = [
            ...cartProducts.map(({ product, quantity }) => ({
              nameFa: product.nameFa,
              nameEn: product.name,
              qtyLabelFa: `${quantity.toLocaleString('fa-IR')} × ${product.unitSizeFa}`,
              qtyLabelEn: `${quantity} × ${product.unitSize}`,
              priceUsd: product.price * quantity,
            })),
            ...selectedServices.map((srv) => ({
              nameFa: srv.titleFa,
              nameEn: srv.title,
              qtyLabelFa: 'خدمت تخصصی آسا',
              qtyLabelEn: 'ASA Service',
              priceUsd: srv.price,
            })),
          ];
          setActiveTrackedOrder({
            referenceCode: details.referenceCode,
            residenceAddress: details.residenceAddress,
            deliveryWindow: details.deliveryWindow,
            itemsCount: totalOrderCount,
            currentStageIndex: 0,
            createdAt: 'Just Now',
            recipientName: details.recipientName,
            passThroughTotalUsd: details.passThroughTotalUsd,
            asaServiceFeeUsd: details.asaServiceFeeUsd,
            personalMessageCard: details.personalMessageCard,
            stewardNameFa: 'سهراب فرهمند (همراه ارشد آسا همراه)',
            stewardNameEn: 'Sohrab Farahmand (Senior Steward)',
            receiptItems: liveReceiptItems,
          });
        }}
        onOpenTracking={() => {
          setIsOrderDrawerOpen(false);
          setIsTrackingModalOpen(true);
        }}
        onOpenWaitlistModal={(distCode) => {
          setWaitlistDistrictCode(distCode);
          setIsWaitlistModalOpen(true);
        }}
      />

      {/* Real-Time Order Lifecycle Tracking Modal */}
      <OrderTrackingModal
        lang={lang}
        currency={currency}
        isOpen={isTrackingModalOpen}
        onClose={() => setIsTrackingModalOpen(false)}
        activeOrder={activeTrackedOrder}
        onAdvanceStage={(nextIdx) =>
          setActiveTrackedOrder((prev) => ({
            ...prev,
            currentStageIndex: nextIdx,
          }))
        }
        onSubmitReview={(rev) =>
          setSubmittedReviews((prev) => [
            {
              ...rev,
              id: `rev-${Date.now()}`,
              createdAt: isFa ? 'همین الان' : 'Just Now',
              approved: true,
            },
            ...prev,
          ])
        }
      />

      {/* Floating Concierge Chat & Direct Tehran Coordinator Desk —
          mounted only once revealed (20s or scroll to services, Phase 1) */}
      {isChatVisible && (
        <ConciergeChatWidget
        lang={lang}
        messages={conciergeMessages}
        onSendMessage={(msg) =>
          setConciergeMessages((prev) => [
            ...prev,
            {
              ...msg,
              id: `msg-${Date.now()}`,
              createdAt: isFa ? 'همین الان' : 'Just Now',
              status: 'unread',
            },
          ])
        }
          onOpenAdminInbox={() => setIsAdminOpen(true)}
        />
      )}
    </div>
  );
}
