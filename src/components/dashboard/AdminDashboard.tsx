import React, { useState, useEffect } from 'react';
import { dbAPI } from '../../lib/db';
import type { Booking, Lead, Package, Review, GalleryItem, BlogPost, Settings, UserProfile, Invoice, AppNotification, PromoCode, AddOn } from '../../lib/db';
import { formatCurrency, formatDate } from '../../lib/utils';
import { 
  BarChart3, Calendar, DollarSign, Users, Check, X, ShieldAlert,
  MessageSquare, Image as ImageIcon, BookOpen, Settings as SettingsIcon,
  Plus, Trash2, LogOut, Loader2, Sparkles, CheckCircle2, ChevronRight,
  Printer, FileText, Ticket, Search, CheckCircle
} from 'lucide-react';
import { auth, isConfigValid } from '../../lib/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import FlippingLoader from '../shared/FlippingLoader';

const getPackageSpecificTerms = (packageId: string): string[] => {
  switch (packageId) {
    case 'digital-booth':
      return [
        'Provide reliable Wi-Fi access at the venue location',
        'Minimum 8 x 8 ft Dedicated Space for setup',
        'Standard 110v, 15 amp, 3-prong power supply access point within 20 feet',
        'Provide Coordinator Contact Details for setup and coordination',
        'Allow 1 Hr. Setup time and 30 min dismantling time (included in service)'
      ];
    case 'premium-booth':
      return [
        'Provide reliable Wi-Fi access at the venue location',
        'Minimum 8 x 8 ft Dedicated Space for setup',
        'Standard 110v, 15 amp, 3-prong power supply access point within 20 feet',
        'Provide Coordinator Contact Details for setup and coordination',
        'Allow 1 Hr. Setup time and 30 min dismantling time (included in service)'
      ];
    case '360-booth':
      return [
        'Provide reliable Wi-Fi access at the venue location',
        'Minimum 10 x 10 ft Dedicated Space for setup',
        'Standard 110v, 15 amp, 3-prong power supply access point within 20 feet',
        'Provide Coordinator Contact Details for setup and coordination',
        'Allow 1 Hr. Setup time and 30 min dismantling time (included in service)'
      ];
    case 'glam-ai-booth':
      return [
        'Provide reliable Wi-Fi access at the venue location',
        'Minimum 8 x 8 ft Dedicated Space for setup',
        'Standard 110v, 15 amp, 3-prong power supply access point within 20 feet',
        'Provide Coordinator Contact Details for setup and coordination',
        'Allow 1.5 Hr. Setup time and 45 min dismantling time (included in service)'
      ];
    default:
      return [
        'Provide reliable Wi-Fi access at the venue location',
        'Minimum 8 x 8 ft Dedicated Space for setup',
        'Standard 110v, 15 amp, 3-prong power supply access point within 20 feet',
        'Provide Coordinator Contact Details for setup and coordination',
        'Allow 1 Hr. Setup time and 30 min dismantling time (included in service)'
      ];
  }
};

function getRelativeTime(isoString: string): string {
  if (!isoString) return 'Just now';
  const now = new Date();
  const created = new Date(isoString);
  const diffMs = now.getTime() - created.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} mins ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
}

const getPackageFeatures = (packageName: string) => {
  const name = packageName.toLowerCase();
  if (name.includes('digital')) {
    return [
      'Unlimited capture sessions (photos, GIFs, Boomerangs)',
      'Compact ring light iPad setup',
      'Self-service easy tap interface',
      'Instant SMS, Email & AirDrop sharing',
      'Choice of backdrop',
      'Personal online gallery'
    ];
  } else if (name.includes('365') || name.includes('360')) {
    return [
      'Allows for 1 to 4 guests',
      'Red carpet',
      'Unlimited sessions',
      'Custom video overlay + music',
      'Instant sharing to phone',
      'Professional on-site attendant(s)'
    ];
  } else {
    return [
      'Use professional DSLR camera with lighting',
      'Unlimited Instant Printouts',
      'Custom-designed 2×6 and 4×6 prints',
      'Instant Digital sharing by text, email, airdrop..',
      'Unlimited GIFF\'s, Boomerang’s shared instantly.',
      'Box of fun online props',
      'On-site attendant(s)',
      'Personalized event graphic on all prints',
      'Personal online gallery'
    ];
  }
};

const formatDateDisplay = (dateStr: string) => {
  try {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  } catch (e) {
    return dateStr;
  }
};

export default function AdminDashboard() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('apex_admin_user');
      return saved ? JSON.parse(saved) : null;
    }
    return null;
  });

  const handleSetUser = (profile: UserProfile | null) => {
    setUser(profile);
    if (typeof window !== 'undefined') {
      if (profile) {
        sessionStorage.setItem('apex_admin_user', JSON.stringify(profile));
      } else {
        sessionStorage.removeItem('apex_admin_user');
      }
    }
  };

  const [isLoading, setIsLoading] = useState(() => typeof window !== 'undefined' && sessionStorage.getItem('apex_admin_user') !== null);
  const [loadingMessage, setLoadingMessage] = useState("Accessing Apex Console...");
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState<'analytics' | 'bookings' | 'leads' | 'calendar' | 'packages' | 'reviews' | 'gallery' | 'blog' | 'coupons' | 'settings'>('analytics');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [crmViewMode, setCrmViewMode] = useState<'list' | 'kanban'>('list');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Loaded Data States
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [systemSettings, setSystemSettings] = useState<Settings | null>(null);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);

  // Promo Code Form States
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState<'percentage' | 'fixed'>('percentage');
  const [newPromoValue, setNewPromoValue] = useState<number>(0);
  const [newPromoExpiration, setNewPromoExpiration] = useState('');
  const [newPromoUsageLimit, setNewPromoUsageLimit] = useState<string>('');
  const [newPromoIsActive, setNewPromoIsActive] = useState(true);

  // System Settings Form States
  const [settingsCompanyName, setSettingsCompanyName] = useState('');
  const [settingsContactEmail, setSettingsContactEmail] = useState('');
  const [settingsContactPhone, setSettingsContactPhone] = useState('');
  const [settingsAddress, setSettingsAddress] = useState('');
  const [settingsTaxRate, setSettingsTaxRate] = useState<number>(8.0);
  const [settingsPaymentStructure, setSettingsPaymentStructure] = useState<'full' | 'percentage' | 'fixed'>('percentage');
  const [settingsPaymentValue, setSettingsPaymentValue] = useState<number>(50);

  // Form States
  const [newBlog, setNewBlog] = useState({ title: '', slug: '', excerpt: '', content: '', coverImage: '' });
  const [newGallery, setNewGallery] = useState({ title: '', imageUrl: '', category: 'wedding' as GalleryItem['category'] });
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [newBlockedReason, setNewBlockedReason] = useState('');

  // Invoice Modal States
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedInvoiceBooking, setSelectedInvoiceBooking] = useState<Booking | null>(null);
  const [selectedBookingPapers, setSelectedBookingPapers] = useState<Booking | null>(null);

  // Manual Lead Creation States
  const [isAddLeadModalOpen, setIsAddLeadModalOpen] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadEmail, setNewLeadEmail] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadType, setNewLeadType] = useState('Corporate');
  const [newLeadDate, setNewLeadDate] = useState('');
  const [newLeadNotes, setNewLeadNotes] = useState('');

  // Convert Lead to Booking States
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [convertingLead, setConvertingLead] = useState<Lead | null>(null);
  const [convVenueName, setConvVenueName] = useState('');
  const [convVenueAddress, setConvVenueAddress] = useState('');
  const [convEventTime, setConvEventTime] = useState('7:00 PM - 10:00 PM');
  const [convPackageId, setConvPackageId] = useState('');
  const [convAddOns, setConvAddOns] = useState<AddOn[]>([]);
  const [convCustomPrice, setConvCustomPrice] = useState<number>(0);
  const [convStatus, setConvStatus] = useState<Booking['status']>('confirmed');

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    setLoadingMessage("Authenticating admin console credentials...");

    try {
      if (isConfigValid && auth) {
        try {
          const userCredential = await signInWithEmailAndPassword(auth, email, password);
          const profile = await dbAPI.getUserProfile(userCredential.user.uid);
          
          if (profile) {
            if (profile.role !== 'admin') {
              await signOut(auth);
              alert("Access denied. You do not have administrator permissions.");
              setIsLoading(false);
              return;
            }
            handleSetUser(profile);
          } else {
            // Check by email fallback in Firestore
            const users = await dbAPI.getAllUsers();
            const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
            if (existing) {
              if (existing.role !== 'admin') {
                await signOut(auth);
                alert("Access denied. You do not have administrator permissions.");
                setIsLoading(false);
                return;
              }
              const updatedProfile = { ...existing, uid: userCredential.user.uid };
              await dbAPI.saveUserProfile(updatedProfile);
              handleSetUser(updatedProfile);
            } else {
              // New admin profile configuration
              const newAdmin: UserProfile = {
                uid: userCredential.user.uid,
                email: email,
                displayName: 'Administrator',
                role: 'admin',
                createdAt: new Date().toISOString()
              };
              await dbAPI.saveUserProfile(newAdmin);
              handleSetUser(newAdmin);
            }
          }
        } catch (authErr: any) {
          console.warn("Admin Auth sign in failed, checking first-time registration:", authErr);
          
          if (email.toLowerCase() === 'admin@apexsnaps.com') {
            try {
              const userCredential = await createUserWithEmailAndPassword(auth, email, password);
              const adminProfile: UserProfile = {
                uid: userCredential.user.uid,
                email: email,
                displayName: 'Alexander Apex',
                role: 'admin',
                createdAt: new Date().toISOString()
              };
              await dbAPI.saveUserProfile(adminProfile);
              handleSetUser(adminProfile);
              alert("Admin account initialized successfully in Firebase Auth!");
            } catch (regErr) {
              console.error("Admin registration failed:", regErr);
              alert("Authentication failed. Please verify your credentials.");
              setIsLoading(false);
            }
          } else {
            alert("Invalid administrator credentials.");
            setIsLoading(false);
          }
        }
      } else {
        handleSetUser({
          uid: 'admin-' + Math.floor(Math.random() * 10000),
          email: email,
          displayName: 'Alexander Apex',
          role: 'admin',
          createdAt: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error("Unexpected login error:", err);
      setIsLoading(false);
    }
  };

  // Load Data
  const loadDashboardData = async () => {
    setIsLoading(true);
    setLoadingMessage("Synchronizing console datasets...");
    try {
      const [bkList, ldList, pkgList, revList, galList, blgList, setVal, availList, promoList] = await Promise.all([
        dbAPI.getBookings(),
        dbAPI.getLeads(),
        dbAPI.getPackages(),
        dbAPI.getReviews(false),
        dbAPI.getGalleryItems(),
        dbAPI.getBlogPosts(false),
        dbAPI.getSettings(),
        dbAPI.getAvailability(),
        dbAPI.getPromoCodes()
      ]);

      setBookings(bkList);
      setLeads(ldList);
      setPackages(pkgList);
      setReviews(revList);
      setGallery(galList);
      setBlogs(blgList);
      setSystemSettings(setVal);
      setBlockedDates(availList.filter(a => a.isBooked).map(a => a.id));
      setPromoCodes(promoList);
    } catch (err) {
      console.error("Error loading admin dashboard datasets:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadDashboardData();

      // Subscribe to real-time notifications
      const unsubscribe = dbAPI.subscribeToNotifications((updatedNotifs) => {
        setNotifications(updatedNotifs);
      });

      return () => {
        unsubscribe();
      };
    }
  }, [user]);

  useEffect(() => {
    if (systemSettings) {
      setSettingsCompanyName(systemSettings.companyName || '');
      setSettingsContactEmail(systemSettings.contactEmail || '');
      setSettingsContactPhone(systemSettings.contactPhone || '');
      setSettingsAddress(systemSettings.address || '');
      setSettingsTaxRate(systemSettings.taxRate !== undefined ? systemSettings.taxRate : 8.0);
      setSettingsPaymentStructure(systemSettings.paymentStructure || 'percentage');
      setSettingsPaymentValue(systemSettings.paymentValue !== undefined ? systemSettings.paymentValue : 50);
    }
  }, [systemSettings]);

  useEffect(() => {
    if (isConfigValid && auth) {
      setIsLoading(true);
      setLoadingMessage("Checking admin authorization status...");
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          const profile = await dbAPI.getUserProfile(firebaseUser.uid);
          if (profile && profile.role === 'admin') {
            handleSetUser(profile);
          } else {
            handleSetUser(null);
            setIsLoading(false);
          }
        } else {
          handleSetUser(null);
          setIsLoading(false);
        }
      });
      return () => unsubscribe();
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-hide toast messages
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Calculations
  const totalRevenue = bookings
    .filter(b => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const pendingBookingsCount = bookings.filter(b => b.status === 'pending').length;
  const activeLeadsCount = leads.filter(l => l.status !== 'converted' && l.status !== 'lost').length;

  const handleUpdateBookingStatus = async (bookingId: string, status: Booking['status']) => {
    await dbAPI.updateBookingStatus(bookingId, status);
    const bk = bookings.find(b => b.id === bookingId);
    if (bk) {
      if (status === 'completed') {
        setToastMessage(`✉️ Final Invoice Receipt email sent to ${bk.customerEmail}!`);
        await dbAPI.createNotification(`Event receipt and thank you email sent to ${bk.customerName}`);
      } else if (status === 'confirmed') {
        setToastMessage(`✉️ Booking confirmation and invoice sent to ${bk.customerEmail}!`);
        await dbAPI.createNotification(`Booking confirmation email sent to ${bk.customerName}`);
      }
    }
    loadDashboardData();
  };

  const handleUpdateBookingPrice = async (bookingId: string, newPrice: number) => {
    await dbAPI.updateBookingPrice(bookingId, newPrice);
    loadDashboardData();
  };

  const handleUpdatePricingDetails = async (bookingId: string) => {
    const pkgEl = document.getElementById(`pkg-${bookingId}`) as HTMLInputElement;
    const addonsEl = document.getElementById(`addons-${bookingId}`) as HTMLInputElement;
    const taxEl = document.getElementById(`tax-${bookingId}`) as HTMLInputElement;

    if (pkgEl && addonsEl && taxEl) {
      const packagePrice = Number(pkgEl.value) || 0;
      const addonsPrice = Number(addonsEl.value) || 0;
      const taxRate = Number(taxEl.value) || 0;

      await dbAPI.updateBookingPricingDetails(bookingId, packagePrice, addonsPrice, taxRate);
      setToastMessage("💰 Pricing updated & revised confirmation sent to client!");
      loadDashboardData();
    }
  };

  const handleViewInvoice = async (booking: Booking) => {
    try {
      const invoices = await dbAPI.getInvoices();
      const inv = invoices.find(i => i.bookingId === booking.id || i.id === booking.invoiceId);
      if (inv) {
        setSelectedInvoice(inv);
        setSelectedInvoiceBooking(booking);
      } else {
        alert("Invoice not found for this booking.");
      }
    } catch (err) {
      console.error("Error loading invoice:", err);
    }
  };

  const handleUpdateLeadStatus = async (leadId: string, status: Lead['status']) => {
    await dbAPI.updateLeadStatus(leadId, status);
    loadDashboardData();
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName || !newLeadEmail || !newLeadPhone) {
      alert("Name, Email, and Phone are required.");
      return;
    }
    await dbAPI.createLead({
      name: newLeadName,
      email: newLeadEmail,
      phone: newLeadPhone,
      eventType: newLeadType || undefined,
      eventDate: newLeadDate || undefined,
      notes: newLeadNotes || undefined
    });
    // Reset Form
    setNewLeadName('');
    setNewLeadEmail('');
    setNewLeadPhone('');
    setNewLeadType('Corporate');
    setNewLeadDate('');
    setNewLeadNotes('');
    setIsAddLeadModalOpen(false);
    loadDashboardData();
  };

  const handleOpenConvertModal = (lead: Lead) => {
    setConvertingLead(lead);
    setConvVenueName('');
    setConvVenueAddress('');
    setConvEventTime('7:00 PM - 10:00 PM');
    
    // Attempt to match package or default
    let defaultPkgId = 'premium-booth';
    if (lead.notes) {
      const lower = lead.notes.toLowerCase();
      if (lower.includes('360')) defaultPkgId = '360-booth';
      else if (lower.includes('digital')) defaultPkgId = 'digital-booth';
      else if (lower.includes('glam') || lower.includes('card')) defaultPkgId = 'glam-ai-booth';
    }
    setConvPackageId(defaultPkgId);
    
    // Find package price or default
    const pkg = packages.find(p => p.id === defaultPkgId);
    setConvCustomPrice(pkg ? pkg.price : 599);
    setConvAddOns([]);
    setConvStatus('confirmed');
    setIsConvertModalOpen(true);
  };

  const handleToggleConvAddOn = (addon: AddOn) => {
    setConvAddOns(prev => {
      const exists = prev.some(a => a.id === addon.id);
      if (exists) {
        return prev.filter(a => a.id !== addon.id);
      } else {
        return [...prev, addon];
      }
    });
  };

  const handleSaveConvertBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingLead) return;

    const selectedPkg = packages.find(p => p.id === convPackageId);
    const pName = selectedPkg ? selectedPkg.name : 'Custom Package';

    const basePrice = Number(convCustomPrice) || 0;
    const addonsTotal = convAddOns.reduce((sum, a) => sum + a.price, 0);
    const subtotal = basePrice + addonsTotal;

    // Calculate subtotal and tax
    const taxRate = systemSettings?.taxRate !== undefined ? systemSettings.taxRate : 8.0;
    const taxAmount = subtotal * (taxRate / 100);
    const totalPrice = subtotal + taxAmount;

    await dbAPI.createBooking({
      customerId: 'cust-' + Math.floor(1000 + Math.random() * 9000),
      customerName: convertingLead.name,
      customerEmail: convertingLead.email,
      customerPhone: convertingLead.phone,
      eventDate: convertingLead.eventDate || new Date().toISOString().split('T')[0],
      eventTime: convEventTime,
      venueName: convVenueName || 'TBD Venue',
      venueAddress: convVenueAddress || 'TBD Address',
      packageId: convPackageId,
      packageName: pName,
      addOns: convAddOns.map(a => ({ id: a.id, name: a.name, price: a.price })),
      totalPrice,
      status: convStatus
    });

    // Mark lead as converted
    await dbAPI.updateLeadStatus(convertingLead.id, 'converted');

    setIsConvertModalOpen(false);
    setConvertingLead(null);
    loadDashboardData();
    
    // Show toast
    setToastMessage(`Converted lead to active booking successfully! Invoice created.`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleApproveReview = async (reviewId: string, isApproved: boolean) => {
    await dbAPI.approveReview(reviewId, isApproved);
    loadDashboardData();
  };

  const handleBlockDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockedDate) return;
    await dbAPI.toggleAvailability(newBlockedDate, true, newBlockedReason || 'Blocked by Admin');
    setNewBlockedDate('');
    setNewBlockedReason('');
    loadDashboardData();
  };

  const handleUnblockDate = async (dateStr: string) => {
    if (confirm(`Unblock date ${dateStr}?`)) {
      await dbAPI.toggleAvailability(dateStr, false);
      loadDashboardData();
    }
  };

  const handleUpdatePackagePrice = async (pkg: Package, newPrice: number) => {
    await dbAPI.updatePackage({ ...pkg, price: newPrice });
    alert("Package price updated!");
    loadDashboardData();
  };

  const handleAddGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGallery.title || !newGallery.imageUrl) return;
    await dbAPI.createGalleryItem(newGallery);
    setNewGallery({ title: '', imageUrl: '', category: 'wedding' });
    alert("Portfolio item added!");
    loadDashboardData();
  };

  const handleDeleteGalleryItem = async (itemId: string) => {
    if (confirm("Delete this portfolio item?")) {
      await dbAPI.deleteGalleryItem(itemId);
      loadDashboardData();
    }
  };

  const handleSavePromoCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim()) {
      alert("Please enter a coupon code.");
      return;
    }
    if (newPromoValue <= 0) {
      alert("Please enter a discount value greater than 0.");
      return;
    }

    setIsLoading(true);
    setLoadingMessage("Saving coupon code...");
    try {
      const newPromo: PromoCode = {
        id: newPromoCode.trim().toUpperCase(),
        code: newPromoCode.trim().toUpperCase(),
        discountType: newPromoType,
        discountValue: Number(newPromoValue),
        isActive: newPromoIsActive,
        expirationDate: newPromoExpiration || undefined,
        usageLimit: newPromoUsageLimit ? Number(newPromoUsageLimit) : undefined,
        usageCount: 0,
        createdAt: new Date().toISOString()
      };

      await dbAPI.savePromoCode(newPromo);
      setNewPromoCode('');
      setNewPromoValue(0);
      setNewPromoExpiration('');
      setNewPromoUsageLimit('');
      setNewPromoIsActive(true);
      await loadDashboardData();
      alert("Coupon code added successfully!");
    } catch (err) {
      console.error("Error saving promo code:", err);
      alert("Failed to save promo code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePromoCode = async (code: string) => {
    if (!window.confirm(`Are you sure you want to delete coupon "${code}"?`)) return;
    setIsLoading(true);
    setLoadingMessage("Deleting coupon code...");
    try {
      await dbAPI.deletePromoCode(code);
      await loadDashboardData();
    } catch (err) {
      console.error("Error deleting promo code:", err);
      alert("Failed to delete promo code.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePromoStatus = async (promo: PromoCode) => {
    setIsLoading(true);
    setLoadingMessage("Updating coupon status...");
    try {
      await dbAPI.savePromoCode({
        ...promo,
        isActive: !promo.isActive
      });
      await loadDashboardData();
    } catch (err) {
      console.error("Error updating promo code status:", err);
      alert("Failed to update status.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!systemSettings) return;

    setIsLoading(true);
    setLoadingMessage("Updating system settings...");
    try {
      const updatedSettings: Settings = {
        ...systemSettings,
        companyName: settingsCompanyName,
        contactEmail: settingsContactEmail,
        contactPhone: settingsContactPhone,
        address: settingsAddress,
        taxRate: Number(settingsTaxRate),
        paymentStructure: settingsPaymentStructure,
        paymentValue: Number(settingsPaymentValue)
      };

      await dbAPI.saveSettings(updatedSettings);
      await loadDashboardData();
      alert("System settings updated successfully!");
    } catch (err) {
      console.error("Error saving settings:", err);
      alert("Failed to update system settings.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlog.title || !newBlog.slug) return;
    
    await dbAPI.saveBlogPost({
      id: 'blog-' + Math.floor(1000 + Math.random() * 9000),
      title: newBlog.title,
      slug: newBlog.slug,
      excerpt: newBlog.excerpt,
      content: newBlog.content,
      coverImage: newBlog.coverImage || 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?q=80&w=600&auto=format&fit=crop',
      publishedAt: new Date().toISOString().split('T')[0],
      isPublished: true
    });

    setNewBlog({ title: '', slug: '', excerpt: '', content: '', coverImage: '' });
    alert("Blog post published!");
    loadDashboardData();
  };

  const handleLogout = async () => {
    setIsLoading(true);
    setLoadingMessage("Terminating secure admin session...");
    if (isConfigValid && auth) {
      try {
        await signOut(auth);
      } catch (err) {
        console.error("Admin out failed:", err);
      }
    }
    handleSetUser(null);
    setIsLoading(false);
  };

  // --- LOGIN PANEL (Big Tech Modern Light Style) ---
  if (!user) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-zinc-50 p-4">
        {isLoading && <FlippingLoader message={loadingMessage} />}
        <div className="w-full max-w-md bg-white border border-zinc-200/80 rounded-3xl p-8 shadow-xl relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary to-accent"></div>
          
          <div className="text-center mb-8">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mx-auto mb-4 border border-primary/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight font-display">Admin Console</h2>
            <p className="text-zinc-500 text-xs mt-1 leading-relaxed font-sans">Restricted access area. Authenticate with credentials.</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Admin Email</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@apexsnaps.com" 
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:bg-white focus:border-primary transition-all duration-200"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Secure Password</label>
              <input 
                type="password" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" 
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:bg-white focus:border-primary transition-all duration-200"
              />
            </div>

            <button 
              type="submit" 
              className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider py-4 rounded-xl transition-all duration-300 shadow-[0_0_20px_rgba(0,82,255,0.25)] mt-2 cursor-pointer"
            >
              Authenticate Admin
            </button>
          </form>


        </div>
      </div>
    );
  }

  // Filtered lists for real-time search
  const filteredBookings = bookings.filter(bk => 
    bk.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    bk.packageName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    bk.venueName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    bk.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredLeads = leads.filter(ld => 
    ld.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ld.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (ld.phone && ld.phone.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (ld.eventType && ld.eventType.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredPackages = packages.filter(pkg => 
    pkg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pkg.tagline.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredReviews = reviews.filter(rev => 
    rev.authorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    rev.comment.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredGallery = gallery.filter(item => 
    item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredBlogs = blogs.filter(b => 
    b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Global Command Palette Search Logic
  const globalSearchResults = {
    bookings: bookings.filter(b => 
      b.customerName.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
      b.packageName.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
      b.id.toLowerCase().includes(globalSearchQuery.toLowerCase())
    ).slice(0, 3),
    leads: leads.filter(l => 
      l.name.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
      l.email.toLowerCase().includes(globalSearchQuery.toLowerCase())
    ).slice(0, 3),
    blogs: blogs.filter(b => 
      b.title.toLowerCase().includes(globalSearchQuery.toLowerCase())
    ).slice(0, 3),
    gallery: gallery.filter(g => 
      g.title.toLowerCase().includes(globalSearchQuery.toLowerCase())
    ).slice(0, 3)
  };

  const hasGlobalResults = 
    globalSearchResults.bookings.length > 0 ||
    globalSearchResults.leads.length > 0 ||
    globalSearchResults.blogs.length > 0 ||
    globalSearchResults.gallery.length > 0;

  const handleCommandPaletteJump = (tab: any, query: string) => {
    setActiveTab(tab);
    setSearchQuery(query);
    setIsCommandPaletteOpen(false);
    setGlobalSearchQuery('');
  };

  // --- MAIN DASHBOARD (Big Tech Modern Light Style) ---
  return (
    <div className="flex h-screen w-full bg-zinc-50 overflow-hidden font-sans text-zinc-900">
      {isLoading && <FlippingLoader message={loadingMessage} />}
      {/* Sidebar Left Menu Bar */}
      {!selectedInvoice && (
        <aside className="w-64 bg-white border-r border-zinc-200 flex flex-col justify-between shrink-0 h-full">
        {/* Sidebar Header */}
        <div className="p-6 border-b border-zinc-100 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-zinc-950 flex items-center justify-center text-white font-black font-display tracking-tight text-sm">
            <span className="text-[#0052FF]">A</span><span className="text-[#EF4444]">S</span>
          </div>
          <div className="flex flex-col">
            <span className="font-display font-black text-sm text-zinc-950 uppercase tracking-tight leading-none">Apex Snaps</span>
            <span className="text-zinc-400 text-[8px] tracking-wider uppercase font-bold mt-0.5">Control Center</span>
          </div>
        </div>

        {/* Sidebar Links Grouped */}
        <div className="flex-1 px-4 py-4 flex flex-col gap-5 overflow-y-auto">
          {/* Section 1: Operations */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest px-3 mb-1.5 block">Operations</span>
            {[
              { id: 'analytics', name: 'Overview', icon: BarChart3 },
              { id: 'bookings', name: 'Bookings', count: pendingBookingsCount, icon: Calendar },
              { id: 'leads', name: 'CRM Leads', count: activeLeadsCount, icon: Users },
              { id: 'calendar', name: 'Blocked Dates', icon: Calendar }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setSearchQuery('');
                  }}
                  className={`text-left px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center justify-between ${
                    isActive 
                      ? 'bg-primary/15 border-transparent text-primary font-bold shadow-none' 
                      : 'bg-transparent border-transparent text-zinc-550 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <span>{tab.name}</span>
                  </div>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${isActive ? 'bg-primary text-white' : 'bg-zinc-150 text-zinc-600'}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Section 2: Management */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest px-3 mb-1.5 block">Configurations</span>
            {[
              { id: 'packages', name: 'Packages Config', icon: DollarSign },
              { id: 'reviews', name: 'Testimonials', icon: MessageSquare },
              { id: 'gallery', name: 'Portfolio Media', icon: ImageIcon },
              { id: 'blog', name: 'Blog CMS', icon: BookOpen },
              { id: 'coupons', name: 'Coupon Codes', icon: Ticket },
              { id: 'settings', name: 'System Settings', icon: SettingsIcon }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setSearchQuery('');
                  }}
                  className={`text-left px-3.5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center justify-between ${
                    isActive 
                      ? 'bg-primary/15 border-transparent text-primary font-bold shadow-none' 
                      : 'bg-transparent border-transparent text-zinc-550 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <span>{tab.name}</span>
                  </div>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${isActive ? 'bg-primary text-white' : 'bg-zinc-150 text-zinc-600'}`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Console Quick Simulator Switcher */}
        <div className="px-4 py-2 bg-zinc-50 border-t border-zinc-150 text-[10px] text-zinc-500 flex flex-col gap-1.5">
          <span className="uppercase font-bold tracking-wider text-[8px] text-zinc-400 block">Portal Simulation</span>
          <div className="flex flex-col gap-1">
            <a 
              href="/portal" 
              target="_blank"
              className="w-full bg-white hover:bg-zinc-100 border border-zinc-200 text-center py-1.5 rounded text-zinc-600 hover:text-zinc-950 font-bold uppercase transition-colors"
              title="Open Customer Portal"
            >
              Open Portal ↗
            </a>
            <div className="flex gap-1.5">
              <button 
                onClick={() => {
                  alert("Simulating user switch to Victoria Sterling (victoria@sterling.com). Redirecting to client portal space...");
                  window.open("/portal?sim=cust-1", "_blank");
                }}
                className="flex-1 bg-white hover:bg-zinc-100 border border-zinc-200 text-center py-1 rounded text-zinc-600 hover:text-zinc-950 text-[9px] font-bold uppercase transition-colors cursor-pointer"
              >
                Sim Victoria
              </button>
              <button 
                onClick={() => {
                  alert("Simulating user switch to Archit Karmakar (archit@apexsnaps.com). Redirecting to client portal space...");
                  window.open("/portal?sim=archit", "_blank");
                }}
                className="flex-1 bg-white hover:bg-zinc-100 border border-zinc-200 text-center py-1 rounded text-zinc-600 hover:text-zinc-950 text-[9px] font-bold uppercase transition-colors cursor-pointer"
              >
                Sim Archit
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-zinc-150 bg-zinc-50/50 flex items-center justify-between gap-2 shrink-0">
          <div className="overflow-hidden">
            <h4 className="text-zinc-900 font-bold text-xs truncate leading-none mb-1">Alexander Apex</h4>
            <span className="text-primary text-[8px] font-black uppercase tracking-wider block">System Root</span>
          </div>
          <button 
            onClick={handleLogout} 
            className="p-2 text-zinc-450 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer" 
            title="Log Out"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>
      </aside>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Navbar with Search Bar */}
        <header className="h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-8 shrink-0 relative z-30">
          {/* Breadcrumb path */}
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase tracking-wider shrink-0">
            <span>Console</span>
            <span className="text-zinc-350">/</span>
            <span className="text-zinc-850 font-black">{activeTab}</span>
          </div>

          {/* Top Search Input (Click to open command palette) */}
          <div className="relative flex items-center max-w-sm w-full mx-6 group">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-450 group-hover:text-zinc-700 transition-colors">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input 
              type="text" 
              readOnly
              onClick={() => setIsCommandPaletteOpen(true)}
              placeholder="Search bookings, CRM leads, CMS... ⌘K"
              className="w-full bg-zinc-50 border border-zinc-200 rounded-xl pl-9 pr-14 py-2 text-xs text-zinc-900 placeholder-zinc-400 focus:outline-none hover:bg-zinc-100/50 hover:border-zinc-350 transition-all duration-200 cursor-pointer"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-bold text-zinc-400 bg-zinc-150 border border-zinc-200 px-1.5 py-0.5 rounded font-mono select-none">
              Ctrl+K
            </span>
          </div>

          {/* Top Bar Actions */}
          <div className="flex items-center gap-4 shrink-0">
            {/* System status */}
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider hidden sm:inline">Online</span>
            </div>

            <div className="w-px h-5 bg-zinc-200"></div>

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className="p-2 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-550 rounded-lg transition-all cursor-pointer relative flex items-center justify-center"
                title="System Notifications"
              >
                <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EF4444]"></span>
                )}
              </button>

              {/* Notification Overlay Popover */}
              {isNotificationOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsNotificationOpen(false)}></div>
                  <div className="absolute right-0 mt-2.5 w-80 bg-white border border-zinc-200 rounded-2xl shadow-xl z-50 overflow-hidden text-xs">
                    <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-150 flex justify-between items-center">
                      <span className="font-bold text-zinc-800 uppercase tracking-wide text-[10px]">Recent Alerts</span>
                      <button 
                        onClick={async () => {
                          await dbAPI.markAllNotificationsAsRead();
                          setIsNotificationOpen(false);
                        }}
                        className="text-[9px] text-primary hover:underline font-bold uppercase cursor-pointer"
                      >
                        Mark All Read
                      </button>
                    </div>
                    <div className="divide-y divide-zinc-100 max-h-60 overflow-y-auto">
                      {notifications.map((n) => (
                        <div key={n.id} className={`p-3.5 hover:bg-zinc-50/50 flex flex-col gap-1 ${!n.read ? 'bg-primary/5 font-semibold border-l-2 border-primary' : ''}`}>
                          <p className="text-zinc-800 leading-snug text-[11px]">{n.text}</p>
                          <span className="text-[9px] text-zinc-450 font-bold uppercase">{(n as any).time || getRelativeTime(n.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="w-px h-5 bg-zinc-200"></div>

            {/* Version tag */}
            <span className="text-[10px] bg-zinc-100 text-zinc-550 border border-zinc-200 rounded-full px-2.5 py-0.5 font-bold font-mono">
              v1.4.0
            </span>
          </div>
        </header>

        {/* Scrollable Dashboard View */}
        <main className="flex-grow overflow-y-auto p-6 md:p-8 bg-zinc-50/30">
          <div className="w-full max-w-6xl mx-auto flex flex-col gap-6">
        
        {/* TAB 1: ANALYTICS OVERVIEW */}
        {activeTab === 'analytics' && (
          <div className="flex flex-col gap-8">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display">Analytics Command Center</h2>
            
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-2xl bg-white border border-zinc-200/60 flex items-center gap-4 hover:shadow-md transition-all duration-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100"><DollarSign className="w-5 h-5" /></div>
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">Total Revenue</p>
                  <h4 className="text-lg font-black text-zinc-900">{formatCurrency(totalRevenue)}</h4>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-zinc-200/60 flex items-center gap-4 hover:shadow-md transition-all duration-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-primary/5 text-primary flex items-center justify-center border border-primary/10"><Calendar className="w-5 h-5" /></div>
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">Total Bookings</p>
                  <h4 className="text-lg font-black text-zinc-900">{bookings.length}</h4>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-zinc-200/60 flex items-center gap-4 hover:shadow-md transition-all duration-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100"><Users className="w-5 h-5" /></div>
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">Active CRM Leads</p>
                  <h4 className="text-lg font-black text-zinc-900">{activeLeadsCount}</h4>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-zinc-200/60 flex items-center gap-4 hover:shadow-md transition-all duration-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100"><MessageSquare className="w-5 h-5" /></div>
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">Testimonials</p>
                  <h4 className="text-lg font-black text-zinc-900">{reviews.filter(r => r.isApproved).length}</h4>
                </div>
              </div>
            </div>

            {/* Custom Interactive SVG Visualizations */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Monthly Revenue Target Progress */}
              <div className="p-6 rounded-2xl bg-white border border-zinc-200/60 shadow-sm flex flex-col justify-between gap-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">Monthly Revenue Goal</h4>
                    <span className="text-[10px] bg-green-50 text-green-700 px-2 py-0.5 rounded font-black border border-green-200/30">83.2% MET</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-2xl font-black text-zinc-900">{formatCurrency(totalRevenue)}</span>
                    <span className="text-xs text-zinc-450">/ $15,000.00</span>
                  </div>
                </div>
                {/* SVG Progress Bar */}
                <div className="w-full bg-zinc-100 h-3 rounded-full overflow-hidden relative border border-zinc-200/50">
                  <div className="bg-gradient-to-r from-[#0052FF] to-[#EF4444] h-full rounded-full transition-all duration-1000" style={{ width: `${Math.min((totalRevenue / 15000) * 100, 100)}%` }}></div>
                </div>
                <p className="text-[10px] text-zinc-400 leading-normal">Revenue aggregates all confirmed and completed reservations for the current fiscal cycle.</p>
              </div>

              {/* Conversion Performance Doughnut */}
              <div className="p-6 rounded-2xl bg-white border border-zinc-200/60 shadow-sm flex flex-col justify-between gap-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">CRM Conversion Index</h4>
                  <span className="text-[10px] text-primary font-black uppercase tracking-wide">Ratio</span>
                </div>
                <div className="flex items-center gap-6">
                  {/* SVG Doughnut Ring */}
                  <div className="relative w-16 h-16 shrink-0">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path className="text-zinc-100" strokeWidth="3.5" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                      <path className="text-primary" strokeDasharray={`${Math.round((leads.filter(l => l.status === 'converted').length / Math.max(leads.length, 1)) * 100)}, 100`} strokeWidth="3.5" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs font-black text-zinc-900 leading-none">
                        {Math.round((leads.filter(l => l.status === 'converted').length / Math.max(leads.length, 1)) * 100)}%
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 text-[11px]">
                    <div className="flex items-center gap-1.5 text-zinc-700">
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0"></span>
                      <span>Converted ({leads.filter(l => l.status === 'converted').length} leads)</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-zinc-400">
                      <span className="w-2 h-2 rounded-full bg-zinc-200 shrink-0"></span>
                      <span>Inquiries ({leads.length} total)</span>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-450 leading-normal">Measures the conversion index from cold web inquiries to paid bookings.</p>
              </div>

              {/* Booking Distribution Progress Ticker */}
              <div className="p-6 rounded-2xl bg-white border border-zinc-200/60 shadow-sm flex flex-col justify-between gap-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400">Booking Pipeline Allocation</h4>
                <div className="flex flex-col gap-2.5">
                  {[
                    { label: 'Confirmed', count: bookings.filter(b => b.status === 'confirmed').length, color: 'bg-emerald-500' },
                    { label: 'Pending Action', count: bookings.filter(b => b.status === 'pending').length, color: 'bg-amber-500' },
                    { label: 'Completed', count: bookings.filter(b => b.status === 'completed').length, color: 'bg-zinc-850' }
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col gap-1 text-[11px]">
                      <div className="flex justify-between font-bold text-zinc-700 leading-none">
                        <span>{item.label}</span>
                        <span>{item.count} ({Math.round((item.count / Math.max(bookings.length, 1)) * 100)}%)</span>
                      </div>
                      <div className="w-full bg-zinc-100 h-1.5 rounded-full overflow-hidden">
                        <div className={`${item.color} h-full rounded-full`} style={{ width: `${(item.count / Math.max(bookings.length, 1)) * 100}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Pipelines */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Recent Bookings list */}
              <div className="p-6 rounded-2xl border border-zinc-200/60 bg-white shadow-sm flex flex-col gap-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-700 border-b border-zinc-100 pb-3 font-sans">Recent Reservations</h3>
                <div className="flex flex-col gap-3.5">
                  {bookings.slice(0, 3).map((b) => (
                    <div key={b.id} className="flex justify-between items-center text-xs">
                      <div>
                        <p className="text-zinc-800 font-bold">{b.customerName}</p>
                        <p className="text-zinc-450 text-[10px]">{formatDate(b.eventDate)} | {b.packageName}</p>
                      </div>
                      <span className="text-primary font-extrabold">{formatCurrency(b.totalPrice)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Leads */}
              <div className="p-6 rounded-2xl border border-zinc-200/60 bg-white shadow-sm flex flex-col gap-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-700 border-b border-zinc-100 pb-3 font-sans">New CRM Leads</h3>
                <div className="flex flex-col gap-3.5">
                  {leads.slice(0, 3).map((l) => (
                    <div key={l.id} className="flex justify-between items-center text-xs">
                      <div>
                        <p className="text-zinc-800 font-bold">{l.name}</p>
                        <p className="text-zinc-450 text-[10px]">{l.email} | {l.eventType || 'Unspecified'}</p>
                      </div>
                      <span className="text-accent font-bold uppercase tracking-wider text-[9px] px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-100">{l.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BOOKINGS MANAGER */}
        {activeTab === 'bookings' && (
          <div className="flex flex-col gap-6">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display">Bookings Scheduler</h2>
            
            <div className="flex flex-col gap-4">
              {filteredBookings.map((bk) => (
                <div key={bk.id} className="p-6 rounded-2xl border border-zinc-200/60 bg-white hover:bg-zinc-50/30 transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[9px] px-2 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-600 rounded font-black tracking-wider">{bk.id}</span>
                      <span className={`text-[9px] px-2 py-0.5 rounded font-black tracking-wider uppercase ${
                        bk.status === 'confirmed' 
                          ? 'bg-green-50 text-green-700 border border-green-200' 
                          : bk.status === 'cancelled' 
                          ? 'bg-red-50 text-red-700 border border-red-200' 
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {bk.status}
                      </span>
                    </div>
                    <h4 className="text-zinc-900 font-bold text-sm leading-snug">{bk.customerName}</h4>
                    <p className="text-zinc-500 text-[11px] mt-1">Date: {formatDate(bk.eventDate)} ({bk.eventTime})</p>
                    <p className="text-zinc-500 text-[11px]">Venue: {bk.venueName}</p>
                    <p className="text-zinc-500 text-[11px]">Phone: {bk.customerPhone} | Email: {bk.customerEmail}</p>
                    <p className="text-primary font-bold text-[11px] mt-1">Activation: {bk.packageName}</p>
                    {bk.clientIp && (
                      <p className="text-zinc-500 text-[11px] mt-1">
                        Client IP: <span className="font-mono bg-zinc-50 border border-zinc-150 px-1.5 py-0.5 rounded text-zinc-650 text-[10px]">{bk.clientIp}</span>
                      </p>
                    )}
                    {bk.promoCode && (
                      <p className="text-emerald-600 font-bold text-[11px] mt-1">
                        Coupon Applied: <span className="font-mono bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5 text-emerald-800 text-[10px]">{bk.promoCode}</span>
                        {bk.discountAmount !== undefined && ` (-$${bk.discountAmount.toFixed(2)})`}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col md:items-end gap-2 ml-auto md:ml-0 shrink-0">
                    <div className="flex flex-col gap-1.5 border border-zinc-150 rounded-xl p-3 bg-zinc-50/50">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-1">Adjust Pricing Details</span>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-500 text-xs">Package: $</span>
                        <input 
                          id={`pkg-${bk.id}`}
                          type="number" 
                          defaultValue={bk.packagePrice !== undefined ? bk.packagePrice : (bk.subtotal !== undefined ? bk.subtotal : bk.totalPrice)}
                          onBlur={() => handleUpdatePricingDetails(bk.id)}
                          className="w-20 bg-white border border-zinc-200 text-zinc-900 rounded-md px-1.5 py-0.5 text-xs font-semibold focus:outline-none focus:border-primary text-right"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-500 text-xs">Add-ons: $</span>
                        <input 
                          id={`addons-${bk.id}`}
                          type="number" 
                          defaultValue={bk.addonsPrice !== undefined ? bk.addonsPrice : 0}
                          onBlur={() => handleUpdatePricingDetails(bk.id)}
                          className="w-20 bg-white border border-zinc-200 text-zinc-900 rounded-md px-1.5 py-0.5 text-xs font-semibold focus:outline-none focus:border-primary text-right"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-zinc-500 text-xs">Tax Rate: %</span>
                        <input 
                          id={`tax-${bk.id}`}
                          type="number" 
                          defaultValue={bk.taxRate !== undefined ? bk.taxRate : 0}
                          onBlur={() => handleUpdatePricingDetails(bk.id)}
                          className="w-20 bg-white border border-zinc-200 text-zinc-900 rounded-md px-1.5 py-0.5 text-xs font-semibold focus:outline-none focus:border-primary text-right"
                        />
                      </div>
                      <div className="border-t border-zinc-200 pt-1.5 flex items-center justify-between gap-2">
                        <span className="text-zinc-800 font-bold text-xs">Total:</span>
                        <span className="text-primary font-bold text-xs">${bk.totalPrice.toFixed(2)}</span>
                      </div>
                      <span className="text-[8px] text-zinc-400 uppercase tracking-tight mt-0.5">Saves & notifies on blur</span>
                    </div>
                    <div className="flex gap-2 items-center">
                      <button 
                        onClick={() => handleViewInvoice(bk)}
                        className="px-2.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-700 text-xs font-bold uppercase rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                        title="View Invoice"
                      >
                        <FileText className="w-3.5 h-3.5" /> Invoice
                      </button>

                      <button 
                        onClick={() => setSelectedBookingPapers(bk)}
                        className="px-2.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-700 text-xs font-bold uppercase rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                        title="View Booking Agreement"
                      >
                        <FileText className="w-3.5 h-3.5" /> Papers
                      </button>

                      {bk.status === 'pending' && (
                        <>
                          <button 
                            onClick={() => handleUpdateBookingStatus(bk.id, 'confirmed')}
                            className="p-2 bg-green-50 hover:bg-green-600 border border-green-200 hover:border-green-500 text-green-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                            title="Confirm Booking"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleUpdateBookingStatus(bk.id, 'cancelled')}
                            className="p-2 bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-500 text-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                            title="Cancel Booking"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {bk.status === 'confirmed' && (
                        <button 
                          onClick={() => handleUpdateBookingStatus(bk.id, 'completed')}
                          className="px-4 py-2 bg-zinc-900 hover:bg-primary text-white text-xs font-bold uppercase rounded-lg transition-all cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: LEADS CRM PIPELINE */}
        {activeTab === 'leads' && (
          <div className="flex flex-col gap-6">
            <div className="flex justify-between items-center border-b border-zinc-150 pb-4">
              <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight font-display flex items-center gap-2">
                <Users className="w-6 h-6 text-primary" /> CRM Leads & Custom Inquiries
              </h2>
              <button
                onClick={() => setIsAddLeadModalOpen(true)}
                className="px-4 py-2 bg-gradient-to-r from-primary to-accent hover:from-primary/95 hover:to-accent/95 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md shadow-primary/10 flex items-center gap-1.5"
              >
                <Plus className="w-4.5 h-4.5" /> Add Lead Manually
              </button>
            </div>

            {/* Leads KPI Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm flex flex-col gap-1 text-left">
                <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Total Captured Leads</span>
                <span className="text-3xl font-black text-zinc-900 font-mono">{leads.length}</span>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm flex flex-col gap-1 text-left">
                <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">New Inquiries</span>
                <span className="text-3xl font-black text-emerald-600 font-mono">
                  {leads.filter(l => l.status === 'new').length}
                </span>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm flex flex-col gap-1 text-left">
                <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider">Active Follow-ups</span>
                <span className="text-3xl font-black text-blue-600 font-mono">
                  {leads.filter(l => l.status === 'contacted' || l.status === 'quoted').length}
                </span>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-zinc-200/60 shadow-sm flex flex-col gap-1 text-left">
                <span className="text-[10px] text-purple-600 font-bold uppercase tracking-wider">Conversion Ratio</span>
                <span className="text-3xl font-black text-purple-600 font-mono">
                  {leads.length > 0 
                    ? Math.round((leads.filter(l => l.status === 'converted').length / leads.length) * 100) 
                    : 0}%
                </span>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-zinc-50 rounded-2xl p-4 border border-zinc-200/60">
              <div className="w-full md:w-80 relative">
                <input
                  type="text"
                  placeholder="Filter leads by name, email, details..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-zinc-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                />
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
              </div>
              
              <div className="text-xs text-zinc-450">
                Showing {filteredLeads.length} of {leads.length} leads in system
              </div>
            </div>

            {filteredLeads.length === 0 ? (
              <div className="bg-white rounded-3xl border border-zinc-200/60 p-12 text-center shadow-sm">
                <Users className="w-12 h-12 text-zinc-300 mx-auto mb-4" />
                <h3 className="text-base font-bold text-zinc-700 uppercase">No CRM Leads Found</h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">No inquiries match the search or no entries exist in the database.</p>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-zinc-200/60 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] text-zinc-500 font-black uppercase tracking-wider">
                        <th className="p-4">Customer Contact</th>
                        <th className="p-4">Event details</th>
                        <th className="p-4">Message / Notes</th>
                        <th className="p-4">Date Submitted</th>
                        <th className="p-4 text-center">Status</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-150">
                      {filteredLeads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="p-4">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-bold text-zinc-800 text-sm leading-tight">{lead.name}</span>
                              <a href={`mailto:${lead.email}`} className="text-zinc-500 hover:text-primary transition-colors leading-none">{lead.email}</a>
                              <span className="text-[10px] text-zinc-400 font-mono mt-0.5">{lead.phone}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-col gap-1 items-start">
                              {lead.eventType && (
                                <span className={`text-[9px] px-2 py-0.5 rounded font-black uppercase tracking-wider ${
                                  lead.eventType === 'Corporate' ? 'bg-blue-50 text-blue-700 border border-blue-150' :
                                  lead.eventType === 'Wedding' ? 'bg-pink-50 text-pink-700 border border-pink-150' :
                                  'bg-zinc-100 text-zinc-700 border border-zinc-200'
                                }`}>
                                  {lead.eventType}
                                </span>
                              )}
                              <span className="font-bold text-zinc-700">{lead.eventDate ? formatDate(lead.eventDate) : 'TBD Date'}</span>
                            </div>
                          </td>
                          <td className="p-4 max-w-sm">
                            <p className="text-zinc-650 leading-relaxed line-clamp-3 text-[11px]" title={lead.notes}>
                              {lead.notes || <span className="text-zinc-355 italic">No notes provided.</span>}
                            </p>
                          </td>
                          <td className="p-4 text-zinc-450 font-mono text-[10px]">
                            {formatDate(lead.createdAt.split('T')[0])}
                          </td>
                          <td className="p-4 text-center">
                            <select
                              value={lead.status}
                              onChange={(e) => handleUpdateLeadStatus(lead.id, e.target.value as any)}
                              className={`text-[10px] font-black uppercase tracking-wider rounded-xl px-2.5 py-1.5 focus:outline-none border cursor-pointer ${
                                lead.status === 'new' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                lead.status === 'contacted' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                lead.status === 'quoted' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                lead.status === 'converted' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                'bg-zinc-100 text-zinc-500 border-zinc-200'
                              }`}
                            >
                              <option value="new">New Inquiry</option>
                              <option value="contacted">Contacted</option>
                              <option value="quoted">Quoted</option>
                              <option value="converted">Converted</option>
                              <option value="lost">Lost / Archived</option>
                            </select>
                          </td>
                          <td className="p-4 text-center">
                            {lead.status !== 'converted' ? (
                              <button
                                onClick={() => handleOpenConvertModal(lead)}
                                className="px-3 py-1.5 bg-gradient-to-r from-[#7c3aed] to-primary hover:from-[#7c3aed]/90 hover:to-primary/90 text-white text-[10px] font-black uppercase tracking-wider rounded-lg transition-all shadow-sm shadow-[#7c3aed]/10 flex items-center justify-center gap-1 mx-auto cursor-pointer"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Book
                              </button>
                            ) : (
                              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider flex items-center justify-center gap-1">
                                <Check className="w-3.5 h-3.5 text-emerald-500" /> Booked
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CALENDAR / AVAILABILITY BLOCKER */}
        {activeTab === 'calendar' && (
          <div className="flex flex-col gap-8">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display">Blocked Availability Dates</h2>
            
            {/* Block Date Form */}
            <form onSubmit={handleBlockDate} className="bg-zinc-50/50 rounded-2xl p-6 border border-zinc-200/60 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Select Date</label>
                <input 
                  type="date" 
                  required
                  value={newBlockedDate}
                  onChange={e => setNewBlockedDate(e.target.value)}
                  className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Reason (Optional)</label>
                <input 
                  type="text" 
                  value={newBlockedReason}
                  onChange={e => setNewBlockedReason(e.target.value)}
                  placeholder="Private Anniversary" 
                  className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <button 
                type="submit" 
                className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                Block Date Slot <Plus className="w-4 h-4" />
              </button>
            </form>

            {/* Blocked Dates List */}
            <div className="flex flex-col gap-4">
              <h3 className="text-sm uppercase font-bold tracking-widest text-zinc-400">Currently Blocked Dates</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {blockedDates.map((dateStr) => (
                  <div key={dateStr} className="p-4 rounded-xl border border-zinc-200/60 bg-white flex justify-between items-center text-xs shadow-sm">
                    <div>
                      <p className="text-zinc-900 font-bold">{formatDate(dateStr)}</p>
                      <span className="text-zinc-400 text-[10px] uppercase">Blocked Slot</span>
                    </div>
                    <button 
                      onClick={() => handleUnblockDate(dateStr)}
                      className="p-2 text-zinc-400 hover:text-red-500 transition-colors cursor-pointer"
                      title="Unblock date"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PACKAGES PRICE CONFIG */}
        {activeTab === 'packages' && (
          <div className="flex flex-col gap-6">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display">Package Configurations</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredPackages.map((pkg) => (
                <div key={pkg.id} className="p-6 rounded-2xl border border-zinc-200/60 bg-white flex flex-col justify-between gap-6 shadow-sm hover:shadow-md transition-shadow">
                  <div>
                    <h4 className="text-zinc-900 font-black text-base mb-1">{pkg.name}</h4>
                    <p className="text-primary text-xs uppercase tracking-wider font-bold mb-4">{pkg.tagline}</p>
                    <p className="text-zinc-500 text-xs leading-relaxed mb-4">{pkg.description}</p>
                  </div>
                  
                  <div className="flex items-center gap-3 border-t border-zinc-100 pt-4">
                    <span className="text-xs text-zinc-500 font-bold uppercase">Base Price:</span>
                    <input 
                      type="number" 
                      defaultValue={pkg.price}
                      onBlur={(e) => handleUpdatePackagePrice(pkg, Number(e.target.value))}
                      className="w-24 bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-sm text-zinc-900 focus:outline-none focus:border-primary font-bold"
                    />
                    <span className="text-[10px] text-zinc-400 uppercase">Press blur to save</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: REVIEWS APPROVAL TESTIMONIALS */}
        {activeTab === 'reviews' && (
          <div className="flex flex-col gap-6">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display">Testimonials Review</h2>
            
            <div className="flex flex-col gap-4">
              {filteredReviews.map((rev) => (
                <div key={rev.id} className="p-6 rounded-2xl border border-zinc-200/60 bg-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`text-[9px] px-2 py-0.5 rounded font-black tracking-wider uppercase ${
                        rev.isApproved 
                          ? 'bg-green-50 text-green-700 border border-green-200' 
                          : 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                      }`}>
                        {rev.isApproved ? 'Approved & Public' : 'Pending Review'}
                      </span>
                    </div>
                    <p className="text-zinc-900 font-bold text-sm mb-1">{rev.authorName} <span className="text-zinc-400 text-xs font-normal">({rev.eventDate})</span></p>
                    <p className="text-zinc-500 text-xs italic leading-normal">"{rev.comment}"</p>
                  </div>
                  
                  <div className="flex gap-2 ml-auto md:ml-0 shrink-0">
                    {!rev.isApproved ? (
                      <button 
                        onClick={() => handleApproveReview(rev.id, true)}
                        className="px-3.5 py-1.5 bg-green-600 hover:bg-green-500 text-white text-xs font-bold uppercase rounded-lg transition-colors cursor-pointer"
                      >
                        Approve
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleApproveReview(rev.id, false)}
                        className="px-3.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-zinc-650 hover:text-zinc-900 text-xs font-bold uppercase rounded-lg transition-colors cursor-pointer"
                      >
                        Hide
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: MEDIA GALLERY MANAGER */}
        {activeTab === 'gallery' && (
          <div className="flex flex-col gap-8">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display">Visual Gallery Media</h2>
            
            {/* Add Gallery Form */}
            <form onSubmit={handleAddGalleryItem} className="bg-zinc-50/50 rounded-2xl p-6 border border-zinc-200/60 grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Image Title</label>
                <input 
                  type="text" 
                  required
                  value={newGallery.title}
                  onChange={e => setNewGallery({ ...newGallery, title: e.target.value })}
                  placeholder="Glam Hollywood VIP" 
                  className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Image Direct URL</label>
                <input 
                  type="text" 
                  required
                  value={newGallery.imageUrl}
                  onChange={e => setNewGallery({ ...newGallery, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..." 
                  className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Event Category</label>
                <select 
                  value={newGallery.category}
                  onChange={e => setNewGallery({ ...newGallery, category: e.target.value as any })}
                  className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                >
                  <option value="wedding">Wedding</option>
                  <option value="corporate">Corporate</option>
                  <option value="party">Private Party</option>
                  <option value="ai">AI Simulation</option>
                </select>
              </div>

              <button 
                type="submit" 
                className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                Add Image <Plus className="w-4 h-4" />
              </button>
            </form>

            {/* List and delete gallery items */}
            <div className="flex flex-col gap-4">
              <h3 className="text-sm uppercase font-bold tracking-widest text-zinc-400">Current Showcase Media</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {filteredGallery.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-zinc-200/60 bg-white overflow-hidden shadow-sm flex flex-col justify-between">
                    <div className="aspect-[4/3] bg-zinc-100 overflow-hidden relative">
                      <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                      <span className="absolute top-2 left-2 text-[8px] bg-primary text-white px-2 py-0.5 rounded-full font-black uppercase tracking-wider">{item.category}</span>
                    </div>
                    <div className="p-4 flex justify-between items-center bg-zinc-50/50">
                      <p className="text-zinc-900 font-bold text-xs truncate max-w-[120px]">{item.title}</p>
                      <button 
                        onClick={() => handleDeleteGalleryItem(item.id)}
                        className="text-zinc-400 hover:text-red-500 transition-colors cursor-pointer"
                        title="Delete image"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: BLOG CMS */}
        {activeTab === 'blog' && (
          <div className="flex flex-col gap-8">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display">Blog Editor CMS</h2>
            
            {/* Create Blog Form */}
            <form onSubmit={handleCreateBlog} className="bg-zinc-50/50 rounded-2xl p-6 border border-zinc-200/60 flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Article Title</label>
                  <input 
                    type="text" 
                    required
                    value={newBlog.title}
                    onChange={e => setNewBlog({ ...newBlog, title: e.target.value })}
                    placeholder="E.g. 10 Reasons to hire a 360 Video Booth" 
                    className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Friendly SEO URL Slug</label>
                  <input 
                    type="text" 
                    required
                    value={newBlog.slug}
                    onChange={e => setNewBlog({ ...newBlog, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })}
                    placeholder="e.g. photo-booth-design-checklists" 
                    className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-2 md:col-span-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Cover Image URL</label>
                  <input 
                    type="text" 
                    value={newBlog.coverImage}
                    onChange={e => setNewBlog({ ...newBlog, coverImage: e.target.value })}
                    placeholder="https://images.unsplash.com/..." 
                    className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-2 md:col-span-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Short Excerpt Summary</label>
                  <input 
                    type="text" 
                    required
                    value={newBlog.excerpt}
                    onChange={e => setNewBlog({ ...newBlog, excerpt: e.target.value })}
                    placeholder="A quick summary for listing cards..." 
                    className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-2 md:col-span-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Article Rich Content</label>
                  <textarea 
                    rows={6}
                    required
                    value={newBlog.content}
                    onChange={e => setNewBlog({ ...newBlog, content: e.target.value })}
                    placeholder="Write body paragraphs here. Separate paragraphs with a double space..." 
                    className="w-full bg-white border border-zinc-200 rounded-xl px-4 py-3 text-sm text-zinc-900 focus:outline-none focus:border-primary transition-colors resize-none"
                  ></textarea>
                </div>
              </div>

              <button 
                type="submit" 
                className="px-8 py-3.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all mr-auto cursor-pointer flex items-center gap-1.5"
              >
                Publish Article <BookOpen className="w-4.5 h-4.5" />
              </button>
            </form>

            {/* List current blogs */}
            <div className="flex flex-col gap-4">
              <h3 className="text-sm uppercase font-bold tracking-widest text-zinc-400">Currently Published Articles</h3>
              <div className="flex flex-col gap-3">
                {filteredBlogs.map((b) => (
                  <div key={b.id} className="p-4 rounded-xl border border-zinc-200/60 bg-white flex justify-between items-center text-xs shadow-sm">
                    <div>
                      <p className="text-zinc-900 font-bold">{b.title}</p>
                      <span className="text-zinc-400 text-[10px]">Slug: {b.slug}</span>
                    </div>
                    <span className="text-[9px] uppercase tracking-wider text-green-600 font-extrabold">Published</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 9: COUPON CODES */}
        {activeTab === 'coupons' && (
          <div className="flex flex-col gap-8">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display flex items-center gap-2">
              <Ticket className="w-6 h-6 text-primary" /> Coupon Codes Manager
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Create Coupon Form */}
              <div className="lg:col-span-1">
                <form onSubmit={handleSavePromoCode} className="bg-white rounded-2xl p-6 border border-zinc-200/60 shadow-sm flex flex-col gap-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-zinc-700 border-b border-zinc-100 pb-2.5 font-sans">
                    Create Coupon
                  </h3>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Coupon Code</label>
                    <input 
                      type="text" 
                      required
                      value={newPromoCode}
                      onChange={e => setNewPromoCode(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                      placeholder="E.g. SAVE20" 
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors uppercase font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Type</label>
                      <select 
                        value={newPromoType}
                        onChange={e => setNewPromoType(e.target.value as 'percentage' | 'fixed')}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                      >
                        <option value="percentage">Percent (%)</option>
                        <option value="fixed">Fixed ($)</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Value</label>
                      <input 
                        type="number" 
                        required
                        min="0"
                        value={newPromoValue || ''}
                        onChange={e => setNewPromoValue(Math.max(0, Number(e.target.value)))}
                        placeholder={newPromoType === 'percentage' ? 'e.g. 20' : 'e.g. 50'}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Usage Limit</label>
                      <input 
                        type="number" 
                        min="1"
                        value={newPromoUsageLimit}
                        onChange={e => setNewPromoUsageLimit(e.target.value)}
                        placeholder="Unlimited"
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors font-mono"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Expires On</label>
                      <input 
                        type="date" 
                        value={newPromoExpiration}
                        onChange={e => setNewPromoExpiration(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 py-2">
                    <input 
                      type="checkbox" 
                      id="newPromoIsActive" 
                      checked={newPromoIsActive}
                      onChange={e => setNewPromoIsActive(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-4 w-4"
                    />
                    <label htmlFor="newPromoIsActive" className="text-xs text-zinc-700 font-bold uppercase tracking-wide cursor-pointer select-none">
                      Active immediately
                    </label>
                  </div>

                  <button 
                    type="submit" 
                    className="w-full py-3 bg-gradient-to-r from-primary to-accent hover:from-primary/95 hover:to-accent/95 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md shadow-primary/15"
                  >
                    Add Coupon Code
                  </button>
                </form>
              </div>

              {/* Right Column: Coupon List Table */}
              <div className="lg:col-span-2 flex flex-col gap-4">
                <div className="bg-white rounded-2xl border border-zinc-200/60 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-zinc-100 flex justify-between items-center">
                    <h3 className="text-xs font-black uppercase tracking-wider text-zinc-700 font-sans">
                      Active Promo Codes ({promoCodes.length})
                    </h3>
                  </div>

                  {promoCodes.length === 0 ? (
                    <div className="p-12 text-center flex flex-col items-center gap-2">
                      <Ticket className="w-10 h-10 text-zinc-300" />
                      <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider">No coupon codes configured</p>
                      <p className="text-[11px] text-zinc-400">Use the form on the left to add your first promo code.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-zinc-50/50 border-b border-zinc-150 text-[10px] text-zinc-500 font-bold uppercase tracking-widest font-black">
                            <th className="p-4 font-bold">Code</th>
                            <th className="p-4 font-bold">Discount</th>
                            <th className="p-4 font-bold">Usage Status</th>
                            <th className="p-4 font-bold">Expiration</th>
                            <th className="p-4 font-bold text-center">Status</th>
                            <th className="p-4 font-bold text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {promoCodes.map((promo) => (
                            <tr key={promo.id} className="hover:bg-zinc-50/40 transition-colors">
                              <td className="p-4 font-mono font-bold text-zinc-900">{promo.code}</td>
                              <td className="p-4">
                                <span className="font-bold text-zinc-700">
                                  {promo.discountType === 'percentage' 
                                    ? `${promo.discountValue}% Off` 
                                    : `$${promo.discountValue} Off`}
                                </span>
                              </td>
                              <td className="p-4">
                                <div className="flex flex-col">
                                  <span className="font-bold text-zinc-800">
                                    {promo.usageCount} {promo.usageLimit !== undefined ? `/ ${promo.usageLimit}` : 'uses'}
                                  </span>
                                  {promo.usageLimit !== undefined && (
                                    <div className="w-20 bg-zinc-150 h-1 rounded-full overflow-hidden mt-1">
                                      <div 
                                        className="bg-primary h-full rounded-full" 
                                        style={{ width: `${Math.min(100, (promo.usageCount / promo.usageLimit) * 100)}%` }}
                                      ></div>
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="p-4 text-zinc-500">
                                {promo.expirationDate ? formatDate(promo.expirationDate) : <span className="text-zinc-300">—</span>}
                              </td>
                              <td className="p-4 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePromoStatus(promo)}
                                  className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                                    promo.isActive 
                                      ? 'bg-green-50 text-green-700 border-green-200' 
                                      : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                                  }`}
                                >
                                  {promo.isActive ? 'Active' : 'Disabled'}
                                </button>
                              </td>
                              <td className="p-4 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDeletePromoCode(promo.code)}
                                  className="p-1.5 bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-500 text-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                                  title="Delete Promo Code"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 10: SYSTEM SETTINGS */}
        {activeTab === 'settings' && (
          <div className="flex flex-col gap-8 animate-in fade-in duration-200">
            <h2 className="text-2xl font-black text-zinc-900 uppercase tracking-tight border-b border-zinc-100 pb-4 font-display flex items-center gap-2">
              <SettingsIcon className="w-6 h-6 text-primary" /> System Configuration
            </h2>

            <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Form Panel: Company details and settings */}
              <div className="lg:col-span-2 flex flex-col gap-6">
                
                {/* Card 1: Payment Structure Configuration */}
                <div className="bg-white rounded-2xl p-6 border border-zinc-200/60 shadow-sm flex flex-col gap-5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-zinc-700 border-b border-zinc-100 pb-3 font-sans flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-primary" /> Payment Structure & Retainers
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Booking Payment Requirement</label>
                      <select
                        value={settingsPaymentStructure}
                        onChange={e => {
                          const val = e.target.value as any;
                          setSettingsPaymentStructure(val);
                          if (val === 'full') setSettingsPaymentValue(100);
                        }}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                      >
                        <option value="full">Pay in Full (100% of Booking Total)</option>
                        <option value="percentage">Percentage Retainer (e.g. 50% deposit)</option>
                        <option value="fixed">Fixed Flat Retainer (e.g. $150 deposit)</option>
                      </select>
                    </div>

                    {settingsPaymentStructure !== 'full' && (
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">
                          {settingsPaymentStructure === 'percentage' ? 'Retainer Percentage (%)' : 'Retainer Flat Amount ($)'}
                        </label>
                        <input
                          type="number"
                          required
                          min="1"
                          max={settingsPaymentStructure === 'percentage' ? 99 : undefined}
                          value={settingsPaymentValue}
                          onChange={e => setSettingsPaymentValue(Math.max(1, Number(e.target.value)))}
                          className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors font-mono"
                        />
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-zinc-400 leading-normal">
                    Setting the payment requirement defines how checkouts behave. If a deposit structure is chosen, customers will have the choice to pay the deposit or pay in full when finalizing a reservation.
                  </p>
                </div>

                {/* Card 2: Company Information and Tax */}
                <div className="bg-white rounded-2xl p-6 border border-zinc-200/60 shadow-sm flex flex-col gap-5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-zinc-700 border-b border-zinc-100 pb-3 font-sans flex items-center gap-1.5">
                    <SettingsIcon className="w-4 h-4 text-primary" /> Corporate & Tax Configurations
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Company Name</label>
                      <input
                        type="text"
                        required
                        value={settingsCompanyName}
                        onChange={e => setSettingsCompanyName(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Sales Tax Rate (%)</label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        min="0"
                        value={settingsTaxRate}
                        onChange={e => setSettingsTaxRate(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors font-mono"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Contact Email</label>
                      <input
                        type="email"
                        required
                        value={settingsContactEmail}
                        onChange={e => setSettingsContactEmail(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Contact Phone</label>
                      <input
                        type="text"
                        required
                        value={settingsContactPhone}
                        onChange={e => setSettingsContactPhone(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 md:col-span-2">
                      <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Business Address</label>
                      <textarea
                        required
                        rows={2}
                        value={settingsAddress}
                        onChange={e => setSettingsAddress(e.target.value)}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors resize-none"
                      />
                    </div>
                  </div>
                </div>

              </div>

              {/* Right Panel: Save Button and Quick Summary info */}
              <div className="lg:col-span-1 flex flex-col gap-6">
                <div className="bg-white rounded-2xl p-6 border border-zinc-200/60 shadow-sm flex flex-col gap-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-zinc-700 border-b border-zinc-100 pb-2.5 font-sans">
                    Publish Changes
                  </h3>
                  
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Saving configurations applies them immediately to all new bookings, invoice calculations, and portal layouts.
                  </p>

                  <button
                    type="submit"
                    className="w-full py-3 bg-gradient-to-r from-primary to-accent hover:from-primary/95 hover:to-accent/95 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md shadow-primary/15 flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> Save Configuration
                  </button>
                </div>

                <div className="bg-zinc-50 rounded-2xl p-6 border border-zinc-200/60 shadow-sm flex flex-col gap-3 text-xs text-zinc-650">
                  <h4 className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Active Add-on Services</h4>
                  <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                    {systemSettings?.pricingAddons.map(addon => (
                      <div key={addon.id} className="flex justify-between items-start text-[11px]">
                        <div>
                          <p className="font-bold text-zinc-800 leading-none">{addon.name}</p>
                          <p className="text-[9px] text-zinc-400 mt-0.5">{addon.description}</p>
                        </div>
                        <span className="font-bold text-primary font-mono shrink-0 ml-2">{formatCurrency(addon.price)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </form>
          </div>
        )}

          </div>
        </main>
      </div>

        {/* Add Lead Modal Overlay */}
        {isAddLeadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="relative w-full max-w-md bg-white text-zinc-900 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
              {/* Modal Header */}
              <div className="flex justify-between items-center px-6 py-4 bg-zinc-50 border-b border-zinc-200">
                <span className="text-xs font-black text-zinc-500 uppercase tracking-widest">Add CRM Lead Manually</span>
                <button 
                  onClick={() => setIsAddLeadModalOpen(false)}
                  className="p-1 hover:bg-zinc-200 text-zinc-550 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleCreateLead} className="p-6 overflow-y-auto flex flex-col gap-4 text-left">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Contact Name *</label>
                  <input
                    type="text"
                    required
                    value={newLeadName}
                    onChange={e => setNewLeadName(e.target.value)}
                    placeholder="E.g. Jennifer Lopez"
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Contact Email *</label>
                    <input
                      type="email"
                      required
                      value={newLeadEmail}
                      onChange={e => setNewLeadEmail(e.target.value)}
                      placeholder="jennifer@gala.com"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Contact Phone *</label>
                    <input
                      type="text"
                      required
                      value={newLeadPhone}
                      onChange={e => setNewLeadPhone(e.target.value)}
                      placeholder="202-555-0182"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Event Type</label>
                    <select
                      value={newLeadType}
                      onChange={e => setNewLeadType(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                    >
                      <option value="Corporate">Corporate Activation</option>
                      <option value="Wedding">Wedding Celebration</option>
                      <option value="VIP Gala">VIP Gala / Birthday</option>
                      <option value="Other">Other Event Type</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Event Date</label>
                    <input
                      type="date"
                      value={newLeadDate}
                      onChange={e => setNewLeadDate(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Notes / Event details</label>
                  <textarea
                    rows={3}
                    value={newLeadNotes}
                    onChange={e => setNewLeadNotes(e.target.value)}
                    placeholder="Wants DSLR glamour filter with custom sequin gold backdrop..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors resize-none"
                  />
                </div>

                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsAddLeadModalOpen(false)}
                    className="flex-1 py-2.5 border border-zinc-300 hover:bg-zinc-100 text-zinc-700 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-gradient-to-r from-primary to-accent hover:from-primary/95 hover:to-accent/95 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md shadow-primary/10"
                  >
                    Create Lead
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Convert Lead to Booking Modal Overlay */}
        {isConvertModalOpen && convertingLead && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="relative w-full max-w-lg bg-white text-zinc-900 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
              {/* Modal Header */}
              <div className="flex justify-between items-center px-6 py-4 bg-zinc-50 border-b border-zinc-200">
                <span className="text-xs font-black text-zinc-500 uppercase tracking-widest">Convert Lead to Booking</span>
                <button 
                  onClick={() => setIsConvertModalOpen(false)}
                  className="p-1 hover:bg-zinc-200 text-zinc-550 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSaveConvertBooking} className="p-6 overflow-y-auto flex flex-col gap-4 text-left">
                {/* Lead Summary Info */}
                <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-200/60 flex flex-col gap-1.5 text-xs">
                  <h4 className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider">Lead Profile Details</h4>
                  <p className="font-bold text-zinc-800">{convertingLead.name} ({convertingLead.email})</p>
                  {convertingLead.notes && (
                    <p className="text-[11px] text-zinc-500 italic mt-1 leading-relaxed border-t border-zinc-150 pt-1.5">
                      " {convertingLead.notes} "
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Event Date *</label>
                    <input
                      type="date"
                      required
                      value={convertingLead.eventDate || ''}
                      onChange={e => setConvertingLead(prev => prev ? { ...prev, eventDate: e.target.value } : null)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Event Timing</label>
                    <input
                      type="text"
                      required
                      value={convEventTime}
                      onChange={e => setConvEventTime(e.target.value)}
                      placeholder="6:00 PM - 10:00 PM"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Venue Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Hotel Ritz-Carlton Ballroom"
                      value={convVenueName}
                      onChange={e => setConvVenueName(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Venue Address *</label>
                    <input
                      type="text"
                      required
                      placeholder="1150 22nd St NW, Washington, DC"
                      value={convVenueAddress}
                      onChange={e => setConvVenueAddress(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Select Package</label>
                    <select
                      value={convPackageId}
                      onChange={e => {
                        const pid = e.target.value;
                        setConvPackageId(pid);
                        const pkg = packages.find(p => p.id === pid);
                        if (pkg) setConvCustomPrice(pkg.price);
                      }}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                    >
                      {packages.map(p => (
                        <option key={p.id} value={p.id}>{p.name} (${p.price})</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Base Price Override ($)</label>
                    <input
                      type="number"
                      required
                      value={convCustomPrice}
                      onChange={e => setConvCustomPrice(Number(e.target.value))}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors font-mono"
                    />
                  </div>
                </div>

                {/* Addons multi selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Optional Service Upgrades</label>
                  <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                    {systemSettings?.pricingAddons.map(addon => {
                      const isChecked = convAddOns.some(a => a.id === addon.id);
                      return (
                        <div 
                          key={addon.id} 
                          onClick={() => handleToggleConvAddOn(addon)}
                          className={`p-2 rounded-xl border text-[11px] font-bold cursor-pointer transition-all flex items-center justify-between ${
                            isChecked ? 'bg-primary/5 border-primary text-primary' : 'bg-zinc-50 border-zinc-200 text-zinc-700'
                          }`}
                        >
                          <span className="truncate">{addon.name}</span>
                          <span className="shrink-0 font-mono text-[10px] text-zinc-500 font-bold ml-1">+${addon.price}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Booking Status</label>
                    <select
                      value={convStatus}
                      onChange={e => setConvStatus(e.target.value as any)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs text-zinc-900 focus:outline-none focus:border-primary transition-colors"
                    >
                      <option value="pending">Pending Admin Review</option>
                      <option value="confirmed">Confirmed / Active Booking</option>
                    </select>
                  </div>

                  <div className="flex flex-col justify-end text-right p-1 text-xs">
                    <p className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider leading-none mb-1">Calculated Estimate (incl. tax)</p>
                    <p className="text-lg font-black text-primary font-mono leading-none">
                      {(() => {
                        const basePrice = Number(convCustomPrice) || 0;
                        const addonsTotal = convAddOns.reduce((sum, a) => sum + a.price, 0);
                        const sub = basePrice + addonsTotal;
                        const taxRate = systemSettings?.taxRate !== undefined ? systemSettings.taxRate : 8.0;
                        const total = sub * (1 + taxRate / 100);
                        return formatCurrency(total);
                      })()}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsConvertModalOpen(false)}
                    className="flex-1 py-2.5 border border-zinc-350 hover:bg-zinc-150 text-zinc-700 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer text-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-gradient-to-r from-primary to-accent hover:from-primary/95 hover:to-accent/95 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md shadow-primary/15"
                  >
                    Approve & Book Event
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Invoice Modal Overlay */}
        {selectedInvoice && selectedInvoiceBooking && (() => {
          const inv = selectedInvoice;
          const bk = selectedInvoiceBooking;
          const balance = inv.amountDue - inv.amountPaid;
          
          const taxRate = inv.taxRate !== undefined ? inv.taxRate : 0.0;
          const subtotal = inv.subtotal !== undefined ? inv.subtotal : (taxRate > 0 ? (inv.amountDue / (1 + taxRate / 100)) : inv.amountDue);
          const taxAmount = inv.taxAmount !== undefined ? inv.taxAmount : (inv.amountDue - subtotal);
          
          return (
            <div className="fixed inset-0 z-50 bg-slate-100 overflow-y-auto flex flex-col animate-in fade-in duration-200">
              {/* Full-width sticky header inside fullscreen viewer */}
              <div className="w-full px-6 py-4 bg-white border-b border-slate-200/80 flex justify-between items-center text-slate-800 shrink-0 sticky top-0 z-20 no-print">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[2px]">Client Ledger Invoice</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">Select "Save as PDF" to download</span>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl border border-slate-200 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#7C6FF7] stroke-[1.5]" /> Print / PDF
                  </button>
                  <button 
                    onClick={() => {
                      setSelectedInvoice(null);
                      setSelectedInvoiceBooking(null);
                    }}
                    className="px-4 py-2 bg-[#7C6FF7] hover:bg-[#6355e6] text-white rounded-xl transition-colors cursor-pointer text-xs font-bold uppercase tracking-wider"
                  >
                    Back to Console
                  </button>
                </div>
              </div>

              {/* Print Styles Dynamic Block */}
              <style dangerouslySetInnerHTML={{__html: `
                @media print {
                  html, body {
                    overflow: visible !important;
                    height: auto !important;
                    background: white !important;
                    color: black !important;
                  }
                  body * {
                    visibility: hidden !important;
                  }
                  .print-invoice-area, .print-invoice-area * {
                    visibility: visible !important;
                  }
                  .print-invoice-area {
                    position: absolute !important;
                    left: 0 !important;
                    top: 0 !important;
                    width: 100% !important;
                    max-height: none !important;
                    height: auto !important;
                    box-shadow: none !important;
                    border: none !important;
                    background: white !important;
                    color: black !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    overflow: visible !important;
                  }
                  .print-page {
                    page-break-after: always !important;
                    break-after: page !important;
                    display: block !important;
                    background: white !important;
                    box-sizing: border-box !important;
                    min-height: 297mm !important; /* A4 height */
                  }
                  .print-page:last-child {
                    page-break-after: avoid !important;
                    break-after: avoid !important;
                  }
                  .no-print, .no-print * {
                    display: none !important;
                    visibility: hidden !important;
                  }
                }
              `}} />

              {/* Print Page Wrapper containing white sheet */}
              <div className="flex-grow w-full flex justify-center bg-slate-100 p-4 md:p-8 overflow-y-auto no-print-scroll">
                <div className="w-full max-w-3xl flex flex-col gap-6 print-invoice-area">
                  
                  {/* PAGE 1: INVOICE */}
                  <div className="print-page w-full bg-white text-zinc-900 rounded-2xl shadow-2xl p-8 md:p-12 flex flex-col justify-between min-h-[950px] border border-zinc-200/50">
                    <div>
                      {/* Brand Header */}
                      <div className="flex justify-between items-start border-b border-zinc-200 pb-6">
                        <div>
                          <h1 className="text-4xl font-extrabold tracking-tight text-zinc-955 uppercase mb-2">INVOICE</h1>
                          <p className="text-zinc-900 text-xs font-bold leading-normal font-sans">
                            Apex Snaps Inc.<br />
                            2496 Sycamore Lakes CV,<br />
                            Herndon VA 20171<br />
                            info@apexsnaps.com<br />
                            571-430-5887
                          </p>
                        </div>

                        {/* Beautiful HTML/CSS replica of the AS Logo */}
                        <div className="flex flex-col items-center select-none" style={{ fontFamily: 'sans-serif' }}>
                          <div className="flex items-center text-5xl font-black tracking-tighter leading-none" style={{ letterSpacing: '-0.08em' }}>
                            <span className="text-[#FF2D55]">A</span>
                            <span className="text-[#007AFF] -ml-1">S</span>
                          </div>
                          <span className="text-[8px] font-black tracking-[4px] text-zinc-955 uppercase mt-1.5 mr-[-4px]">APEXSNAPS.COM</span>
                        </div>
                      </div>

                      {/* Customer & Invoice details info grid */}
                      <div className="grid grid-cols-12 gap-4 border-b border-zinc-200 py-6 text-xs text-zinc-800 leading-normal font-sans">
                        {/* Invoice For */}
                        <div className="col-span-6 flex gap-4">
                          <span className="font-bold text-zinc-400 uppercase tracking-wider text-[10px] w-24 shrink-0">Invoice For</span>
                          <div className="flex flex-col text-zinc-900">
                            <span className="font-bold text-zinc-955 text-sm">{inv.customerName}</span>
                            <span className="text-zinc-650">{bk.customerEmail}</span>
                            <span className="text-zinc-655">{bk.customerPhone}</span>
                          </div>
                        </div>
                        
                        {/* Invoice Details */}
                        <div className="col-span-6 flex justify-end">
                          <div className="flex flex-col gap-1 w-full max-w-[240px]">
                            <div className="flex justify-between">
                              <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px]">Invoice Number</span>
                              <span className="font-semibold text-zinc-900">{inv.id}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px]">Invoice Date</span>
                              <span className="font-semibold text-zinc-900">{formatDateDisplay(inv.createdAt.split('T')[0])}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px]">Final Payment Due</span>
                              <span className="font-semibold text-zinc-900">{formatDateDisplay(inv.dueDate)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Line Items Table */}
                      <div className="mt-6">
                        <table className="w-full text-left border-collapse text-xs font-sans">
                          <thead>
                            <tr className="border-b border-zinc-350 text-[10px] text-zinc-950 font-bold uppercase bg-zinc-50/10">
                              <th className="py-2.5 px-2 font-bold">Description</th>
                              <th className="py-2.5 px-2 text-right font-bold w-20">Quantity</th>
                              <th className="py-2.5 px-2 text-right font-bold w-28">Unit Price</th>
                              <th className="py-2.5 px-2 text-right font-bold w-28">Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            <tr>
                              <td className="py-4 px-2 text-zinc-800 align-top">
                                <span className="font-bold text-zinc-955 text-sm block">{bk.packageName || inv.packageName || 'Premium Photo Booth'}</span>
                                <span className="block text-zinc-500 text-[11px] font-semibold mt-1">
                                  {bk ? `${formatDateDisplay(bk.eventDate)}: ${bk.eventTime}` : ''}
                                </span>
                                <span className="block text-zinc-500 text-[11px] font-semibold mt-0.5">
                                  {bk.venueAddress}
                                </span>
                                
                                <div className="mt-4">
                                  <span className="font-bold text-zinc-700 text-[11px] block mb-1.5">Package Includes:</span>
                                  <ul className="list-disc list-inside space-y-1 pl-1 text-[11px] text-zinc-650 leading-relaxed font-sans">
                                    {getPackageFeatures(bk.packageName || inv.packageName || '').map((feat, idx) => (
                                      <li key={idx}>{feat}</li>
                                    ))}
                                  </ul>
                                </div>
                              </td>
                              <td className="py-4 px-2 text-right font-semibold text-zinc-900 align-top">1</td>
                              <td className="py-4 px-2 text-right text-zinc-700 font-mono align-top">
                                {formatCurrency(bk.packagePrice !== undefined ? bk.packagePrice : (subtotal - bk.addOns.reduce((sum, a) => sum + a.price, 0)))}
                              </td>
                              <td className="py-4 px-2 text-right font-bold text-zinc-955 font-mono align-top">
                                {formatCurrency(bk.packagePrice !== undefined ? bk.packagePrice : (subtotal - bk.addOns.reduce((sum, a) => sum + a.price, 0)))} T
                              </td>
                            </tr>
                            
                            {/* Addons if present */}
                            {bk.addonsPrice !== undefined ? (
                              <tr className="border-t border-zinc-100">
                                <td className="py-4 px-2 text-zinc-855 align-top">
                                  <span className="font-bold text-zinc-955 block">Upgrade Add-ons</span>
                                  <span className="block text-[10px] text-zinc-400 mt-0.5">
                                    {bk.addOns.map(a => a.name).join(', ') || 'Selected options'}
                                  </span>
                                </td>
                                <td className="py-4 px-2 text-right font-semibold text-zinc-900 align-top">1</td>
                                <td className="py-4 px-2 text-right text-zinc-700 font-mono align-top">{formatCurrency(bk.addonsPrice)}</td>
                                <td className="py-4 px-2 text-right font-bold text-zinc-955 font-mono align-top">{formatCurrency(bk.addonsPrice)} T</td>
                              </tr>
                            ) : (
                              bk.addOns.map((addon) => (
                                <tr key={addon.id} className="border-t border-zinc-100">
                                  <td className="py-4 px-2 text-zinc-855 align-top">
                                    <span className="font-bold text-zinc-955 block">{addon.name}</span>
                                    <span className="block text-[10px] text-zinc-400 mt-0.5">Upgrade option addon</span>
                                  </td>
                                  <td className="py-4 px-2 text-right font-semibold text-zinc-900 align-top">1</td>
                                  <td className="py-4 px-2 text-right text-zinc-700 font-mono align-top">{formatCurrency(addon.price)}</td>
                                  <td className="py-4 px-2 text-right font-bold text-zinc-955 font-mono align-top">{formatCurrency(addon.price)} T</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Notes & Totals block */}
                    <div className="grid grid-cols-12 gap-8 mt-8 border-t border-zinc-200 pt-6 text-xs font-sans">
                      {/* Notes Column */}
                      <div className="col-span-7 flex flex-col gap-2">
                        <h4 className="text-[11px] text-zinc-955 font-bold uppercase tracking-wider">Notes</h4>
                        <p className="text-zinc-650 text-[11px] leading-relaxed max-w-md whitespace-pre-line">
                          {bk.notes || 'Per customer request - standard reservation setup.'}
                        </p>
                      </div>
                      
                      {/* Totals Column */}
                      <div className="col-span-5 flex flex-col gap-2.5 text-right text-zinc-650">
                        <div className="flex justify-between border-b border-zinc-100 pb-1.5">
                          <span>Subtotal</span>
                          <span className="font-semibold text-zinc-900 font-mono">{formatCurrency(subtotal)}</span>
                        </div>
                        {taxAmount > 0 && (
                          <div className="flex justify-between border-b border-zinc-100 pb-1.5">
                            <span>Tax ({formatCurrency(subtotal)} × {taxRate.toFixed(1)}%)</span>
                            <span className="font-semibold text-zinc-900 font-mono">{formatCurrency(taxAmount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between pt-1">
                          <span className="text-xs font-black text-zinc-900 uppercase tracking-wider">Total Cost</span>
                          <span className="text-sm font-black text-zinc-95b font-mono border-b-2 border-double border-zinc-350 pb-0.5">
                            {formatCurrency(inv.amountDue)}
                          </span>
                        </div>
                        
                        {inv.amountPaid > 0 && (
                          <div className="flex justify-between text-zinc-550 pt-1 text-[10px]">
                            <span>Amount Paid:</span>
                            <span className="font-semibold font-mono">-{formatCurrency(inv.amountPaid)}</span>
                          </div>
                        )}
                        {balance > 0 && (
                          <div className="flex justify-between text-zinc-900 pt-1 font-bold text-xs">
                            <span>Balance Due:</span>
                            <span className="font-bold font-mono text-[#007AFF]">{formatCurrency(balance)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* generated-on timestamp footer */}
                    <div className="border-t border-zinc-100 pt-6 text-center text-[10px] text-zinc-400 italic mt-8 shrink-0">
                      This invoice was generated on {formatDateDisplay(inv.createdAt.split('T')[0])} at 12:00 PM EDT
                    </div>
                  </div>

                  {/* PAGE 2: CONTRACT PAGE 1 */}
                  <div className="print-page w-full bg-white text-zinc-900 rounded-2xl shadow-2xl p-8 md:p-12 flex flex-col justify-between min-h-[950px] border border-zinc-200/50">
                    <div>
                      <h2 className="text-xl font-black text-center text-zinc-955 uppercase tracking-wider mb-8 font-display">Contract</h2>
                      <div className="text-[11px] text-zinc-700 leading-relaxed space-y-4 font-sans">
                        <p>
                          Welcome to Apex Snaps Inc. We are delighted to provide you with our photo booth rental services. Please carefully review the following Terms of Service ("Terms") that outline the agreement between you (referred to as "Customer," "Client," "You," or "Your") and Apex Snaps Inc (referred to as "Company," "We," "Us," or "Our") regarding the use of our photo booth rental services. By booking our services, you acknowledge that you have read, understood, and agree to be bound by these Terms.
                        </p>

                        <div>
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Rental Agreement</h4>
                          <p className="mb-2">
                            <strong>Rental Period:</strong> The rental period begins at the agreed start time and ends at the agreed end time. Additional charges may apply for extending the rental period beyond the agreed time.
                          </p>
                          <p className="mb-2">
                            <strong>Booking Confirmation:</strong> No payment is mandatory to place your booking and reservation. A deposit of 50% secures and locks in your date. The remaining balance is requested to be paid before the event start time. We reserve the right to cancel or reschedule a booking if unforeseen circumstances arise, in which case a full refund of any payments made will be provided.
                          </p>
                          <p className="mb-2">
                            <strong>Equipment Use:</strong> Our photo booth and related equipment shall be used solely for its intended purpose and in accordance with our instructions. Any damage caused due to misuse, neglect, or intentional actions will be the responsibility of the customer and may incur additional charges.
                          </p>
                          <p className="mb-2">
                            <strong>Space and Placement:</strong> The Customer will arrange for appropriate space and access for the Photo Booth at the Event’s venue along with necessary power. A standard 110v, 15 amp, 3-prong electrical outlet from a reliable power source is required at the photo booth location. The Customer shall provide specifics related to space, shelter, power, and whatever else is deemed necessary.
                          </p>
                          <p className="mb-2">
                            <strong>Seamless Sharing & Connectivity (INTERNET):</strong> To ensure instant delivery of your photo booth photos and videos, a reliable internet connection is required at the event venue. If an internet connection isn't available, we can still provide guests with immediate access to their photos and videos through an add-on purchase of cellular hotspot option.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Payment and Cancellation</h4>
                          <p className="mb-2">
                            <strong>Payment & Deposit:</strong> No payment is mandatory for booking and reservation. A 50% deposit secures and locks in your date. This amount will be applied to your final balance. The full balance is requested to be paid before the event start time.
                          </p>
                          <p className="mb-2">
                            <strong>Cancellation by Customer:</strong> In the event of cancellation, the following refund policy applies:
                          </p>
                          <ul className="list-disc list-inside pl-2 mb-2 space-y-1">
                            <li>Cancellations made 7 or more days before your rental date will receive a full refund of your deposit, minus a $5.00 processing fee.</li>
                            <li>If you need to cancel within 7 days of your event, we understand plans change. You may receive a partial refund under special circumstances, or you can choose to transfer your payment to a new booking for added flexibility.</li>
                          </ul>
                          <p className="mb-2">
                            <strong>Cancellation by Company:</strong> We reserve the right to cancel a booking due to unforeseen circumstances or if we believe the event may breach our policies or local laws. In such cases, a full refund of any payments made will be provided.
                          </p>
                        </div>

                        <div className="pt-3 border-t border-zinc-100">
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-2">{bk?.packageName || 'Package'} - Specific Terms & Responsibilities</h4>
                          <ul className="list-disc list-inside space-y-1.5 pl-1 text-zinc-700">
                            {getPackageSpecificTerms(bk?.packageId || 'digital-booth').map((term, idx) => (
                              <li key={idx}>{term}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Liability and Indemnity</h4>
                          <p className="mb-2">
                            <strong>Customer Responsibility:</strong> The customer is responsible for the conduct of all event participants using the photo booth. Any damage to the photo booth or other equipment caused by event participants will be the customer's responsibility and may result in additional charges.
                          </p>
                          <p className="mb-2">
                            <strong>Liability:</strong> We shall not be held liable for any loss, damage, injury, or claims arising out of or related to the use of our services, equipment, or props. This includes but is not limited to any direct, indirect, incidental, or consequential damages.
                          </p>
                          <p className="mb-2">
                            <strong>Indemnity:</strong> The customer agrees to indemnify, defend, and hold harmless Apex Snaps Inc, its employees, and agents from any claims, demands, damages, costs, and expenses arising from the customer's use of our services.
                          </p>
                          <p className="mb-2">
                            <strong>Service Guarantee & Limitations:</strong> We strive for flawless operation. However, should the photo booth fail to be fully operational for your event, your only remedy will be a complete refund. By accepting this, you agree to waive any claims for additional consequential damages or liabilities. In instances where unforeseen conditions, beyond our reasonable control, allow for only partial service provision, the applicable payments will be prorated and mutually agreed upon at that time.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* PAGE 3: CONTRACT PAGE 2 */}
                  <div className="print-page w-full bg-white text-zinc-900 rounded-2xl shadow-2xl p-8 md:p-12 flex flex-col justify-between min-h-[950px] border border-zinc-200/50">
                    <div>
                      <div className="text-[11px] text-zinc-700 leading-relaxed space-y-4 font-sans">
                        <div>
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Intellectual Property</h4>
                          <p className="mb-2">
                            <strong>Photo Rights:</strong> The customer retains all rights to the photos taken during the rental period. However, we reserve the right to use these photos for promotional purposes, including but not limited to our website, social media, and marketing materials.
                          </p>
                          <p className="mb-2">
                            <strong>Proprietary Materials:</strong> All materials provided by us, including but not limited to logos, designs, and software, remain our exclusive property. No part of these materials may be reproduced or used without our prior written consent.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Rescheduling</h4>
                          <p className="mb-2">
                            In the event that the Customer requires a rescheduling of the booked service, Company will make reasonable efforts to accommodate such requests, subject to availability. However, it is acknowledged by both parties that Company may not be able to provide the services on the requested rescheduled date due to prior commitments or other limitations. In such cases, Company reserves the right to provide alternative dates for the provision of services, or if no suitable alternative is available, to cancel the booking upon mutual agreement between both parties. Any fees or deposits paid by the Customer shall be subject to the terms of cancellation outlined in this agreement.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Safety and Environment</h4>
                          <p className="mb-2">
                            It is the Customer's responsibility to provide Apex Snaps Inc. and our attendants with a safe working environment, free from hazards, attacks, threats of violence, or any form of harassment.
                          </p>
                          <p className="mb-2">
                            Our attendant reserves the right to immediately cease operations and secure all equipment if the environment becomes unsafe. In such circumstances, no refunds will be issued.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Governing Law</h4>
                          <p className="mb-2">
                            This Agreement will be governed by and interpreted in accordance with the laws of the Commonwealth of Virginia, where our company is located.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Miscellaneous</h4>
                          <p className="mb-2">
                            <strong>Severability:</strong> If any provision of these Terms is found to be invalid, illegal, or unenforceable, the remaining provisions shall continue in full force and effect.
                          </p>
                          <p className="mb-2">
                            <strong>Modification:</strong> We reserve the right to modify or update these Terms at any time without prior notice. The updated Terms will be effective from the date of publication on our website.
                          </p>
                          <p className="mb-2">
                            <strong>Entire Agreement:</strong> These Terms constitute the entire agreement between you and Apex Snaps Inc regarding the use of our services and supersede any prior agreements or understandings.
                          </p>
                        </div>

                        <p className="font-bold text-zinc-955 mt-4">
                          By booking our photo booth rental services, you affirm that you have read, understood, and agreed to these Terms of Service. If you have any questions or concerns, please contact us for clarification.
                        </p>
                      </div>
                    </div>

                    {/* Signature block details */}
                    <div className="flex flex-col items-end text-right mt-12 pt-8 border-t border-zinc-150">
                      <div style={{ color: '#2563eb', fontFamily: "'Pacifico', 'Great Vibes', 'Brush Script MT', cursive", fontSize: '1.2rem', lineHeight: '1.6' }} className="flex flex-col items-end gap-1 font-semibold">
                        <div>Signed by: {bk.signatureName || inv.customerName}</div>
                        <div>Signed On: {bk.signedAt || (formatDateDisplay(inv.createdAt.split('T')[0]) + ' at 12:00 PM EDT')}</div>
                        <div>IP Address: {bk.clientIp || '146.75.222.163'}</div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Inline Actions inside sheet bottom */}
              <div className="p-6 bg-white border-t border-slate-200/80 flex justify-end gap-3 no-print sticky bottom-0 z-20">
                <button 
                  onClick={() => {
                    setSelectedInvoice(null);
                    setSelectedInvoiceBooking(null);
                  }}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer bg-white"
                >
                  Back to Console
                </button>
              </div>
            </div>
          );
        })()}

        {/* Booking Papers Modal Overlay */}
        {selectedBookingPapers && (() => {
          const bk = selectedBookingPapers;
          
          const taxRate = bk.taxRate !== undefined ? bk.taxRate : 0.0;
          const subtotal = bk.subtotal !== undefined ? bk.subtotal : (taxRate > 0 ? (bk.totalPrice / (1 + taxRate / 100)) : bk.totalPrice);
          const taxAmount = bk.tax !== undefined ? bk.tax : (bk.totalPrice - subtotal);
          
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
              <div className="relative w-full max-w-2xl bg-white text-zinc-900 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] print-papers-area">
                {/* Modal Header */}
                <div className="flex justify-between items-center px-6 py-4 bg-zinc-50 border-b border-zinc-200 no-print">
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Booking Agreement</span>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => window.print()}
                      className="p-2 hover:bg-zinc-200 text-zinc-650 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
                    >
                      <Printer className="w-4 h-4" /> Print PDF
                    </button>
                    <button 
                      onClick={() => setSelectedBookingPapers(null)}
                      className="p-2 hover:bg-zinc-200 text-zinc-650 rounded-lg transition-colors cursor-pointer"
                      aria-label="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                
                {/* Document Content */}
                <div className="flex-grow overflow-y-auto p-8 md:p-12 text-left" id="print-papers-content">
                  <div className="flex flex-col gap-6 text-zinc-900 font-sans">
                    
                    {/* Brand Header */}
                    <div className="flex justify-between items-start border-b-2 border-zinc-900 pb-6">
                      <div>
                        <h1 className="text-2xl font-black uppercase tracking-tight text-zinc-950 font-display">APEX SNAPS INC.</h1>
                        <p className="text-xs text-zinc-500 uppercase font-semibold mt-1">Premium Photo Production Rentals</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-black uppercase bg-zinc-950 text-white px-3 py-1 rounded font-mono">
                          AGREEMENT #{bk.id.toUpperCase()}
                        </span>
                        <p className="text-[10px] text-zinc-400 mt-2 font-bold uppercase">Created: {bk.createdAt ? formatDate(bk.createdAt.split('T')[0]) : formatDate(bk.eventDate)}</p>
                      </div>
                    </div>

                    {/* Service Agreement Title */}
                    <div className="text-center my-2">
                      <h2 className="text-base font-black uppercase tracking-widest border-y border-zinc-300 py-2">
                        EVENT RENTAL & SERVICE AGREEMENT
                      </h2>
                    </div>

                    {/* Parties info grid */}
                    <div className="grid grid-cols-2 gap-8 text-xs">
                      <div>
                        <h3 className="font-bold uppercase text-[10px] text-zinc-400 tracking-wider mb-2">SERVICE PROVIDER</h3>
                        <p className="font-bold text-zinc-900">Apex Snaps Inc.</p>
                        <p className="text-zinc-600 mt-1">VA, MD, & DC Region</p>
                        <p className="text-zinc-600">Email: info@apexsnaps.com</p>
                        <p className="text-zinc-600">Phone: 571-430-5887</p>
                      </div>
                      <div>
                        <h3 className="font-bold uppercase text-[10px] text-zinc-400 tracking-wider mb-2">THE CLIENT</h3>
                        <p className="font-bold text-zinc-900">{bk.customerName}</p>
                        <p className="text-zinc-600 mt-1">Email: {bk.customerEmail}</p>
                        <p className="text-zinc-600">Phone: {bk.customerPhone}</p>
                      </div>
                    </div>

                    {/* Event details block */}
                    <div className="bg-zinc-50 rounded-2xl p-6 border border-zinc-200 text-xs">
                      <h3 className="font-bold uppercase text-[10px] text-zinc-400 tracking-wider mb-4">EVENT & ACTIVATION DETAILS</h3>
                      <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                        <div>
                          <span className="text-[10px] text-zinc-400 uppercase font-bold block">Event Date</span>
                          <p className="font-bold text-zinc-900 mt-0.5">{formatDate(bk.eventDate)}</p>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 uppercase font-bold block">Activation Hours</span>
                          <p className="font-bold text-zinc-900 mt-0.5">{bk.eventTime}</p>
                        </div>
                        <div className="col-span-2">
                          <span className="text-[10px] text-zinc-400 uppercase font-bold block">Venue Location</span>
                          <p className="font-bold text-zinc-900 mt-0.5">{bk.venueName}</p>
                          <p className="text-zinc-600 mt-0.5">{bk.venueAddress}</p>
                        </div>
                      </div>
                    </div>

                    {/* Services list table */}
                    <div className="text-xs">
                      <h3 className="font-bold uppercase text-[10px] text-zinc-400 tracking-wider mb-3">RENTAL SERVICES & PRICING</h3>
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-zinc-300 font-bold uppercase text-[9px] text-zinc-500">
                            <th className="py-2">Description</th>
                            <th className="py-2 text-right">Price</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          <tr>
                            <td className="py-3 font-semibold text-zinc-900">
                              {bk.packageName} Baseline Package
                            </td>
                            <td className="py-3 text-right font-bold text-zinc-900">
                              {formatCurrency(subtotal - bk.addOns.reduce((sum, a) => sum + a.price, 0))}
                            </td>
                          </tr>
                          {bk.addOns.map((add) => (
                            <tr key={add.id}>
                              <td className="py-3 text-zinc-600">
                                + {add.name} Add-on Option
                              </td>
                              <td className="py-3 text-right font-bold text-zinc-900">
                                {formatCurrency(add.price)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Financial breakdown */}
                    <div className="flex justify-end mt-4">
                      <div className="w-64 flex flex-col gap-2.5 border-t border-zinc-300 pt-4 text-xs">
                        <div className="flex justify-between text-zinc-600">
                          <span>Subtotal:</span>
                          <span className="font-bold">{formatCurrency(subtotal)}</span>
                        </div>
                        {taxAmount > 0 && (
                          <div className="flex justify-between text-zinc-600">
                            <span>Sales Tax ({taxRate.toFixed(1)}%):</span>
                            <span className="font-bold">{formatCurrency(taxAmount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-zinc-950 font-bold text-sm border-t border-zinc-200 pt-2.5">
                          <span>Agreement Total:</span>
                          <span>{formatCurrency(bk.totalPrice)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Signature section */}
                    <div className="border-t border-zinc-200 pt-6 mt-6">
                      <h3 className="font-bold uppercase text-[10px] text-zinc-400 tracking-wider mb-4">SIGNATURE & EXECUTION</h3>
                      <p className="text-[10px] text-zinc-500 leading-relaxed mb-8">
                        This document serves as a binding rental and service agreement between Apex Snaps Inc. and the client. The client agrees to the terms and conditions governing photo booth equipment rentals, including liability for damage, setup timeline permissions at the venue, and cancellation policy timelines.
                      </p>
                      <div className="grid grid-cols-2 gap-8">
                        <div>
                          <span className="text-[9px] text-zinc-400 uppercase font-bold block mb-1">Service Provider Signature</span>
                          <div className="h-10 border-b border-zinc-300 flex items-end pb-1">
                            <span style={{ fontFamily: "'Brush Script MT', cursive", fontSize: '1.25rem' }} className="text-zinc-600">Alexander Apex</span>
                          </div>
                          <span className="text-[8px] text-zinc-400 block mt-1 uppercase font-semibold">Apex Snaps Representative</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-zinc-400 uppercase font-bold block mb-1">Client Digital Signature</span>
                          <div className="h-10 border-b border-zinc-300 flex items-end pb-1">
                            <span style={{ fontFamily: "'Brush Script MT', cursive", fontSize: '1.25rem' }} className="text-zinc-800">{bk.customerName}</span>
                          </div>
                          <span className="text-[8px] text-zinc-400 block mt-1 uppercase font-semibold">Digitally Signed & Confirmed</span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Modal Footer actions */}
                <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-200 flex justify-end gap-3 no-print">
                  <button 
                    onClick={() => setSelectedBookingPapers(null)}
                    className="px-4 py-2 border border-zinc-350 hover:bg-zinc-150 text-zinc-700 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                  body * {
                    visibility: hidden;
                  }
                  .print-papers-area, .print-papers-area * {
                    visibility: visible;
                  }
                  .print-papers-area {
                    position: absolute;
                    left: 0;
                    top: 0;
                    width: 100%;
                    max-width: 100% !important;
                    box-shadow: none !important;
                    border: none !important;
                    height: auto !important;
                    max-height: none !important;
                    overflow: visible !important;
                    background: white !important;
                    color: black !important;
                  }
                  .no-print {
                    display: none !important;
                  }
                }
              `}} />
            </div>
          );
        })()}

        {/* Global Command Palette Modal Overlay */}
        {isCommandPaletteOpen && (
          <div className="fixed inset-0 z-[100] flex justify-center pt-[15vh] bg-zinc-950/60 backdrop-blur-sm p-4">
            {/* Click outside to close */}
            <div className="fixed inset-0 z-0" onClick={() => {
              setIsCommandPaletteOpen(false);
              setGlobalSearchQuery('');
            }}></div>
            
            {/* Palette Panel */}
            <div className="relative z-10 w-full max-w-xl bg-white border border-zinc-200 shadow-2xl rounded-3xl overflow-hidden flex flex-col max-h-[60vh]">
              {/* Search input header */}
              <div className="p-4 border-b border-zinc-200 flex items-center gap-3">
                <svg className="w-5 h-5 text-zinc-450 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input 
                  type="text" 
                  autoFocus
                  placeholder="Search bookings, CRM leads, blogs, portfolio..."
                  value={globalSearchQuery}
                  onChange={(e) => setGlobalSearchQuery(e.target.value)}
                  className="w-full text-xs text-zinc-900 bg-transparent focus:outline-none placeholder-zinc-450"
                />
                <button 
                  onClick={() => {
                    setIsCommandPaletteOpen(false);
                    setGlobalSearchQuery('');
                  }}
                  className="text-[10px] bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded px-1.5 py-0.5 font-bold uppercase text-zinc-550 shrink-0 cursor-pointer"
                >
                  ESC
                </button>
              </div>

              {/* Search results listing */}
              <div className="p-4 overflow-y-auto flex-grow flex flex-col gap-4">
                {!globalSearchQuery ? (
                  <div className="text-center py-8 text-zinc-450 flex flex-col gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider">Apex Snaps Global Command Index</p>
                    <p className="text-[11px] leading-relaxed">Type above to search across active databases. Press Esc or click outside to dismiss.</p>
                  </div>
                ) : !hasGlobalResults ? (
                  <div className="text-center py-8 text-zinc-450">
                    <p className="text-xs">No records found matching "{globalSearchQuery}"</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 text-xs">
                    {/* Bookings Section */}
                    {globalSearchResults.bookings.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest block text-left">Bookings</span>
                        {globalSearchResults.bookings.map((b) => (
                          <div 
                            key={b.id} 
                            onClick={() => handleCommandPaletteJump('bookings', b.customerName)}
                            className="p-2.5 rounded-xl hover:bg-zinc-50 border border-transparent hover:border-zinc-200 flex justify-between items-center cursor-pointer transition-all text-left"
                          >
                            <div>
                              <p className="font-bold text-zinc-800">{b.customerName}</p>
                              <p className="text-[10px] text-zinc-450">{b.packageName} | {formatDate(b.eventDate)}</p>
                            </div>
                            <span className="text-[9px] font-bold uppercase text-primary font-mono">{b.id}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Leads Section */}
                    {globalSearchResults.leads.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest block text-left">CRM Leads</span>
                        {globalSearchResults.leads.map((l) => (
                          <div 
                            key={l.id} 
                            onClick={() => handleCommandPaletteJump('leads', l.name)}
                            className="p-2.5 rounded-xl hover:bg-zinc-50 border border-transparent hover:border-zinc-200 flex justify-between items-center cursor-pointer transition-all text-left"
                          >
                            <div>
                              <p className="font-bold text-zinc-800">{l.name}</p>
                              <p className="text-[10px] text-zinc-450">{l.email} | {l.eventType || 'Inquiry'}</p>
                            </div>
                            <span className="text-[9px] font-bold uppercase text-red-500">{l.status}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Blogs Section */}
                    {globalSearchResults.blogs.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest block text-left">Blog CMS Posts</span>
                        {globalSearchResults.blogs.map((b) => (
                          <div 
                            key={b.id} 
                            onClick={() => handleCommandPaletteJump('blog', b.title)}
                            className="p-2.5 rounded-xl hover:bg-zinc-50 border border-transparent hover:border-zinc-200 flex justify-between items-center cursor-pointer transition-all text-left"
                          >
                            <div>
                              <p className="font-bold text-zinc-800">{b.title}</p>
                              <p className="text-[10px] text-zinc-450">URL Slug: {b.slug}</p>
                            </div>
                            <span className="text-[9px] font-bold uppercase text-green-600">Published</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Gallery Section */}
                    {globalSearchResults.gallery.length > 0 && (
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest block text-left">Portfolio Gallery</span>
                        {globalSearchResults.gallery.map((g) => (
                          <div 
                            key={g.id} 
                            onClick={() => handleCommandPaletteJump('gallery', g.title)}
                            className="p-2.5 rounded-xl hover:bg-zinc-50 border border-transparent hover:border-zinc-200 flex justify-between items-center cursor-pointer transition-all text-left"
                          >
                            <div>
                              <p className="font-bold text-zinc-800">{g.title}</p>
                              <p className="text-[10px] text-zinc-450">Category: {g.category}</p>
                            </div>
                            <span className="text-[9px] font-bold uppercase text-zinc-500 font-mono">Showcase</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Global Toast Messaging Banner */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-[100] max-w-sm bg-zinc-900 border border-zinc-800 text-white rounded-2xl p-4 shadow-2xl flex items-start gap-3 animate-fade-in-up">
            <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5 border border-primary/20">
              <Check className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white">System Email Action</p>
              <p className="text-[11px] text-zinc-400 mt-1 leading-normal">{toastMessage}</p>
            </div>
          </div>
        )}

    </div>
  );
}
