import { 
  collection, doc, getDocs, getDoc, setDoc, addDoc, updateDoc, deleteDoc, query, where, orderBy, onSnapshot 
} from 'firebase/firestore';
import { db, isConfigValid } from './firebase';

// Interfaces matching Firestore collections
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'staff' | 'customer';
  phoneNumber?: string;
  createdAt: string;
  password?: string; // Client portal access credentials
}

export interface Package {
  id: string;
  name: string;
  tagline: string;
  description: string;
  price: number;
  features: string[];
  image: string;
  isActive: boolean;
}

export interface Booking {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  eventDate: string; // YYYY-MM-DD
  eventTime: string;
  eventType?: string;
  venueName: string;
  venueAddress: string;
  packageId: string;
  packageName: string;
  addOns: { id: string; name: string; price: number }[];
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  invoiceId?: string;
  subtotal?: number;
  tax?: number;
  taxRate?: number;
  createdAt: string;
  promoCode?: string;
  discountAmount?: number;
  notes?: string;
  signatureName?: string;
  clientSignature?: string;
  signedAt?: string;
  clientIp?: string;
  password?: string;
  packagePrice?: number;
  addonsPrice?: number;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  eventDate?: string;
  eventType?: string;
  notes?: string;
  status: 'new' | 'contacted' | 'quoted' | 'converted' | 'lost';
  createdAt: string;
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  eventDate: string;
  image?: string;
  isApproved: boolean;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  imageUrl: string;
  category: 'wedding' | 'corporate' | 'party' | 'ai-cards';
  createdAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  publishedAt: string;
  isPublished: boolean;
  seoTitle?: string;
  seoDescription?: string;
}

export interface Invoice {
  id: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  amountDue: number;
  amountPaid: number;
  status: 'unpaid' | 'partially-paid' | 'paid' | 'overdue';
  dueDate: string;
  createdAt: string;
  taxRate?: number;
  taxAmount?: number;
  subtotal?: number;
}

export interface Availability {
  id: string; // YYYY-MM-DD
  isBooked: boolean;
  blockedReason?: string;
}

export interface AppNotification {
  id: string;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface AddOn {
  id: string;
  name: string;
  price: number;
  description: string;
}

export interface Settings {
  companyName: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  pricingAddons: AddOn[];
  taxRate?: number;
  paymentStructure?: 'full' | 'percentage' | 'fixed';
  paymentValue?: number;
}

export interface PromoCode {
  id: string; // uppercase code
  code: string; // uppercase code
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  isActive: boolean;
  expirationDate?: string; // YYYY-MM-DD
  usageLimit?: number;
  usageCount: number;
  createdAt: string;
}

// Seed Data for LocalStorage fallbacks
const initialPackages: Package[] = [
  {
    id: 'digital-booth',
    name: 'Digital Booth',
    tagline: 'Modern Drop-off & Sleek Digital Sharing',
    description: 'Bespoke digital photo booth activations for weddings, corporate events, and parties. Easy drop-off setup with instant digital sharing.',
    price: 299,
    features: [
      'Unlimited sessions',
      'Standard template & start screen design',
      'Photos, GIFs, Boomerangs',
      'Digital sharing via text, email & AirDrop',
      'Choice of backdrop',
      'Free setup within 30 miles of ZIP Code 20171'
    ],
    image: 'https://res.cloudinary.com/didqd1ixw/image/upload/q_auto/f_auto/v1781275325/IMG_6116_smctlt.jpg',
    isActive: true
  },
  {
    id: 'premium-booth',
    name: 'Premium DSLR Booth',
    tagline: 'Premium Photo Booth with Custom Designed Prints',
    description: 'Studio grade lighting, professional DSLR camera clarity, and customized layouts/templates. Perfect for weddings and corporate branding.',
    price: 599,
    features: [
      'Professional DSLR camera with lighting',
      'Unlimited sessions',
      'Custom-designed 2x6 or 4x6 prints',
      'Digital sharing',
      'Personal online gallery',
      'Choice of backdrop',
      'Professional on-site attendant(s)',
      'Free setup within 30 miles of ZIP Code 20171'
    ],
    image: '/images/hero_booth_dc.png',
    isActive: true
  },
  {
    id: '360-booth',
    name: '360 Video Booth',
    tagline: 'Immersive Slow-Motion Video Experience',
    description: 'Step onto the platform and capture high-definition, slow-motion videos from all angles. Perfect for social media sharing.',
    price: 599,
    features: [
      'Allows for 1 to 4 guests',
      'Red carpet',
      'Unlimited sessions',
      'Custom video overlay + music',
      'Instant sharing to phone',
      'Professional on-site attendant(s)',
      'Free setup within 30 miles of ZIP Code 20171'
    ],
    image: 'https://res.cloudinary.com/didqd1ixw/video/upload/q_auto/f_auto/v1781273668/For_Subs_Riverside_dihh8a.mov',
    isActive: true
  },
  {
    id: 'glam-ai-booth',
    name: 'AI Generative Booth',
    tagline: 'Next-Gen AI & Vogue Celebrity Filters',
    description: 'Get the iconic flawless skin-smoothing filter or let guests transform into custom character trading cards instantly.',
    price: 650,
    features: [
      'Professional DSLR camera',
      'Unlimited sessions',
      'Custom-designed 4x6 prints',
      'Skin-softening filter',
      'Digital sharing',
      'Personal online gallery',
      'Plain white or black or green backdrop',
      'Professional on-site attendant(s)',
      'Free setup within 30 miles of ZIP Code 20171'
    ],
    image: '/images/wedding_booth.png',
    isActive: false
  }
];

const initialReviews: Review[] = [
  {
    id: 'rev-1',
    authorName: 'Victoria & James Sterling',
    rating: 5,
    comment: 'Apex Snaps made our wedding unforgettable! The Glam booth gave everyone that flawless Hollywood skin tone. Worth every single penny.',
    eventDate: '2026-05-15',
    isApproved: true,
    createdAt: '2026-05-16'
  },
  {
    id: 'rev-2',
    authorName: 'Marcus Vance, Google Events',
    rating: 5,
    comment: 'The AI Trading Cards booth was the highlight of our annual tech gala. The AI generation took seconds, and the holographic cards look amazing.',
    eventDate: '2026-06-01',
    isApproved: true,
    createdAt: '2026-06-02'
  },
  {
    id: 'rev-3',
    authorName: 'Charlotte Hayes',
    rating: 5,
    comment: 'Outstanding professionalism. The team arrived 2 hours early, styled the booth beautifully, and the guests couldn\'t get enough of the digital prints.',
    eventDate: '2026-04-20',
    isApproved: true,
    createdAt: '2026-04-21'
  }
];

const initialGallery: GalleryItem[] = [
  { id: 'gal-1', title: 'Elegant Wedding Setup', imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=600&auto=format&fit=crop', category: 'wedding', createdAt: '2026-04-10' },
  { id: 'gal-2', title: 'Glitz & Glam VIP Booth', imageUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=600&auto=format&fit=crop', category: 'wedding', createdAt: '2026-04-15' },
  { id: 'gal-3', title: 'Corporate Product Launch', imageUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?q=80&w=600&auto=format&fit=crop', category: 'corporate', createdAt: '2026-05-01' },
  { id: 'gal-4', title: 'Interactive Guest Portal', imageUrl: 'https://images.unsplash.com/photo-1505232458627-a72726f5b712?q=80&w=600&auto=format&fit=crop', category: 'party', createdAt: '2026-05-10' },
  { id: 'gal-5', title: 'AI Trading Card Preview', imageUrl: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?q=80&w=600&auto=format&fit=crop', category: 'ai-cards', createdAt: '2026-06-02' },
  { id: 'gal-6', title: 'High-Fashion B&W Vogue', imageUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=600&auto=format&fit=crop', category: 'corporate', createdAt: '2026-06-03' }
];

const initialBlogs: BlogPost[] = [
  {
    id: 'blog-1',
    slug: 'why-luxury-photo-booths-make-wedding-receptions',
    title: 'Why Luxury Photo Booths are a Wedding Reception Essential',
    excerpt: 'Discover how top-tier lighting, custom design overlays, and red carpet vibes transform a simple guest souvenir into a memorable highlight.',
    content: 'Photo booths are no longer just an afterthought tucked into the corner of your reception hall. In modern luxury wedding design, a bespoke photo experience serves as a centerpiece of entertainment. From professional studio-grade softbox lighting that mimics editorial shoots to custom overlays matching your floral configurations, top-tier booths like Apex Elite deliver. Guests leave with premium 4x6 dye-sublimated prints that remain as high-fidelity keepsakes for decades, while instantly uploading their customized high-res assets directly to their phone.',
    coverImage: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=600&auto=format&fit=crop',
    publishedAt: '2026-05-20',
    isPublished: true,
    seoTitle: 'Why Premium Wedding Photo Booths are Crucial | Apex Snaps',
    seoDescription: 'Learn why premium photo booth rentals with studio-grade lighting and custom overlays are essential for luxury wedding receptions.'
  },
  {
    id: 'blog-2',
    slug: 'interactive-ai-trading-cards-gamifying-corporate-galas',
    title: 'Interactive AI Trading Cards: Gamifying Corporate Galas',
    excerpt: 'AI is taking corporate entertainment by storm. Learn how Apex Snaps creates customized trading cards of attendees on the spot.',
    content: 'Gamifying corporate events is key to building genuine attendee engagement. In 2026, the apex of interaction is the AI-generated collector card. Using advanced neutral diffusion engines, Apex Snaps creates customized holographic trading cards for attendees. Within seconds, guests stand in front of the lens, choose a theme (e.g. Cyberpunk Innovator, Galactic Leader, or Renaissance Architect), and the AI replaces the background and textures their avatar with branded cards. It is an amazing conversation starter and creates high-conversion social media assets.',
    coverImage: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=600&auto=format&fit=crop',
    publishedAt: '2026-06-02',
    isPublished: true,
    seoTitle: 'AI Trading Cards for Corporate Events | Apex Snaps',
    seoDescription: 'Find out how AI-generated collectible trading cards elevate branding and engagement at premium corporate galas.'
  }
];

const defaultSettings: Settings = {
  companyName: 'Apex Snaps Inc.',
  contactEmail: 'info@apexsnaps.com',
  contactPhone: '571-430-5887',
  address: '2496 Sycamore Lakes CV, Herndon VA 20171',
  pricingAddons: [
    { id: 'idle-time', name: 'Idle Time', price: 50, description: 'Idle time during the event ($50/hr).' },
    { id: 'extra-hour', name: 'Additional Hours', price: 50, description: 'Additional operational hour of service ($50–$125/hr).' },
    { id: 'red-carpet', name: 'Red Carpet', price: 25, description: 'Premium red carpet setup ($25–$50).' },
    { id: 'special-backdrop', name: 'Special Backdrops', price: 50, description: 'Specialized backdrop options ($50–$500).' },
    { id: 'props', name: 'Props Pack', price: 25, description: 'Assorted premium props and accessories ($25–$200).' },
    { id: 'attendant-dropoff', name: 'Attendant (for Drop-off)', price: 25, description: 'On-site helper for drop-off booth operation.' },
    { id: 'backup-power', name: 'Backup Power', price: 50, description: 'Uninterruptible battery backup unit.' },
    { id: 'cellular-hotspot', name: 'Cellular Network (Hotspot)', price: 35, description: 'High-speed 5G mobile hotspot connectivity.' }
  ],
  taxRate: 0.0, // Sales tax handled during Stripe checkout
  paymentStructure: 'percentage',
  paymentValue: 50
};

// Initial Availability
const initialAvailability: Availability[] = [];

const initialUsers: UserProfile[] = [
  { uid: 'admin-1', email: 'admin@apexsnaps.com', displayName: 'Alexander Apex', role: 'admin', createdAt: '2026-01-01' },
  { uid: 'staff-1', email: 'staff@apexsnaps.com', displayName: 'Sarah Snaps', role: 'staff', createdAt: '2026-01-10' }
];

const initialBookings: Booking[] = [];

const initialInvoices: Invoice[] = [];

const initialLeads: Lead[] = [
  {
    id: 'ld-1001',
    name: 'Emily Rose (Marriott Hotel Group)',
    email: 'emily.rose@marriott.com',
    phone: '202-555-0199',
    eventDate: '2026-09-12',
    eventType: 'Corporate',
    notes: 'Inquiry for a corporate product launch. Interested in the AI Generative Trading Cards package for 400 attendees. Needs custom branded templates and digital sharing dashboards.',
    status: 'new',
    createdAt: '2026-06-11T14:32:00.000Z'
  },
  {
    id: 'ld-1002',
    name: 'David & Amanda (Wedding Reception)',
    email: 'david.amanda2026@gmail.com',
    phone: '703-555-0244',
    eventDate: '2026-10-17',
    eventType: 'Wedding',
    notes: 'DSLR Glam Booth setup. Wants a custom floral wall backdrop and black-and-white celebrity glow skin filters. Needs double prints for the guest book.',
    status: 'quoted',
    createdAt: '2026-06-10T09:15:00.000Z'
  },
  {
    id: 'ld-1003',
    name: 'Rebecca Thorne (Northrop Grumman)',
    email: 'rebecca.thorne@ngc.com',
    phone: '571-555-0311',
    eventDate: '2026-08-22',
    eventType: 'Corporate',
    notes: '360 Video Booth setup for VIP summer appreciation dinner. Will require red carpet layout and high-speed video shares.',
    status: 'contacted',
    createdAt: '2026-06-08T16:45:00.000Z'
  }
];

const initialNotifications: AppNotification[] = [];

const initialPromoCodes: PromoCode[] = [
  {
    id: 'PROMO10',
    code: 'PROMO10',
    discountType: 'percentage',
    discountValue: 10,
    isActive: true,
    usageCount: 0,
    createdAt: '2026-06-01T00:00:00.000Z'
  },
  {
    id: 'WELCOME50',
    code: 'WELCOME50',
    discountType: 'fixed',
    discountValue: 50,
    isActive: true,
    usageCount: 0,
    createdAt: '2026-06-01T00:00:00.000Z'
  }
];

// Helper to interact with LocalStorage
const getStorageItem = <T>(key: string, initial: T): T => {
  if (typeof window === 'undefined') return initial;
  const item = localStorage.getItem(key);
  if (!item) {
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(item);
};

const setStorageItem = <T>(key: string, value: T): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(value));
  }
};

// Clear old demo data local storage keys if they haven't been cleared yet
if (typeof window !== 'undefined' && !localStorage.getItem('apex_demo_data_cleared_v4')) {
  localStorage.removeItem('apex_users');
  localStorage.removeItem('apex_bookings');
  localStorage.removeItem('apex_avail');
  localStorage.removeItem('apex_invoices');
  localStorage.removeItem('apex_leads');
  localStorage.removeItem('apex_notifications');
  localStorage.setItem('apex_demo_data_cleared_v4', 'true');
}

// Unified DB API (Firebase Firestore or LocalStorage Mock Fallback)
export const dbAPI = {
  // --- USERS ---
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    if (isConfigValid && db) {
      const uRef = doc(db, 'users', uid);
      const snapshot = await getDoc(uRef);
      return snapshot.exists() ? (snapshot.data() as UserProfile) : null;
    } else {
      const users = getStorageItem<UserProfile[]>('apex_users', initialUsers);
      return users.find(u => u.uid === uid) || null;
    }
  },

  async saveUserProfile(profile: UserProfile): Promise<void> {
    if (isConfigValid && db) {
      await setDoc(doc(db, 'users', profile.uid), profile);
    } else {
      const users = getStorageItem<UserProfile[]>('apex_users', initialUsers);
      const idx = users.findIndex(u => u.uid === profile.uid);
      if (idx !== -1) users[idx] = profile;
      else users.push(profile);
      setStorageItem('apex_users', users);
    }
  },

  async getAllUsers(): Promise<UserProfile[]> {
    if (isConfigValid && db) {
      const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      if (snap.empty) {
        for (const u of initialUsers) {
          await setDoc(doc(db, 'users', u.uid), u);
        }
        return initialUsers;
      }
      return snap.docs.map(d => d.data() as UserProfile);
    } else {
      return getStorageItem<UserProfile[]>('apex_users', initialUsers);
    }
  },

  // --- PACKAGES ---
  async getPackages(): Promise<Package[]> {
    if (isConfigValid && db) {
      const snap = await getDocs(collection(db, 'packages'));
      if (snap.empty) {
        for (const p of initialPackages) {
          await setDoc(doc(db, 'packages', p.id), p);
        }
        return initialPackages;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Package));
    } else {
      let packages = getStorageItem<Package[]>('apex_packages_v2', initialPackages);
      if (packages.length > 0 && !packages.some(p => p.id === 'digital-booth')) {
        packages = initialPackages;
        setStorageItem('apex_packages_v2', packages);
      }
      return packages;
    }
  },

  async updatePackage(pack: Package): Promise<void> {
    if (isConfigValid && db) {
      await setDoc(doc(db, 'packages', pack.id), pack);
    } else {
      const packages = getStorageItem<Package[]>('apex_packages_v2', initialPackages);
      const idx = packages.findIndex(p => p.id === pack.id);
      if (idx !== -1) packages[idx] = pack;
      setStorageItem('apex_packages_v2', packages);
    }
  },

  // --- BOOKINGS ---
  async getBookings(): Promise<Booking[]> {
    if (isConfigValid && db) {
      const snap = await getDocs(query(collection(db, 'bookings'), orderBy('createdAt', 'desc')));
      if (snap.empty) {
        for (const b of initialBookings) {
          await setDoc(doc(db, 'bookings', b.id), b);
        }
        return initialBookings;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Booking));
    } else {
      let bookings = getStorageItem<Booking[]>('apex_bookings', initialBookings);
      if (bookings.length > 0 && (bookings[0].packageId === 'vogue-glam' || bookings[0].packageId === 'ai-fantasy' || bookings[0].packageId === 'apex-elite')) {
        bookings = initialBookings;
        setStorageItem('apex_bookings', bookings);
        setStorageItem('apex_invoices', initialInvoices);
      }
      return bookings;
    }
  },

  async createBooking(booking: Omit<Booking, 'id'>): Promise<Booking> {
    const newId = 'bk-' + Math.floor(1000 + Math.random() * 9000);
    const newBooking: Booking = { id: newId, ...booking };

    if (isConfigValid && db) {
      await setDoc(doc(db, 'bookings', newId), newBooking);
      // Mark date as booked
      await setDoc(doc(db, 'availability', booking.eventDate), {
        isBooked: true,
        blockedReason: `Booking: ${booking.customerName}`
      });
      // Generate Invoice
      const invId = 'inv-' + Math.floor(1000 + Math.random() * 9000);
      
      const taxRate = 0.0;
      const totalVal = booking.totalPrice;
      const subtotal = totalVal;
      const taxAmount = 0.0;

      const invoice: Invoice = {
        id: invId,
        bookingId: newId,
        customerId: booking.customerId,
        customerName: booking.customerName,
        amountDue: totalVal,
        amountPaid: 0,
        status: 'unpaid',
        dueDate: booking.eventDate,
        createdAt: new Date().toISOString(),
        taxRate,
        taxAmount,
        subtotal
      };
      await setDoc(doc(db, 'invoices', invId), invoice);
      await updateDoc(doc(db, 'bookings', newId), { 
        invoiceId: invId,
        subtotal,
        tax: taxAmount,
        taxRate
      });
      newBooking.invoiceId = invId;
      newBooking.subtotal = subtotal;
      newBooking.tax = taxAmount;
      newBooking.taxRate = taxRate;
    } else {
      const taxRate = 0.0;
      const totalVal = booking.totalPrice;
      const subtotal = totalVal;
      const taxAmount = 0.0;
 
      newBooking.subtotal = subtotal;
      newBooking.tax = taxAmount;
      newBooking.taxRate = taxRate;

      const bookings = getStorageItem<Booking[]>('apex_bookings', initialBookings);
      bookings.push(newBooking);
      setStorageItem('apex_bookings', bookings);

      // Book availability
      const avail = getStorageItem<Availability[]>('apex_avail', initialAvailability);
      avail.push({ id: booking.eventDate, isBooked: true, blockedReason: `Booking: ${booking.customerName}` });
      setStorageItem('apex_avail', avail);

      // Invoice
      const invId = 'inv-' + Math.floor(1000 + Math.random() * 9000);
      const invoices = getStorageItem<Invoice[]>('apex_invoices', initialInvoices);
      const invoice: Invoice = {
        id: invId,
        bookingId: newId,
        customerId: booking.customerId,
        customerName: booking.customerName,
        amountDue: totalVal,
        amountPaid: 0,
        status: 'unpaid',
        dueDate: booking.eventDate,
        createdAt: new Date().toISOString(),
        taxRate,
        taxAmount,
        subtotal
      };
      invoices.push(invoice);
      setStorageItem('apex_invoices', invoices);
      newBooking.invoiceId = invId;
    }
    await this.createNotification(`New booking request received from ${booking.customerName} for ${booking.eventDate}`);
    
    // Trigger email notifications asynchronously
    this.triggerEmailNotification('registered', newBooking).catch(err => 
      console.error('Failed to trigger customer registration email:', err)
    );
    this.triggerEmailNotification('admin_alert', newBooking).catch(err => 
      console.error('Failed to trigger admin alert email:', err)
    );

    return newBooking;
  },

  async updateBookingStatus(id: string, status: Booking['status']): Promise<void> {
    if (isConfigValid && db) {
      await updateDoc(doc(db, 'bookings', id), { status });
    } else {
      const bookings = getStorageItem<Booking[]>('apex_bookings', initialBookings);
      const idx = bookings.findIndex(b => b.id === id);
      if (idx !== -1) {
        bookings[idx].status = status;
        setStorageItem('apex_bookings', bookings);
      }
    }

    try {
      const booking = await this.getBookingById(id);
      if (booking) {
        if (status === 'confirmed') {
          this.triggerEmailNotification('confirmed', booking).catch(err => 
            console.error('Failed to trigger booking confirmation email:', err)
          );
        } else if (status === 'cancelled') {
          this.triggerEmailNotification('cancelled', booking).catch(err => 
            console.error('Failed to trigger booking cancellation email:', err)
          );
        }
      }
    } catch (err) {
      console.error('Error fetching booking for status update notification:', err);
    }
  },

  async getBookingById(id: string): Promise<Booking | null> {
    if (isConfigValid && db) {
      const docSnap = await getDoc(doc(db, 'bookings', id));
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Booking;
      }
      return null;
    } else {
      const bookings = getStorageItem<Booking[]>('apex_bookings', initialBookings);
      return bookings.find(b => b.id === id) || null;
    }
  },

  async triggerEmailNotification(
    type: 'registered' | 'confirmed' | 'cancelled' | 'day_of_event' | 'admin_alert' | 'price_revised', 
    booking: Booking
  ): Promise<boolean> {
    try {
      if (typeof window !== 'undefined') {
        const response = await fetch('/api/notify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ type, booking })
        });
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          console.error(`Email notification endpoint error: ${response.status}`, errData);
          return false;
        }
        const data = await response.json();
        return !!data.success;
      } else {
        console.log(`[Server Email trigger skipped for ${type} booking ${booking.id}]`);
        return true;
      }
    } catch (e) {
      console.error('Failed to trigger email notification:', e);
      return false;
    }
  },

  async triggerLeadNotification(lead: Lead): Promise<boolean> {
    try {
      if (typeof window !== 'undefined') {
        const response = await fetch('/api/notify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ type: 'lead_alert', lead })
        });
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          console.error(`Lead notification endpoint error: ${response.status}`, errData);
          return false;
        }
        const data = await response.json();
        return !!data.success;
      } else {
        console.log(`[Server Lead Email trigger skipped for lead ${lead.id}]`);
        return true;
      }
    } catch (e) {
      console.error('Failed to trigger lead email notification:', e);
      return false;
    }
  },

  async updateBookingPrice(id: string, totalPrice: number): Promise<void> {
    if (isConfigValid && db) {
      const bDoc = await getDoc(doc(db, 'bookings', id));
      if (bDoc.exists()) {
        const bk = bDoc.data() as Booking;
        const taxRate = bk.taxRate !== undefined ? bk.taxRate : 8.0;
        const subtotal = totalPrice / (1 + taxRate / 100);
        const taxAmount = totalPrice - subtotal;

        await updateDoc(doc(db, 'bookings', id), { 
          totalPrice,
          subtotal,
          tax: taxAmount
        });

        if (bk.invoiceId) {
          await updateDoc(doc(db, 'invoices', bk.invoiceId), { 
            amountDue: totalPrice,
            subtotal,
            taxAmount
          });
        }

        const updatedBooking = { 
          ...bk,
          totalPrice,
          subtotal,
          tax: taxAmount
        };

        this.triggerEmailNotification('price_revised', updatedBooking).catch(err => 
          console.error('Failed to send revised booking notification to client:', err)
        );
      }
    } else {
      const bookings = getStorageItem<Booking[]>('apex_bookings', initialBookings);
      const idx = bookings.findIndex(b => b.id === id);
      if (idx !== -1) {
        const taxRate = bookings[idx].taxRate !== undefined ? bookings[idx].taxRate : 8.0;
        const subtotal = totalPrice / (1 + taxRate / 100);
        const taxAmount = totalPrice - subtotal;

        bookings[idx].totalPrice = totalPrice;
        bookings[idx].subtotal = subtotal;
        bookings[idx].tax = taxAmount;
        setStorageItem('apex_bookings', bookings);

        if (bookings[idx].invoiceId) {
          const invoices = getStorageItem<Invoice[]>('apex_invoices', initialInvoices);
          const invIdx = invoices.findIndex(i => i.id === bookings[idx].invoiceId);
          if (invIdx !== -1) {
            invoices[invIdx].amountDue = totalPrice;
            invoices[invIdx].subtotal = subtotal;
            invoices[invIdx].taxAmount = taxAmount;
            setStorageItem('apex_invoices', invoices);
          }
        }

        const updatedBooking = bookings[idx];
        this.triggerEmailNotification('price_revised', updatedBooking).catch(err => 
          console.error('Failed to send revised booking notification to client:', err)
        );
      }
    }
  },

  async updateBookingPricingDetails(
    id: string, 
    packagePrice: number, 
    addonsPrice: number, 
    taxRate: number
  ): Promise<Booking | null> {
    const subtotal = packagePrice + addonsPrice;
    const taxAmount = (subtotal * taxRate) / 100;
    const totalPrice = subtotal + taxAmount;

    let updatedBooking: Booking | null = null;

    if (isConfigValid && db) {
      const bDoc = await getDoc(doc(db, 'bookings', id));
      if (bDoc.exists()) {
        const bk = bDoc.data() as Booking;
        const updates = {
          packagePrice,
          addonsPrice,
          subtotal,
          taxRate,
          tax: taxAmount,
          totalPrice
        };
        await updateDoc(doc(db, 'bookings', id), updates);
        updatedBooking = { ...bk, ...updates };

        if (bk.invoiceId) {
          await updateDoc(doc(db, 'invoices', bk.invoiceId), { 
            amountDue: totalPrice,
            subtotal,
            taxAmount,
            taxRate
          });
        }
      }
    } else {
      const bookings = getStorageItem<Booking[]>('apex_bookings', initialBookings);
      const idx = bookings.findIndex(b => b.id === id);
      if (idx !== -1) {
        bookings[idx].packagePrice = packagePrice;
        bookings[idx].addonsPrice = addonsPrice;
        bookings[idx].subtotal = subtotal;
        bookings[idx].taxRate = taxRate;
        bookings[idx].tax = taxAmount;
        bookings[idx].totalPrice = totalPrice;
        setStorageItem('apex_bookings', bookings);
        updatedBooking = bookings[idx];

        if (bookings[idx].invoiceId) {
          const invoices = getStorageItem<Invoice[]>('apex_invoices', initialInvoices);
          const invIdx = invoices.findIndex(i => i.id === bookings[idx].invoiceId);
          if (invIdx !== -1) {
            invoices[invIdx].amountDue = totalPrice;
            invoices[invIdx].subtotal = subtotal;
            invoices[invIdx].taxAmount = taxAmount;
            invoices[invIdx].taxRate = taxRate;
            setStorageItem('apex_invoices', invoices);
          }
        }
      }
    }

    if (updatedBooking) {
      // Send a revised price email notification to the client
      this.triggerEmailNotification('price_revised', updatedBooking).catch(err => 
        console.error('Failed to send revised booking notification to client:', err)
      );
    }

    return updatedBooking;
  },

  // --- LEADS ---
  async getLeads(): Promise<Lead[]> {
    if (isConfigValid && db) {
      const snap = await getDocs(query(collection(db, 'leads'), orderBy('createdAt', 'desc')));
      if (snap.empty) {
        for (const l of initialLeads) {
          await setDoc(doc(db, 'leads', l.id), l);
        }
        return initialLeads;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Lead));
    } else {
      return getStorageItem<Lead[]>('apex_leads', initialLeads);
    }
  },

  async createLead(lead: Omit<Lead, 'id' | 'status' | 'createdAt'>): Promise<Lead> {
    const newId = 'ld-' + Math.floor(1000 + Math.random() * 9000);
    const newLead: Lead = {
      id: newId,
      status: 'new',
      createdAt: new Date().toISOString(),
      ...lead
    };
    if (isConfigValid && db) {
      await setDoc(doc(db, 'leads', newId), newLead);
    } else {
      const leads = getStorageItem<Lead[]>('apex_leads', initialLeads);
      leads.push(newLead);
      setStorageItem('apex_leads', leads);
    }
    await this.createNotification(`New lead captured: ${lead.name} (${lead.eventType || 'General Enquiry'})`);
    
    // Trigger email notification to admin asynchronously
    this.triggerLeadNotification(newLead).catch(err => 
      console.error('Failed to trigger lead alert email:', err)
    );
    
    return newLead;
  },

  async updateLeadStatus(id: string, status: Lead['status']): Promise<void> {
    if (isConfigValid && db) {
      await updateDoc(doc(db, 'leads', id), { status });
    } else {
      const leads = getStorageItem<Lead[]>('apex_leads', initialLeads);
      const idx = leads.findIndex(l => l.id === id);
      if (idx !== -1) {
        leads[idx].status = status;
        setStorageItem('apex_leads', leads);
      }
    }
  },

  // --- REVIEWS ---
  async getReviews(onlyApproved = true): Promise<Review[]> {
    if (isConfigValid && db) {
      try {
        let snap;
        if (onlyApproved) {
          const q = query(collection(db, 'reviews'), where('isApproved', '==', true));
          snap = await getDocs(q);
        } else {
          snap = await getDocs(collection(db, 'reviews'));
        }
        if (snap.empty && !onlyApproved) {
          for (const r of initialReviews) {
            await setDoc(doc(db, 'reviews', r.id), r);
          }
          return onlyApproved ? initialReviews.filter(r => r.isApproved) : initialReviews;
        }
        const reviews = snap.docs.map(d => ({ id: d.id, ...d.data() } as Review));
        return reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      } catch (err) {
        console.warn("Firestore reviews fetch failed, falling back to local sort/mock:", err);
        const fallback = onlyApproved ? initialReviews.filter(r => r.isApproved) : initialReviews;
        return [...fallback].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }
    } else {
      const reviews = getStorageItem<Review[]>('apex_reviews', initialReviews);
      const filtered = onlyApproved ? reviews.filter(r => r.isApproved) : reviews;
      return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
  },

  async createReview(review: Omit<Review, 'id' | 'isApproved' | 'createdAt'>): Promise<Review> {
    const newId = 'rev-' + Math.floor(1000 + Math.random() * 9000);
    const newReview: Review = {
      id: newId,
      isApproved: false,
      createdAt: new Date().toISOString(),
      ...review
    };
    if (isConfigValid && db) {
      await setDoc(doc(db, 'reviews', newId), newReview);
    } else {
      const reviews = getStorageItem<Review[]>('apex_reviews', initialReviews);
      reviews.push(newReview);
      setStorageItem('apex_reviews', reviews);
    }
    await this.createNotification(`New review submitted by ${review.authorName} (${review.rating} Stars)`);
    return newReview;
  },

  async approveReview(id: string, approveStatus: boolean): Promise<void> {
    if (isConfigValid && db) {
      await updateDoc(doc(db, 'reviews', id), { isApproved: approveStatus });
    } else {
      const reviews = getStorageItem<Review[]>('apex_reviews', initialReviews);
      const idx = reviews.findIndex(r => r.id === id);
      if (idx !== -1) {
        reviews[idx].isApproved = approveStatus;
        setStorageItem('apex_reviews', reviews);
      }
    }
  },

  // --- GALLERY ---
  async getGalleryItems(): Promise<GalleryItem[]> {
    if (isConfigValid && db) {
      const snap = await getDocs(query(collection(db, 'galleries'), orderBy('createdAt', 'desc')));
      if (snap.empty) {
        for (const g of initialGallery) {
          await setDoc(doc(db, 'galleries', g.id), g);
        }
        return initialGallery;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as GalleryItem));
    } else {
      return getStorageItem<GalleryItem[]>('apex_gallery', initialGallery);
    }
  },

  async createGalleryItem(item: Omit<GalleryItem, 'id' | 'createdAt'>): Promise<GalleryItem> {
    const newId = 'gal-' + Math.floor(1000 + Math.random() * 9000);
    const newItem: GalleryItem = {
      id: newId,
      createdAt: new Date().toISOString(),
      ...item
    };
    if (isConfigValid && db) {
      await setDoc(doc(db, 'galleries', newId), newItem);
    } else {
      const gallery = getStorageItem<GalleryItem[]>('apex_gallery', initialGallery);
      gallery.push(newItem);
      setStorageItem('apex_gallery', gallery);
    }
    return newItem;
  },

  async deleteGalleryItem(id: string): Promise<void> {
    if (isConfigValid && db) {
      await deleteDoc(doc(db, 'galleries', id));
    } else {
      const gallery = getStorageItem<GalleryItem[]>('apex_gallery', initialGallery);
      const filtered = gallery.filter(item => item.id !== id);
      setStorageItem('apex_gallery', filtered);
    }
  },

  // --- BLOG ---
  async getBlogPosts(onlyPublished = true): Promise<BlogPost[]> {
    if (isConfigValid && db) {
      try {
        let snap;
        if (onlyPublished) {
          const q = query(collection(db, 'blog_posts'), where('isPublished', '==', true));
          snap = await getDocs(q);
        } else {
          snap = await getDocs(collection(db, 'blog_posts'));
        }
        if (snap.empty && !onlyPublished) {
          for (const b of initialBlogs) {
            await setDoc(doc(db, 'blog_posts', b.id), b);
          }
          return onlyPublished ? initialBlogs.filter(b => b.isPublished) : initialBlogs;
        }
        const posts = snap.docs.map(d => ({ id: d.id, ...d.data() } as BlogPost));
        return posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
      } catch (err) {
        console.warn("Firestore blog post fetch failed, falling back to local sort/mock:", err);
        const fallback = onlyPublished ? initialBlogs.filter(b => b.isPublished) : initialBlogs;
        return [...fallback].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
      }
    } else {
      const blogs = getStorageItem<BlogPost[]>('apex_blogs', initialBlogs);
      const filtered = onlyPublished ? blogs.filter(b => b.isPublished) : blogs;
      return [...filtered].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    }
  },

  async getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
    if (isConfigValid && db) {
      const q = query(collection(db, 'blog_posts'), where('slug', '==', slug));
      const snap = await getDocs(q);
      return snap.empty ? null : ({ id: snap.docs[0].id, ...snap.docs[0].data() } as BlogPost);
    } else {
      const blogs = getStorageItem<BlogPost[]>('apex_blogs', initialBlogs);
      return blogs.find(b => b.slug === slug) || null;
    }
  },

  async saveBlogPost(post: BlogPost): Promise<void> {
    if (isConfigValid && db) {
      await setDoc(doc(db, 'blog_posts', post.id), post);
    } else {
      const blogs = getStorageItem<BlogPost[]>('apex_blogs', initialBlogs);
      const idx = blogs.findIndex(b => b.id === post.id);
      if (idx !== -1) blogs[idx] = post;
      else blogs.push(post);
      setStorageItem('apex_blogs', blogs);
    }
  },

  // --- INVOICES ---
  async getInvoices(): Promise<Invoice[]> {
    if (isConfigValid && db) {
      const snap = await getDocs(query(collection(db, 'invoices'), orderBy('createdAt', 'desc')));
      if (snap.empty) {
        for (const i of initialInvoices) {
          await setDoc(doc(db, 'invoices', i.id), i);
        }
        return initialInvoices;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));
    } else {
      return getStorageItem<Invoice[]>('apex_invoices', initialInvoices);
    }
  },

  async payInvoice(id: string, amount: number): Promise<void> {
    if (isConfigValid && db) {
      const ref = doc(db, 'invoices', id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const inv = snap.data() as Invoice;
        const newPaid = inv.amountPaid + amount;
        const status = newPaid >= inv.amountDue ? 'paid' : 'partially-paid';
        await updateDoc(ref, { amountPaid: newPaid, status });
      }
    } else {
      const invoices = getStorageItem<Invoice[]>('apex_invoices', initialInvoices);
      const idx = invoices.findIndex(i => i.id === id);
      if (idx !== -1) {
        const inv = invoices[idx];
        const newPaid = inv.amountPaid + amount;
        inv.amountPaid = newPaid;
        inv.status = newPaid >= inv.amountDue ? 'paid' : 'partially-paid';
        setStorageItem('apex_invoices', invoices);
      }
    }
  },

  // --- AVAILABILITY ---
  async getAvailability(): Promise<Availability[]> {
    if (isConfigValid && db) {
      const snap = await getDocs(collection(db, 'availability'));
      if (snap.empty) {
        for (const a of initialAvailability) {
          await setDoc(doc(db, 'availability', a.id), { isBooked: a.isBooked, blockedReason: a.blockedReason });
        }
        return initialAvailability;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Availability));
    } else {
      return getStorageItem<Availability[]>('apex_avail', initialAvailability);
    }
  },

  async toggleAvailability(date: string, blockStatus: boolean, reason?: string): Promise<void> {
    if (isConfigValid && db) {
      if (blockStatus) {
        await setDoc(doc(db, 'availability', date), { isBooked: true, blockedReason: reason || 'Blocked by Admin' });
      } else {
        await deleteDoc(doc(db, 'availability', date));
      }
    } else {
      const avail = getStorageItem<Availability[]>('apex_avail', initialAvailability);
      const idx = avail.findIndex(a => a.id === date);
      if (blockStatus) {
        if (idx !== -1) {
          avail[idx].isBooked = true;
          avail[idx].blockedReason = reason || 'Blocked by Admin';
        } else {
          avail.push({ id: date, isBooked: true, blockedReason: reason || 'Blocked by Admin' });
        }
      } else {
        if (idx !== -1) avail.splice(idx, 1);
      }
      setStorageItem('apex_avail', avail);
    }
  },

  // --- SETTINGS ---
  async getSettings(): Promise<Settings> {
    const migrateSettings = (s: Settings): Settings => {
      let changed = false;
      if (s.companyName === 'Apex Snaps Premium Photo Experiences') {
        s.companyName = 'Apex Snaps Inc.';
        changed = true;
      }
      if (s.contactEmail === 'events@apexsnaps.com') {
        s.contactEmail = 'info@apexsnaps.com';
        changed = true;
      }
      if (s.contactPhone === '+1-800-555-APEX') {
        s.contactPhone = '571-430-5887';
        changed = true;
      }
      if (s.address === '100 Luxury Avenue, Los Angeles, CA 90028') {
        s.address = '2496 Sycamore Lakes CV, Herndon VA 20171';
        changed = true;
      }
      return s;
    };

    if (isConfigValid && db) {
      const ref = doc(db, 'settings', 'config');
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, defaultSettings);
        return defaultSettings;
      }
      const data = snap.data() as Settings;
      let settings = {
        ...defaultSettings,
        ...data
      };
      const originalString = JSON.stringify(settings);
      settings = migrateSettings(settings);
      if (JSON.stringify(settings) !== originalString) {
        await setDoc(ref, settings);
      }
      return settings;
    } else {
      let settings = getStorageItem<Settings>('apex_settings_v3', defaultSettings);
      if (settings.pricingAddons && settings.pricingAddons.length > 0 && settings.pricingAddons[0].id !== 'idle-time') {
        settings = defaultSettings;
        setStorageItem('apex_settings_v3', settings);
      }
      // Guarantee fields exist
      if (!settings.paymentStructure) {
        settings.paymentStructure = 'percentage';
        settings.paymentValue = 50;
        setStorageItem('apex_settings_v3', settings);
      }
      const originalString = JSON.stringify(settings);
      settings = migrateSettings(settings);
      if (JSON.stringify(settings) !== originalString) {
        setStorageItem('apex_settings_v3', settings);
      }
      return settings;
    }
  },

  async saveSettings(settings: Settings): Promise<void> {
    if (isConfigValid && db) {
      await setDoc(doc(db, 'settings', 'config'), settings);
    } else {
      setStorageItem('apex_settings_v3', settings);
    }
  },

  // --- PROMO CODES ---
  async getPromoCodes(): Promise<PromoCode[]> {
    if (isConfigValid && db) {
      const snap = await getDocs(collection(db, 'promocodes'));
      if (snap.empty) {
        for (const p of initialPromoCodes) {
          await setDoc(doc(db, 'promocodes', p.id), p);
        }
        return initialPromoCodes;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as PromoCode));
    } else {
      return getStorageItem<PromoCode[]>('apex_promocodes', initialPromoCodes);
    }
  },

  async savePromoCode(promo: PromoCode): Promise<void> {
    const uppercaseId = promo.id.toUpperCase();
    const normalizedPromo = {
      ...promo,
      id: uppercaseId,
      code: uppercaseId
    };
    if (isConfigValid && db) {
      await setDoc(doc(db, 'promocodes', uppercaseId), normalizedPromo);
    } else {
      const promos = getStorageItem<PromoCode[]>('apex_promocodes', initialPromoCodes);
      const idx = promos.findIndex(p => p.id.toUpperCase() === uppercaseId);
      if (idx !== -1) promos[idx] = normalizedPromo;
      else promos.push(normalizedPromo);
      setStorageItem('apex_promocodes', promos);
    }
  },

  async deletePromoCode(code: string): Promise<void> {
    const uppercaseCode = code.toUpperCase();
    if (isConfigValid && db) {
      await deleteDoc(doc(db, 'promocodes', uppercaseCode));
    } else {
      const promos = getStorageItem<PromoCode[]>('apex_promocodes', initialPromoCodes);
      const filtered = promos.filter(p => p.id.toUpperCase() !== uppercaseCode);
      setStorageItem('apex_promocodes', filtered);
    }
  },

  async validatePromoCode(code: string): Promise<{ valid: boolean; message: string; promo?: PromoCode }> {
    const uppercaseCode = code.trim().toUpperCase();
    let promo: PromoCode | undefined;
    if (isConfigValid && db) {
      const snap = await getDoc(doc(db, 'promocodes', uppercaseCode));
      if (snap.exists()) {
        promo = snap.data() as PromoCode;
      }
    } else {
      const promos = getStorageItem<PromoCode[]>('apex_promocodes', initialPromoCodes);
      promo = promos.find(p => p.id.toUpperCase() === uppercaseCode);
    }

    if (!promo) {
      return { valid: false, message: 'Invalid promo code.' };
    }
    if (!promo.isActive) {
      return { valid: false, message: 'This promo code is no longer active.' };
    }
    if (promo.expirationDate) {
      const today = new Date().toISOString().split('T')[0];
      if (today > promo.expirationDate) {
        return { valid: false, message: 'This promo code has expired.' };
      }
    }
    if (promo.usageLimit !== undefined && promo.usageCount >= promo.usageLimit) {
      return { valid: false, message: 'This promo code has reached its usage limit.' };
    }

    return { valid: true, message: 'Promo code applied successfully!', promo };
  },

  async incrementPromoCodeUsage(code: string): Promise<void> {
    const uppercaseCode = code.trim().toUpperCase();
    if (isConfigValid && db) {
      const ref = doc(db, 'promocodes', uppercaseCode);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const promo = snap.data() as PromoCode;
        await updateDoc(ref, { usageCount: (promo.usageCount || 0) + 1 });
      }
    } else {
      const promos = getStorageItem<PromoCode[]>('apex_promocodes', initialPromoCodes);
      const idx = promos.findIndex(p => p.id.toUpperCase() === uppercaseCode);
      if (idx !== -1) {
        promos[idx].usageCount = (promos[idx].usageCount || 0) + 1;
        setStorageItem('apex_promocodes', promos);
      }
    }
  },

  // --- NOTIFICATIONS ---
  async createNotification(text: string): Promise<AppNotification> {
    const newId = 'notif-' + Math.floor(1000 + Math.random() * 9000);
    const notification: AppNotification = {
      id: newId,
      text,
      createdAt: new Date().toISOString(),
      read: false
    };

    if (isConfigValid && db) {
      await setDoc(doc(db, 'notifications', newId), notification);
    } else {
      const notifications = getStorageItem<AppNotification[]>('apex_notifications', initialNotifications);
      notifications.unshift(notification);
      setStorageItem('apex_notifications', notifications);
    }
    return notification;
  },

  async getNotifications(): Promise<AppNotification[]> {
    if (isConfigValid && db) {
      const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      if (snap.empty) {
        for (const n of initialNotifications) {
          await setDoc(doc(db, 'notifications', n.id), n);
        }
        return initialNotifications;
      }
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification));
    } else {
      return getStorageItem<AppNotification[]>('apex_notifications', initialNotifications);
    }
  },

  async markAllNotificationsAsRead(): Promise<void> {
    if (isConfigValid && db) {
      const q = query(collection(db, 'notifications'), where('read', '==', false));
      const snap = await getDocs(q);
      const batchPromises = snap.docs.map(d => updateDoc(d.ref, { read: true }));
      await Promise.all(batchPromises);
    } else {
      const notifications = getStorageItem<AppNotification[]>('apex_notifications', initialNotifications);
      const updated = notifications.map(n => ({ ...n, read: true }));
      setStorageItem('apex_notifications', updated);
    }
  },

  subscribeToNotifications(callback: (notifications: AppNotification[]) => void): () => void {
    if (isConfigValid && db) {
      const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
      return onSnapshot(q, (snapshot) => {
        if (snapshot.empty) {
          callback(initialNotifications);
        } else {
          const notifs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification));
          callback(notifs);
        }
      }, (error) => {
        console.error("Firestore onSnapshot notification subscription failed:", error);
      });
    } else {
      const load = () => {
        const notifs = getStorageItem<AppNotification[]>('apex_notifications', initialNotifications);
        callback(notifs);
      };
      load();
      const interval = setInterval(load, 3000);
      return () => clearInterval(interval);
    }
  }
};
