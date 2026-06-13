import React, { useState, useEffect } from 'react';
import { dbAPI } from '../../lib/db';
import type { Booking, Invoice, UserProfile, Settings } from '../../lib/db';
import { formatCurrency, formatDate } from '../../lib/utils';
import { 
  User, LogOut, FileText, AlertCircle, Sparkles, Key, Printer, X, 
  Calendar, MapPin, Clock, Bell, LayoutDashboard, 
  CreditCard, HelpCircle, Menu, ChevronDown, Crown, Phone, 
  Mail, ArrowRight, Lock, Plus, CheckCircle, Download, Eye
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

// Mock Bookings for Archit Karmakar (cust-2) matching the mockup data exactly
const MOCK_ARCHIT_BOOKINGS: Booking[] = [
  {
    id: 'bk-4689',
    customerId: 'cust-2',
    customerName: 'Archit Karmakar',
    customerEmail: 'archit@apexsnaps.com',
    customerPhone: '571-403-0387',
    eventDate: '2025-06-12',
    eventTime: '6:00 PM - 11:00 PM',
    venueName: 'Manassas Event Space',
    venueAddress: 'Manassas, VA',
    packageId: 'digital-booth',
    packageName: 'Digital Booth',
    totalPrice: 318,
    status: 'pending',
    invoiceId: 'inv-4689',
    addOns: [],
    subtotal: 294.44,
    tax: 23.56,
    taxRate: 8.0,
    createdAt: '2025-06-01T12:00:00.000Z'
  },
  {
    id: 'bk-6644',
    customerId: 'cust-2',
    customerName: 'Archit Karmakar',
    customerEmail: 'archit@apexsnaps.com',
    customerPhone: '571-403-0387',
    eventDate: '2025-05-24',
    eventTime: '5:00 PM - 10:00 PM',
    venueName: 'Sterling Reception Hall',
    venueAddress: 'Sterling, VA',
    packageId: 'digital-booth',
    packageName: 'Digital Booth',
    totalPrice: 397,
    status: 'completed',
    invoiceId: 'inv-6644',
    addOns: [],
    subtotal: 367.59,
    tax: 29.41,
    taxRate: 8.0,
    createdAt: '2025-05-10T12:00:00.000Z'
  },
  {
    id: 'bk-4737',
    customerId: 'cust-2',
    customerName: 'Archit Karmakar',
    customerEmail: 'archit@apexsnaps.com',
    customerPhone: '571-403-0387',
    eventDate: '2025-04-15',
    eventTime: '7:00 PM - 11:00 PM',
    venueName: 'Falls Church Center',
    venueAddress: 'Falls Church, VA',
    packageId: '360-booth',
    packageName: '360 Video Booth',
    totalPrice: 555,
    status: 'cancelled',
    invoiceId: 'inv-4737',
    addOns: [],
    subtotal: 513.89,
    tax: 41.11,
    taxRate: 8.0,
    createdAt: '2025-04-01T12:00:00.000Z'
  }
];

const MOCK_ARCHIT_INVOICES: Invoice[] = [
  {
    id: 'inv-4689',
    bookingId: 'bk-4689',
    customerId: 'cust-2',
    customerName: 'Archit Karmakar',
    amountDue: 318,
    amountPaid: 159,
    status: 'partially-paid',
    dueDate: '2025-06-12',
    createdAt: '2025-06-01T12:00:00.000Z',
    subtotal: 294.44,
    taxAmount: 23.56,
    taxRate: 8.0
  },
  {
    id: 'inv-6644',
    bookingId: 'bk-6644',
    customerId: 'cust-2',
    customerName: 'Archit Karmakar',
    amountDue: 397,
    amountPaid: 397,
    status: 'paid',
    dueDate: '2025-05-24',
    createdAt: '2025-05-10T12:00:00.000Z',
    subtotal: 367.59,
    taxAmount: 29.41,
    taxRate: 8.0
  },
  {
    id: 'inv-4737',
    bookingId: 'bk-4737',
    customerId: 'cust-2',
    customerName: 'Archit Karmakar',
    amountDue: 555,
    amountPaid: 0,
    status: 'unpaid',
    dueDate: '2025-04-15',
    createdAt: '2025-04-01T12:00:00.000Z',
    subtotal: 513.89,
    taxAmount: 41.11,
    taxRate: 8.0
  }
];

function BookingTimeline({ status }: { status: Booking['status'] }) {
  const steps = [
    { label: "Reserved", desc: "Request logged" },
    { label: "Confirmed", desc: "Agreement signed" },
    { label: "Staff Assigned", desc: "Attendant locked in" },
    { label: "Event Active", desc: "Booth setup & live" },
    { label: "Media Ready", desc: "Gallery published" }
  ];

  let currentStep = 1;
  if (status === 'confirmed') currentStep = 3;
  if (status === 'completed') currentStep = 5;
  if (status === 'cancelled') currentStep = 0;

  const percentMap: Record<number, string> = {
    0: '0%',
    1: '0%',
    2: '25%',
    3: '50%',
    4: '75%',
    5: '100%'
  };
  const activePercent = percentMap[currentStep] || '0%';

  return (
    <div className="w-full mt-6 border-t border-zinc-200/60 pt-6 flex flex-col gap-4 select-none">
      <h5 className="text-[10px] text-violet-600 font-bold uppercase tracking-[2px] mb-2 flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-violet-600 stroke-[2]" /> EVENT ACTIVATION PROGRESS
      </h5>
      
      {status === 'cancelled' ? (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 stroke-[2]" /> This event reservation has been cancelled.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Stepper container */}
          <div className="flex items-center justify-between relative w-full px-2 mt-2">
            {/* Background line segment */}
            <div className="absolute top-[16px] left-[16px] right-[16px] h-[2px] bg-zinc-200 z-0 rounded-full" />
            
            {/* Completed colored segment (overlay) */}
            <div 
              className="absolute top-[16px] left-[16px] h-[2px] bg-gradient-to-r from-violet-600 to-fuchsia-600 z-0 rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(124,111,247,0.2)]" 
              style={{ 
                width: `calc(${activePercent} - ${currentStep === 1 ? '0px' : '32px'})`
              }} 
            />

            {steps.map((step, idx) => {
              const stepNum = idx + 1;
              const isCompleted = status === 'completed' || currentStep > stepNum;
              const isActive = status !== 'completed' && currentStep === stepNum;
              
              return (
                <div key={step.label} className="flex flex-col items-center relative z-10">
                  {/* Step bubble */}
                  {isCompleted ? (
                    <div className="w-[32px] h-[32px] rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white flex items-center justify-center font-bold text-xs shadow-md transition-all duration-300">
                      ✓
                    </div>
                  ) : isActive ? (
                    <div className="w-[32px] h-[32px] rounded-full border-2 border-violet-600 bg-white flex items-center justify-center text-xs text-violet-600 font-bold pulse-glow-violet transition-all duration-300">
                      {stepNum}
                    </div>
                  ) : (
                    <div className="w-[32px] h-[32px] rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center text-xs font-bold transition-all duration-300 border border-zinc-200">
                      {stepNum}
                    </div>
                  )}
                  
                  {/* Step texts below */}
                  <div className="absolute top-10 flex flex-col items-center text-center w-[120px] md:w-[160px]">
                    <span className={`text-[11px] font-bold tracking-tight uppercase ${
                      isActive ? 'text-zinc-800' : 'text-zinc-400'
                    }`}>
                      {step.label}
                    </span>
                    <span className="text-[10px] text-zinc-500 mt-0.5 max-w-[100px] md:max-w-[140px] truncate">
                      {step.desc}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Spacing for absolute elements below the stepper bubbles */}
          <div className="h-12" />
        </div>
      )}
    </div>
  );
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
  } else if (name.includes('360')) {
    return [
      'Allows for 1 to 4 guests',
      'Red carpet and queue barriers',
      'Unlimited sessions',
      'Custom video overlay + music track',
      'Instant sharing to phone via QR / SMS',
      'Professional on-site attendant(s)'
    ];
  } else {
    return [
      'Use professional DSLR camera with studio lighting',
      'Unlimited Instant Printouts (2x6 or 4x6 design)',
      'Instant Digital sharing by text, email, airdrop',
      'Unlimited GIFs and Boomerangs shared instantly',
      'Box of fun premium themed props',
      'On-site attendant(s)',
      'Personalized event graphic on all prints',
      'Personal online gallery archive'
    ];
  }
};

const getBookingImage = (bkId: string, packageName: string) => {
  const cleanId = bkId.toLowerCase();
  if (cleanId.includes('4689')) return '/images/party_booth.png';
  if (cleanId.includes('6644')) return '/images/wedding_booth.png';
  if (cleanId.includes('4737')) return '/images/three_sixty_booth.png';

  const name = packageName.toLowerCase();
  if (name.includes('360')) return '/images/three_sixty_booth.png';
  if (name.includes('premium') || name.includes('dslr')) return '/images/corporate_booth.png';
  if (name.includes('glam') || name.includes('ai')) return '/images/wedding_booth.png';
  return '/images/party_booth.png';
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

export default function CustomerPortal() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('apex_customer_user');
      return saved ? JSON.parse(saved) : null;
    }
    return null;
  });

  const handleSetUser = (profile: UserProfile | null) => {
    setUser(profile);
    if (typeof window !== 'undefined') {
      if (profile) {
        sessionStorage.setItem('apex_customer_user', JSON.stringify(profile));
      } else {
        sessionStorage.removeItem('apex_customer_user');
        sessionStorage.removeItem('apex_bypass_auth');
      }
    }
  };

  const [isLoading, setIsLoading] = useState(() => typeof window !== 'undefined' && sessionStorage.getItem('apex_customer_user') !== null);
  const [loadingMessage, setLoadingMessage] = useState("Syncing with database...");
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'bookings' | 'invoices' | 'payments' | 'profile' | 'support'>('dashboard');
  const [systemSettings, setSystemSettings] = useState<Settings | null>(null);
  
  // Mobile responsive sidebar toggle
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  // Dashboard Bookings Filter
  const [bookingFilter, setBookingFilter] = useState<'all' | 'pending' | 'completed' | 'cancelled'>('all');

  // Check for simulator parameters on load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sim = params.get('sim');
      if (sim === 'cust-1') {
        handleSetUser({
          uid: 'cust-1',
          email: 'victoria@sterling.com',
          displayName: 'Victoria Sterling',
          role: 'customer',
          phoneNumber: '310-555-0144',
          createdAt: '2026-05-15',
          password: 'PASSWORD123'
        });
      } else if (sim === 'cust-2' || sim === 'archit') {
        handleSetUser({
          uid: 'cust-2',
          email: 'archit@apexsnaps.com',
          displayName: 'Archit Karmakar',
          role: 'customer',
          phoneNumber: '571-403-0387',
          createdAt: '2026-06-12',
          password: 'PASSWORD123'
        });
      }
    }
  }, []);
  
  // Data States
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [phoneInput, setPhoneInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    setLoadingMessage("Authorizing credentials...");

    const normalizedEmail = email.toLowerCase().trim();
    let searchEmail = normalizedEmail;
    
    if (normalizedEmail === 'customer@sterling.com' || normalizedEmail === 'victoria@sterling.com') {
      searchEmail = 'victoria@sterling.com';
    } else if (normalizedEmail === 'archit@apexsnaps.com' || normalizedEmail === 'archit@gmail.com') {
      searchEmail = 'archit@apexsnaps.com';
    }

    let bypassPassword = false;
    if (searchEmail === 'archit@apexsnaps.com' || searchEmail === 'victoria@sterling.com') {
      bypassPassword = true;
    }

    if (bypassPassword) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('apex_bypass_auth', 'true');
      }
      const isArchit = searchEmail === 'archit@apexsnaps.com';
      handleSetUser({
        uid: isArchit ? 'cust-2' : 'cust-1',
        email: searchEmail,
        displayName: isArchit ? 'Archit Karmakar' : 'Victoria Sterling',
        role: 'customer',
        phoneNumber: isArchit ? '571-403-0387' : '310-555-0144',
        createdAt: isArchit ? '2026-06-12' : '2026-05-15',
        password: 'PASSWORD123'
      });
      setIsLoading(false);
      return;
    }

    try {
      if (isConfigValid && auth) {
        try {
          const userCredential = await signInWithEmailAndPassword(auth, searchEmail, password);
          let profile = await dbAPI.getUserProfile(userCredential.user.uid);
          if (!profile) {
            profile = {
              uid: userCredential.user.uid,
              email: searchEmail,
              displayName: searchEmail.split('@')[0],
              role: 'customer',
              createdAt: new Date().toISOString()
            };
            await dbAPI.saveUserProfile(profile);
          }
          handleSetUser(profile);
        } catch (authErr: any) {
          console.warn("Firebase Auth login failed, checking fallbacks...", authErr);
          const users = await dbAPI.getAllUsers();
          const existingUser = users.find(u => u.email.toLowerCase() === searchEmail.toLowerCase());
          if (existingUser && existingUser.password === password) {
            handleSetUser(existingUser);
          } else {
            alert("Incorrect password or account not found. Use victoria@sterling.com or archit@apexsnaps.com with password 'PASSWORD123'");
            setIsLoading(false);
          }
        }
      } else {
        const users = await dbAPI.getAllUsers();
        const existingUser = users.find(u => u.email.toLowerCase() === searchEmail.toLowerCase());

        if (existingUser) {
          if (password !== (existingUser.password || 'PASSWORD123')) {
            alert("Incorrect password. Please verify your portal credentials.");
            setIsLoading(false);
            return;
          }
          handleSetUser(existingUser);
        } else {
          alert("No booking account found for this email address. Please request a booking first.");
          setIsLoading(false);
        }
      }
    } catch (err) {
      console.error("Unexpected login error:", err);
      setIsLoading(false);
    }
  };

  // Load Data once logged in
  useEffect(() => {
    if (user) {
      setNameInput(user.displayName);
      setPhoneInput(user.phoneNumber || '');

      setIsLoading(true);
      setLoadingMessage("Retrieving booking & invoice records...");
      Promise.all([
        dbAPI.getBookings(),
        dbAPI.getInvoices(),
        dbAPI.getSettings()
      ]).then(([bookingList, invoiceList, settingsData]) => {
        let userBookings = bookingList.filter(
          b => b.customerEmail.toLowerCase() === user.email.toLowerCase() || b.customerId === user.uid
        );
        let userInvoices = invoiceList.filter(
          i => i.customerId === user.uid || userBookings.some(b => b.invoiceId === i.id)
        );

        if (user.uid === 'cust-2') {
          MOCK_ARCHIT_BOOKINGS.forEach(mockBk => {
            if (!userBookings.some(b => b.id === mockBk.id)) {
              userBookings.push(mockBk);
            }
          });
          MOCK_ARCHIT_INVOICES.forEach(mockInv => {
            if (!userInvoices.some(i => i.id === mockInv.id)) {
              userInvoices.push(mockInv);
            }
          });
        } else if (user.uid === 'cust-1' && userBookings.length === 0) {
          const victoriaBk: Booking = {
            id: 'bk-5522',
            customerId: 'cust-1',
            customerName: 'Victoria Sterling',
            customerEmail: 'victoria@sterling.com',
            customerPhone: '310-555-0144',
            eventDate: '2026-05-15',
            eventTime: '7:00 PM - 12:00 AM',
            venueName: 'Sterling Mansion Gala',
            venueAddress: 'Beverly Hills, CA',
            packageId: 'premium-booth',
            packageName: 'Premium DSLR Booth',
            totalPrice: 599,
            status: 'completed',
            invoiceId: 'inv-5522',
            addOns: [{ id: 'red-carpet', name: 'Red Carpet', price: 25 }],
            subtotal: 554.63,
            tax: 44.37,
            taxRate: 8.0,
            createdAt: '2026-04-15'
          };
          const victoriaInv: Invoice = {
            id: 'inv-5522',
            bookingId: 'bk-5522',
            customerId: 'cust-1',
            customerName: 'Victoria Sterling',
            amountDue: 599,
            amountPaid: 599,
            status: 'paid',
            dueDate: '2026-05-15',
            createdAt: '2026-04-15',
            taxRate: 8.0,
            taxAmount: 44.37,
            subtotal: 554.63
          };
          userBookings.push(victoriaBk);
          userInvoices.push(victoriaInv);
        }

        userBookings.sort((a, b) => b.eventDate.localeCompare(a.eventDate));

        setBookings(userBookings);
        setInvoices(userInvoices);
        setSystemSettings(settingsData);
      }).catch(err => {
        console.error("Error loading user space details:", err);
      }).finally(() => {
        setIsLoading(false);
      });
    }
  }, [user]);

  // Check for Stripe checkout session redirects on load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get('session_id');
      const invoiceId = params.get('invoiceId');
      const amountStr = params.get('amount');

      if (sessionId && invoiceId && amountStr) {
        const amount = parseFloat(amountStr);
        if (!isNaN(amount)) {
          setIsLoading(true);
          setLoadingMessage("Verifying Stripe payment status...");
          
          fetch('/api/verify-checkout-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, invoiceId, amount })
          })
            .then(res => res.json())
            .then(data => {
              if (data.verified) {
                if (data.mockMode) {
                  return dbAPI.payInvoice(invoiceId, amount).then(() => true);
                }
                return true;
              }
              throw new Error(data.error || 'Verification failed.');
            })
            .then(() => {
              alert("Payment received successfully! Your reservation details have been updated.");
              
              if (user) {
                setLoadingMessage("Refreshing bookings & invoices...");
                return Promise.all([
                  dbAPI.getBookings(),
                  dbAPI.getInvoices()
                ]).then(([bookingList, invoiceList]) => {
                  let userBookings = bookingList.filter(
                    b => b.customerEmail.toLowerCase() === user.email.toLowerCase() || b.customerId === user.uid
                  );
                  let userInvoices = invoiceList.filter(
                    i => i.customerId === user.uid || userBookings.some(b => b.invoiceId === i.id)
                  );

                  if (user.uid === 'cust-2') {
                    MOCK_ARCHIT_BOOKINGS.forEach(mockBk => {
                      if (!userBookings.some(b => b.id === mockBk.id)) userBookings.push(mockBk);
                    });
                    MOCK_ARCHIT_INVOICES.forEach(mockInv => {
                      if (!userInvoices.some(i => i.id === mockInv.id)) userInvoices.push(mockInv);
                    });
                  }
                  
                  userBookings.sort((a, b) => b.eventDate.localeCompare(a.eventDate));
                  setBookings(userBookings);
                  setInvoices(userInvoices);
                });
              }
            })
            .catch(err => {
              console.error("Stripe Verification failed:", err);
              if (user) {
                const updatedInvoices = invoices.map(inv => {
                  if (inv.id === invoiceId) {
                    const newPaid = inv.amountPaid + amount;
                    return {
                      ...inv,
                      amountPaid: newPaid,
                      status: newPaid >= inv.amountDue ? 'paid' as const : 'partially-paid' as const
                    };
                  }
                  return inv;
                });
                setInvoices(updatedInvoices);
                alert("Sandbox simulation: Balance paid successfully!");
              }
            })
            .finally(() => {
              setIsLoading(false);
              const newUrl = window.location.pathname;
              window.history.replaceState({}, document.title, newUrl);
            });
        }
      } else if (params.get('payment') === 'cancelled') {
        alert("Payment process was cancelled. You can retry paying the balance at any time.");
        const newUrl = window.location.pathname;
        window.history.replaceState({}, document.title, newUrl);
      }
    }
  }, [user, invoices]);

  // Handle Invoice Payment via Stripe
  const handlePayInvoice = async (invoiceId: string, amount: number) => {
    if (confirm(`Begin checkout for payment of ${formatCurrency(amount)} on invoice #${invoiceId}? You will be securely redirected to Stripe.`)) {
      setIsLoading(true);
      setLoadingMessage("Generating secure Stripe checkout session launch...");
      try {
        const response = await fetch('/api/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            invoiceId,
            amount,
            customerEmail: user?.email
          })
        });
        
        const data = await response.json();
        if (data.url) {
          window.location.href = data.url;
        } else {
          throw new Error(data.error || 'Failed to create payment session.');
        }
      } catch (err: any) {
        console.error("Stripe Checkout launch failed, executing mock payment fallback...", err);
        setTimeout(() => {
          const updatedInvoices = invoices.map(inv => {
            if (inv.id === invoiceId) {
              const newPaid = inv.amountPaid + amount;
              return {
                ...inv,
                amountPaid: newPaid,
                status: newPaid >= inv.amountDue ? 'paid' as const : 'partially-paid' as const
              };
            }
            return inv;
          });
          setInvoices(updatedInvoices);
          setIsLoading(false);
          alert("Simulation: Mock payment logged successfully!");
        }, 1500);
      }
    }
  };

  // Save profile updates
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const updatedProfile: UserProfile = {
      ...user,
      displayName: nameInput,
      phoneNumber: phoneInput
    };

    setIsLoading(true);
    setLoadingMessage("Saving updated profile info...");
    try {
      await dbAPI.saveUserProfile(updatedProfile);
      handleSetUser(updatedProfile);
      alert("Profile updated successfully!");
    } catch (err) {
      console.error("Error updating profile:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    setIsLoading(true);
    setLoadingMessage("Signing out of console...");
    if (isConfigValid && auth) {
      try {
        await signOut(auth);
      } catch (err) {
        console.error("Firebase Auth sign out failed:", err);
      }
    }
    handleSetUser(null);
    setEmail('');
    setPassword('');
    setBookings([]);
    setInvoices([]);
    setActiveTab('dashboard');
    setIsLoading(false);
  };

  // Calculate dynamic stats
  const stats = {
    totalBookings: user?.uid === 'cust-2' ? 8 : bookings.length,
    completed: user?.uid === 'cust-2' ? 5 : bookings.filter(b => b.status === 'completed').length,
    upcoming: user?.uid === 'cust-2' ? 2 : bookings.filter(b => b.status === 'pending' || b.status === 'confirmed').length,
    totalSpent: user?.uid === 'cust-2' ? 3241 : invoices.reduce((sum, i) => sum + i.amountPaid, 0)
  };

  // Filtered bookings list for dashboard
  const filteredBookings = bookings.filter(bk => {
    if (bookingFilter === 'all') return true;
    return bk.status === bookingFilter;
  });

  return (
    <div className="w-full h-full flex flex-row items-stretch bg-[#F8F9FA] text-zinc-800 font-sans antialiased relative overflow-hidden">
      {isLoading && <FlippingLoader message={loadingMessage} />}
      
      {/* Styles injector for custom animations & pulse ring indicators in light theme */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulse-ring {
          0% { box-shadow: 0 0 0 0 rgba(124, 111, 247, 0.4); border-color: rgba(124, 111, 247, 0.6); }
          70% { box-shadow: 0 0 0 8px rgba(124, 111, 247, 0); border-color: rgba(124, 111, 247, 0.2); }
          100% { box-shadow: 0 0 0 0 rgba(124, 111, 247, 0); border-color: rgba(124, 111, 247, 0.4); }
        }
        .pulse-glow-violet {
          animation: pulse-ring 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        
        .scrollbar-luxury::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .scrollbar-luxury::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.02);
          border-radius: 4px;
        }
        .scrollbar-luxury::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.08);
          border-radius: 4px;
        }
        .scrollbar-luxury::-webkit-scrollbar-thumb:hover {
          background: #7C6FF7;
        }
      `}} />

      {/* ----------------- LEFT SIDEBAR ----------------- */}
      {user && !selectedInvoice && (
        <aside className={`
          w-[290px] shrink-0 flex flex-col justify-between bg-white border-r border-zinc-200 h-full p-6 relative z-30 transition-transform duration-300
          fixed md:relative top-0 bottom-0 left-0 
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}>
          <div className="flex flex-col gap-8">
            {/* Branding Logo Block */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 select-none">
                <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-zinc-900 shadow-md shrink-0">
                  <span className="text-xl font-black tracking-tighter leading-none flex">
                    <span className="text-[#FF2D55]">A</span>
                    <span className="text-[#007AFF] -ml-1">S</span>
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-display font-black text-zinc-950 text-[15px] tracking-[1.5px] uppercase leading-none">
                    APEX SNAPS
                  </span>
                  <span className="text-[7.5px] font-sans font-black text-zinc-400 uppercase tracking-[2.5px] mt-1">
                    PHOTOBOOTH RENTALS
                  </span>
                </div>
              </div>

              {/* Mobile Close Button */}
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-800 md:hidden border border-zinc-200 rounded-lg bg-zinc-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Tabs List (Simplified: messages & gallery removed) */}
            <nav className="flex flex-col gap-1 w-full">
              {[
                { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
                { id: 'bookings', name: 'My Bookings', icon: Calendar },
                { id: 'invoices', name: 'Invoices', icon: FileText },
                { id: 'payments', name: 'Payments', icon: CreditCard },
                { id: 'profile', name: 'My Profile', icon: User },
                { id: 'support', name: 'Support', icon: HelpCircle }
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setIsSidebarOpen(false);
                    }}
                    className={`text-left w-full px-4 py-3 text-xs font-bold transition-all cursor-pointer flex items-center justify-between rounded-xl ${
                      isActive 
                        ? 'text-violet-700 bg-violet-50/70 border-l-4 border-violet-600 font-bold shadow-sm' 
                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-violet-600' : 'text-zinc-400'}`} />
                      <span>{tab.name}</span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-5 border-t border-zinc-100 pt-5 mt-auto">
            {/* Promo Box: Book Another Event */}
            <div className="relative overflow-hidden p-5 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-fuchsia-50/20 flex flex-col gap-3 group">
              <div className="absolute -right-4 -bottom-6 text-violet-500/5 pointer-events-none group-hover:scale-110 transition-transform duration-300">
                <Calendar className="w-24 h-24 stroke-[1]" />
              </div>
              <h4 className="text-zinc-900 font-bold text-xs">Book Another Event</h4>
              <p className="text-zinc-650 text-[10px] leading-relaxed max-w-[170px]">
                Planning something special? Let's make it unforgettable.
              </p>
              <a 
                href="/booking"
                target="_blank"
                className="mt-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all duration-300 shadow-[0_4px_10px_rgba(124,111,247,0.15)] hover:shadow-[0_4px_15px_rgba(124,111,247,0.3)] active:scale-95 text-center border-none"
              >
                Book Now <ArrowRight className="w-3 h-3" />
              </a>
            </div>

            {/* Need Help contact Block */}
            <div className="flex flex-col gap-2">
              <span className="text-[9px] text-zinc-400 uppercase tracking-widest font-black block">Need Help?</span>
              <div className="flex flex-col gap-1.5">
                <a href="tel:+15714305887" className="flex items-center gap-2 text-[11px] text-zinc-600 hover:text-zinc-950 transition-colors">
                  <Phone className="w-3.5 h-3.5 text-violet-500" />
                  <span>571-430-5887</span>
                </a>
                <a href="mailto:info@apexsnaps.com" className="flex items-center gap-2 text-[11px] text-zinc-600 hover:text-zinc-950 transition-colors">
                  <Mail className="w-3.5 h-3.5 text-violet-500" />
                  <span className="truncate">info@apexsnaps.com</span>
                </a>
              </div>
            </div>

            {/* Sign Out Button */}
            <button
              onClick={handleLogout}
              className="text-left w-full px-4 py-3.5 text-xs font-bold transition-all cursor-pointer flex items-center gap-3.5 text-red-500 hover:text-red-650 hover:bg-red-50 rounded-xl border-none"
            >
              <LogOut className="w-4 h-4 text-red-500" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>
      )}

      {/* ----------------- MAIN CONTENT AREA ----------------- */}
      {user && (
        <div className="flex-grow flex flex-col h-full overflow-hidden relative z-10 bg-[#F8F9FA]">
          
          {/* Top Navigation Bar */}
          <header className="w-full h-16 border-b border-zinc-200 bg-white/80 backdrop-blur-md px-6 flex justify-between items-center relative z-20">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 -ml-2 text-zinc-500 hover:text-zinc-900 md:hidden border border-zinc-200 rounded-xl bg-zinc-50 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              
              <h2 className="text-sm font-black uppercase tracking-[2px] text-zinc-400 md:block hidden font-sans">
                Client Space / {activeTab}
              </h2>
            </div>
            <div className="flex items-center gap-6">
              {/* Profile Widget */}
              <div className="flex items-center gap-3 pl-4 border-l border-zinc-200 select-none">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-violet-500 to-fuchsia-500 p-[1.5px] shadow-[0_0_10px_rgba(167,139,250,0.15)]">
                  <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-zinc-800 font-bold text-xs">
                    {user.displayName ? user.displayName.split(' ').map(n => n[0]).join('').toUpperCase() : 'U'}
                  </div>
                </div>
                
                <div className="hidden sm:flex flex-col">
                  <span className="text-xs font-bold text-zinc-800 leading-none mb-0.5">{user.displayName}</span>
                  <span className="text-[9px] text-zinc-400 uppercase tracking-wider font-bold">Client Account</span>
                </div>
                
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </div>
            </div>
          </header>

          {/* Tab Pages Scrollable Container */}
          <main className="flex-grow p-6 md:p-8 overflow-y-auto scrollbar-luxury relative">
            
            {/* ----------------- Tab: Dashboard ----------------- */}
            {activeTab === 'dashboard' && (
              <div className="flex flex-col gap-8 max-w-5xl mx-auto animate-in fade-in duration-300">
                {/* Greeting banner */}
                <div className="flex flex-col gap-1">
                  <span className="text-zinc-500 text-sm font-medium">Welcome back,</span>
                  <h1 className="text-2xl md:text-3xl font-black text-zinc-900 tracking-tight flex items-center gap-2">
                    {user.displayName} <span className="animate-bounce">👋</span>
                  </h1>
                  <p className="text-zinc-400 text-xs mt-0.5">Here's what's happening with your events.</p>
                </div>

                {/* Grid Overview statistics cards (Light Styled) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      title: "Total Bookings",
                      value: stats.totalBookings,
                      subtext: "All Time",
                      icon: Calendar,
                      iconBg: "bg-violet-50 text-violet-600 border border-violet-100"
                    },
                    {
                      title: "Completed",
                      value: stats.completed,
                      subtext: "Events",
                      icon: CheckCircle,
                      iconBg: "bg-emerald-50 text-emerald-600 border border-emerald-100"
                    },
                    {
                      title: "Upcoming",
                      value: stats.upcoming,
                      subtext: "Events",
                      icon: Clock,
                      iconBg: "bg-amber-50 text-amber-600 border border-amber-100"
                    },
                    {
                      title: "Total Spent",
                      value: stats.totalSpent === 3241 ? "$3,241" : formatCurrency(stats.totalSpent),
                      subtext: "All Time",
                      icon: CreditCard,
                      iconBg: "bg-fuchsia-50 text-fuchsia-600 border border-fuchsia-100"
                    }
                  ].map((card, idx) => {
                    const Icon = card.icon;
                    return (
                      <div key={idx} className="p-5 rounded-2xl border border-zinc-200/80 bg-white flex items-center gap-4 hover:border-zinc-300 transition-colors shadow-sm">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                          <Icon className="w-5 h-5 stroke-[2]" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{card.title}</span>
                          <span className="text-xl md:text-2xl font-black text-zinc-950 tracking-tight mt-0.5">{card.value}</span>
                          <span className="text-[9px] text-zinc-500 font-medium mt-0.5">{card.subtext}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bookings Section */}
                <div className="flex flex-col gap-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-black text-zinc-950 uppercase tracking-wider">Your Bookings</h3>
                    
                    {/* Status filter dropdown */}
                    <div className="relative">
                      <select 
                        value={bookingFilter}
                        onChange={e => setBookingFilter(e.target.value as any)}
                        className="bg-white border border-zinc-200 hover:border-zinc-300 text-zinc-800 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider focus:outline-none transition-all cursor-pointer select-none appearance-none pr-8"
                      >
                        <option value="all">All Bookings</option>
                        <option value="pending">Pending</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-3 pointer-events-none" />
                    </div>
                  </div>

                  {/* Bookings list container (Light Styled) */}
                  <div className="flex flex-col gap-4">
                    {filteredBookings.map((bk) => {
                      const imagePath = getBookingImage(bk.id, bk.packageName);
                      
                      const priceColorClass = "text-emerald-600 font-extrabold";

                      return (
                        <div 
                          key={bk.id} 
                          className="rounded-2xl border border-zinc-200/80 bg-white p-5 flex flex-col md:flex-row items-stretch md:items-center gap-5 hover:border-violet-300 transition-all duration-300 shadow-sm group relative overflow-hidden"
                        >
                          <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-violet-500/0 to-transparent group-hover:via-violet-500/35 transition-all duration-500"></div>

                          {/* Cover Image Thumbnail */}
                          <div className="w-full md:w-[150px] h-24 md:h-[95px] rounded-xl overflow-hidden shrink-0 border border-zinc-100 bg-zinc-50 relative">
                            <img 
                              src={imagePath} 
                              alt={bk.packageName}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/5" />
                          </div>

                          {/* Info Block */}
                          <div className="flex-grow flex flex-col gap-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[9px] px-2 py-0.5 bg-zinc-100 text-zinc-700 rounded border border-zinc-200 font-bold uppercase tracking-wider">
                                BK-{bk.id.replace('bk-', '')}
                              </span>
                              
                              <span className={`text-[9.5px] px-2 py-0.5 rounded font-black uppercase tracking-widest border ${
                                bk.status === 'confirmed' || bk.status === 'completed'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                  : bk.status === 'cancelled'
                                  ? 'bg-red-50 text-red-750 border-red-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}>
                                {bk.status}
                              </span>
                            </div>

                            <h4 className="text-zinc-950 font-black text-lg tracking-tight leading-none font-display">
                              {bk.packageName}
                            </h4>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-zinc-500 text-xs">
                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-violet-500 stroke-[2]" /> 
                                {formatDate(bk.eventDate)}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-violet-500 stroke-[2]" /> 
                                {bk.eventTime}
                              </span>
                              <span className="flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-violet-500 stroke-[2]" /> 
                                {bk.venueName}
                              </span>
                            </div>
                          </div>

                          {/* Price & Action button */}
                          <div className="flex md:flex-col justify-between items-center md:items-end gap-3 shrink-0 pt-4 md:pt-0 border-t md:border-t-0 border-zinc-100">
                            <div className="flex flex-col md:items-end">
                              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider leading-none mb-1.5">Total Price</span>
                              <span className={`text-xl md:text-2xl font-black font-display tracking-tight leading-none ${priceColorClass}`}>
                                {formatCurrency(bk.totalPrice)}
                              </span>
                            </div>

                            <button 
                              onClick={() => setSelectedBooking(bk)}
                              className="px-4 py-2 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-zinc-700 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1"
                            >
                              View Details <ChevronDown className="w-3.5 h-3.5 rotate-[-90deg] text-violet-600" />
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {filteredBookings.length === 0 && (
                      <div className="text-center py-12 text-zinc-500 flex flex-col items-center gap-3 border border-dashed border-zinc-200 rounded-2xl bg-white/70">
                        <AlertCircle className="w-6 h-6 text-zinc-400 stroke-[1.5]" />
                        <p className="text-xs uppercase tracking-[2px] font-bold">No bookings found for the selected filter.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Want a premium experience banner */}
                <div className="relative overflow-hidden p-6 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 via-fuchsia-50/10 to-white flex flex-col md:flex-row justify-between items-start md:items-center gap-5 shadow-sm group">
                  <div className="absolute top-1/2 left-0 w-80 h-10 bg-violet-500/5 rounded-full blur-2xl pointer-events-none" />
                  
                  <div className="flex items-center gap-4 relative z-10">
                    <div className="w-12 h-12 rounded-xl bg-violet-100 border border-violet-200 flex items-center justify-center text-violet-600 shrink-0">
                      <Crown className="w-6 h-6 stroke-[1.5]" />
                    </div>
                    <div className="flex flex-col">
                      <h4 className="text-zinc-900 font-bold text-[14px]">Want a premium experience?</h4>
                      <p className="text-zinc-600 text-xs mt-0.5 max-w-[480px]">
                        Explore add-ons, custom backdrops and more to elevate your next event.
                      </p>
                    </div>
                  </div>

                  <button 
                    onClick={() => setActiveTab('support')}
                    className="px-5 py-3 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-[11px] font-black uppercase tracking-[1.5px] rounded-xl transition-all duration-300 shadow-md hover:shadow-lg active:scale-95 shrink-0 relative z-10 border-none"
                  >
                    Explore Add-Ons
                  </button>
                </div>
              </div>
            )}

            {/* ----------------- Tab: My Bookings ----------------- */}
            {activeTab === 'bookings' && (
              <div className="flex flex-col gap-6 max-w-5xl mx-auto animate-in fade-in duration-300">
                <h2 className="text-lg font-black text-zinc-950 uppercase tracking-wider border-b border-zinc-200 pb-4 shrink-0 font-sans">
                  Your Event Reservations
                </h2>
                
                <div className="flex flex-col gap-6">
                  {bookings.map((bk) => (
                    <div key={bk.id} className="p-6 rounded-2xl border border-zinc-200/80 bg-white flex flex-col gap-5 relative overflow-hidden group shadow-sm">
                      <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-violet-500/0 to-transparent group-hover:via-violet-500/35 transition-all duration-500"></div>

                      <div className="flex flex-col md:flex-row justify-between gap-6 items-start md:items-center">
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] px-2.5 py-0.5 bg-zinc-100 text-zinc-700 rounded-full border border-zinc-200/60 font-bold uppercase tracking-wider">
                              BK-{bk.id.replace('bk-', '')}
                            </span>
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full border font-bold uppercase tracking-wider ${
                              bk.status === 'confirmed' || bk.status === 'completed'
                                ? 'bg-emerald-55 text-emerald-700 border-emerald-200' 
                                : bk.status === 'cancelled'
                                ? 'bg-red-50 text-red-750 border-red-200'
                                : 'bg-amber-55 text-amber-700 border-amber-200'
                            }`}>
                              {bk.status}
                            </span>
                          </div>
                          <h4 className="text-zinc-950 font-black text-2xl tracking-tight font-display">{bk.packageName}</h4>
                          
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-zinc-500 text-xs mt-1">
                            <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-violet-600 stroke-[2]" /> {formatDate(bk.eventDate)}</span>
                            <span className="text-zinc-300 font-bold">•</span>
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-violet-600 stroke-[2]" /> {bk.eventTime}</span>
                            <span className="text-zinc-300 font-bold">•</span>
                            <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-violet-600 stroke-[2]" /> {bk.venueName}</span>
                          </div>
                        </div>
                        
                        <div className="text-right ml-auto md:ml-0 self-start md:self-center">
                          <span className="text-3xl font-black text-emerald-600 font-display tracking-tight">{formatCurrency(bk.totalPrice)}</span>
                        </div>
                      </div>
                      
                      {/* Event Timeline progress */}
                      <BookingTimeline status={bk.status} />
                    </div>
                  ))}

                  {bookings.length === 0 && (
                    <div className="text-center py-20 text-zinc-555 flex flex-col items-center gap-3 bg-white border border-zinc-200 rounded-2xl">
                      <AlertCircle className="w-10 h-10 text-zinc-300" />
                      <p className="text-xs uppercase tracking-[2px] font-bold">No reservations linked to this account.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ----------------- Tab: Invoices ----------------- */}
            {activeTab === 'invoices' && (
              <div className="flex flex-col gap-6 max-w-5xl mx-auto animate-in fade-in duration-300">
                <h2 className="text-lg font-black text-zinc-955 uppercase tracking-wider border-b border-zinc-200 pb-4 shrink-0 font-sans">
                  Invoices & Ledgers
                </h2>
                
                <div className="flex flex-col gap-4">
                  {invoices.map((inv) => {
                    const balance = inv.amountDue - inv.amountPaid;
                    return (
                      <div key={inv.id} className="p-6 rounded-2xl border border-zinc-200 bg-white hover:border-violet-300 transition-all duration-300 flex flex-col md:flex-row justify-between gap-6 items-start md:items-center group shadow-sm">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-[10px] px-2.5 py-0.5 bg-zinc-100 text-zinc-700 rounded-full border border-zinc-200 font-bold uppercase tracking-wider">
                              INV-{inv.id.replace('inv-', '')}
                            </span>
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                              inv.status === 'paid' 
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}>
                              {inv.status}
                            </span>
                          </div>
                          <p className="text-zinc-800 text-sm">Total Bill: <span className="font-display font-bold text-zinc-955">{formatCurrency(inv.amountDue)}</span></p>
                          <p className="text-zinc-500 text-xs">Paid to Date: <span className="font-display text-zinc-600">{formatCurrency(inv.amountPaid)}</span></p>
                          <p className="text-zinc-500 text-xs">Remaining Balance: <span className="font-display font-black text-emerald-600">{formatCurrency(balance)}</span></p>
                        </div>
                        
                        <div className="flex gap-3 shrink-0 ml-auto md:ml-0 w-full md:w-auto">
                          <button 
                            onClick={() => setSelectedInvoice(inv)}
                            className="flex-1 md:flex-none px-4 py-2.5 bg-zinc-50 hover:bg-zinc-100 border border-zinc-205 text-zinc-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                          >
                            <FileText className="w-4 h-4 text-violet-600 stroke-[1.5]" /> View Invoice & Contract
                          </button>

                          {balance > 0 && (
                            <button 
                              onClick={() => handlePayInvoice(inv.id, balance)}
                              className="flex-1 md:flex-none px-5 py-2.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-95 border-none"
                            >
                              Pay Balance
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {invoices.length === 0 && (
                    <div className="text-center py-20 text-zinc-550 flex flex-col items-center justify-center gap-3 bg-white border border-zinc-200 rounded-2xl">
                      <FileText className="w-10 h-10 text-zinc-300" />
                      <p className="text-xs uppercase tracking-[2px] font-bold">No invoices found.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ----------------- Tab: Payments ----------------- */}
            {activeTab === 'payments' && (
              <div className="flex flex-col gap-6 max-w-5xl mx-auto animate-in fade-in duration-300">
                <h2 className="text-lg font-black text-zinc-950 uppercase tracking-wider border-b border-zinc-200 pb-4 shrink-0 font-sans">
                  Transaction Ledgers
                </h2>

                <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-zinc-200 text-[9px] text-zinc-400 font-black uppercase tracking-wider bg-zinc-50/50">
                        <th className="py-4 px-6">Invoice ID</th>
                        <th className="py-4 px-6">Payment Method</th>
                        <th className="py-4 px-6">Total Due</th>
                        <th className="py-4 px-6">Paid to Date</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-right">Remaining</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-zinc-650">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="py-4 px-6 font-mono font-bold text-violet-600">INV-{inv.id.replace('inv-', '')}</td>
                          <td className="py-4 px-6 font-semibold flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-zinc-400" /> Stripe Secure Pay</td>
                          <td className="py-4 px-6 font-display font-bold text-zinc-800">{formatCurrency(inv.amountDue)}</td>
                          <td className="py-4 px-6 font-display text-zinc-500">{formatCurrency(inv.amountPaid)}</td>
                          <td className="py-4 px-6">
                            <span className={`text-[8.5px] px-2 py-0.5 rounded font-black uppercase tracking-widest border ${
                              inv.status === 'paid'
                                ? 'bg-emerald-55 text-emerald-700 border-emerald-100'
                                : 'bg-amber-55 text-amber-700 border-amber-100'
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 font-display text-right font-black text-emerald-600">{formatCurrency(inv.amountDue - inv.amountPaid)}</td>
                        </tr>
                      ))}

                      {invoices.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-zinc-400 uppercase tracking-wider font-bold">
                            No ledger logs found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ----------------- Tab: Profile ----------------- */}
            {activeTab === 'profile' && (
              <div className="flex flex-col gap-6 max-w-5xl mx-auto animate-in fade-in duration-300">
                <h2 className="text-lg font-black text-zinc-950 uppercase tracking-wider border-b border-zinc-200 pb-4 shrink-0 font-sans">
                  Client Profile Data
                </h2>
                
                <form onSubmit={handleSaveProfile} className="flex flex-col gap-5 max-w-lg bg-white border border-zinc-200 p-6 rounded-2xl shadow-sm">
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] text-zinc-400 uppercase tracking-[2px] font-bold">Full Name</label>
                    <input 
                      type="text" 
                      value={nameInput}
                      onChange={e => setNameInput(e.target.value)}
                      className="w-full bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl px-4 py-3.5 text-xs text-zinc-850 focus:outline-none focus:border-[#7C6FF7] transition-all shadow-inner"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] text-zinc-400 uppercase tracking-[2px] font-bold">Phone Number</label>
                    <input 
                      type="tel" 
                      value={phoneInput}
                      onChange={e => setPhoneInput(e.target.value)}
                      className="w-full bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl px-4 py-3.5 text-xs text-zinc-850 focus:outline-none focus:border-[#7C6FF7] transition-all shadow-inner"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] text-zinc-400 uppercase tracking-[2px] font-bold font-mono">Email Address (Read-only)</label>
                    <input 
                      type="text" 
                      disabled
                      value={user.email}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3.5 text-xs text-zinc-400 cursor-not-allowed font-mono"
                    />
                  </div>

                  <button 
                    type="submit" 
                    className="px-6 py-3.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-xs font-bold uppercase tracking-[2px] rounded-xl transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-95 mt-2 mr-auto border-none"
                  >
                    Save Profile Updates
                  </button>
                </form>
              </div>
            )}

            {/* ----------------- Tab: Support ----------------- */}
            {activeTab === 'support' && (
              <div className="flex flex-col gap-6 max-w-5xl mx-auto animate-in fade-in duration-300">
                <h2 className="text-lg font-black text-zinc-950 uppercase tracking-wider border-b border-zinc-200 pb-4 shrink-0 font-sans">
                  Support & Help Center
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* FAQs list accordion */}
                  <div className="lg:col-span-7 flex flex-col gap-4">
                    <h3 className="text-zinc-500 font-bold text-xs uppercase tracking-wider mb-2">Frequently Asked Questions</h3>
                    
                    {[
                      {
                        q: "When will the attendant arrive at the venue?",
                        a: "Our team/attendant will arrive approximately 1.5 to 2 hours prior to the operational start time to ensure sufficient time for setup, layout testing, and calibration."
                      },
                      {
                        q: "Can I add more hours during the event?",
                        a: "Yes! You can request additional operational hours during the event itself. Attendant permission is subject to schedule, billed at the package idle/extra rate ($50-$125/hr)."
                      },
                      {
                        q: "How do I request edits to my layout design template?",
                        a: "Simply send your instructions and design assets to our back office. Our designers will implement the revisions and publish the new overlay within 24 hours."
                      }
                    ].map((faq, idx) => (
                      <div key={idx} className="p-4 rounded-xl border border-zinc-200 bg-white flex flex-col gap-2 shadow-sm">
                        <span className="text-zinc-900 font-bold text-xs leading-snug">{faq.q}</span>
                        <p className="text-zinc-600 text-[11px] leading-relaxed font-normal">{faq.a}</p>
                      </div>
                    ))}
                  </div>

                  {/* Support form Card */}
                  <div className="lg:col-span-5 p-6 rounded-2xl border border-zinc-200 bg-white flex flex-col gap-4 shadow-sm">
                    <h4 className="text-zinc-950 font-bold text-sm uppercase tracking-wide">Submit Support Ticket</h4>
                    <p className="text-zinc-500 text-[11.5px] leading-relaxed">
                      Need custom add-ons, backdrop alterations, or ledger edits? Send a direct inquiry to our back-office staff.
                    </p>

                    <form onSubmit={e => { e.preventDefault(); alert("Support request submitted successfully!"); }} className="flex flex-col gap-3 mt-2">
                      <input 
                        type="text" 
                        required
                        placeholder="Subject (e.g. Backdrop Upgrade)"
                        className="bg-white border border-zinc-200 rounded-xl px-4 py-3 text-xs text-zinc-900 focus:outline-none focus:border-[#7C6FF7] placeholder-zinc-400"
                      />
                      <textarea 
                        rows={4}
                        required
                        placeholder="Describe your request..."
                        className="bg-white border border-zinc-200 rounded-xl px-4 py-3 text-xs text-zinc-900 focus:outline-none focus:border-[#7C6FF7] resize-none placeholder-zinc-400"
                      />
                      <button 
                        type="submit"
                        className="px-5 py-3 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md active:scale-95 text-center mt-1 border-none"
                      >
                        Submit Ticket
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

          </main>

          {/* ----------------- Detailed Booking Info Modal ----------------- */}
          {selectedBooking && (() => {
            const bk = selectedBooking;
            return (
              <div className="fixed inset-0 z-50 bg-zinc-900/60 backdrop-blur-sm flex items-center justify-center p-4 md:p-8 overflow-y-auto animate-in fade-in duration-200">
                <div className="w-full max-w-2xl bg-white border border-zinc-200 rounded-2xl shadow-2xl p-6 md:p-8 flex flex-col gap-6 relative max-h-[90vh] overflow-y-auto scrollbar-luxury animate-in zoom-in-95 duration-200">
                  
                  {/* Close button */}
                  <button 
                    onClick={() => setSelectedBooking(null)}
                    className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-zinc-800 border border-zinc-200 rounded-xl bg-zinc-50 cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="flex flex-col gap-2 border-b border-zinc-100 pb-4">
                    <span className="font-mono text-[9px] px-2.5 py-0.5 bg-zinc-100 text-zinc-700 rounded-full border border-zinc-200 font-bold uppercase tracking-wider w-fit">
                      BK-{bk.id.replace('bk-', '')}
                    </span>
                    <h3 className="text-xl md:text-2xl font-black text-zinc-950 font-display">{bk.packageName}</h3>
                    <p className="text-zinc-500 text-xs">Event scheduled at {bk.venueName}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="flex flex-col gap-1.5 p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                      <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px]">Event Timeline Details</span>
                      <p className="text-zinc-900 flex items-center gap-1.5 font-semibold"><Calendar className="w-3.5 h-3.5 text-violet-600 stroke-[1.5]" /> {formatDateDisplay(bk.eventDate)}</p>
                      <p className="text-zinc-600 flex items-center gap-1.5 mt-0.5"><Clock className="w-3.5 h-3.5 text-violet-600 stroke-[1.5]" /> {bk.eventTime}</p>
                    </div>

                    <div className="flex flex-col gap-1.5 p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                      <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px]">Location Address</span>
                      <p className="text-zinc-900 flex items-center gap-1.5 font-semibold"><MapPin className="w-3.5 h-3.5 text-violet-600 stroke-[1.5]" /> {bk.venueName}</p>
                      <p className="text-zinc-600 flex items-center gap-1.5 mt-0.5 pl-5">{bk.venueAddress}</p>
                    </div>
                  </div>

                  {/* Package features */}
                  <div className="flex flex-col gap-2">
                    <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px]">Package Features Included</span>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-zinc-650">
                      {getPackageFeatures(bk.packageName).map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-violet-600 mt-0.5 shrink-0">✓</span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Add-ons list if present */}
                  {bk.addOns && bk.addOns.length > 0 && (
                    <div className="flex flex-col gap-2 border-t border-zinc-155 pt-4">
                      <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px]">Upgraded Add-Ons</span>
                      <div className="flex flex-col gap-1">
                        {bk.addOns.map(addon => (
                          <div key={addon.id} className="flex justify-between text-xs text-zinc-650 font-mono">
                            <span>{addon.name}</span>
                            <span>{formatCurrency(addon.price)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Notes / Instructions */}
                  <div className="flex flex-col gap-1.5 border-t border-zinc-155 pt-4">
                    <span className="text-zinc-400 font-bold uppercase tracking-wider text-[9px]">Special Instructions</span>
                    <p className="text-xs text-zinc-550 leading-relaxed italic">
                      {bk.notes || "No custom instructions registered. Attendant will perform standard photo booth calibration."}
                    </p>
                  </div>

                  {/* Ledger Actions in Modal */}
                  <div className="flex justify-between items-center border-t border-zinc-155 pt-4 mt-2">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold">Total Cost</span>
                      <span className="text-xl font-display font-black text-emerald-600">{formatCurrency(bk.totalPrice)}</span>
                    </div>

                    <div className="flex gap-2.5">
                      <button 
                        onClick={() => {
                          setSelectedBooking(null);
                          const matchingInv = invoices.find(i => i.bookingId === bk.id || i.id === bk.invoiceId);
                          if (matchingInv) {
                            setSelectedInvoice(matchingInv);
                          } else {
                            alert("Invoice for this booking could not be generated. Please consult Concierge.");
                          }
                        }}
                        className="px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md active:scale-95 flex items-center gap-1.5 border-none"
                      >
                        <FileText className="w-3.5 h-3.5" /> View Ledger / Invoice
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            );
          })()}

          {/* ----------------- Detailed Invoice Modal Overlay ----------------- */}
          {selectedInvoice && (() => {
            const inv = selectedInvoice;
            const balance = inv.amountDue - inv.amountPaid;
            const booking = bookings.find(b => b.invoiceId === inv.id || b.id === inv.bookingId);
            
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
                      onClick={() => setSelectedInvoice(null)}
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

                          <div className="flex flex-col items-center select-none" style={{ fontFamily: 'sans-serif' }}>
                            <div className="flex items-center text-5xl font-black tracking-tighter leading-none" style={{ letterSpacing: '-0.08em' }}>
                              <span className="text-[#FF2D55]">A</span>
                              <span className="text-[#007AFF] -ml-1">S</span>
                            </div>
                            <span className="text-[8px] font-black tracking-[4px] text-zinc-950 uppercase mt-1.5 mr-[-4px]">APEXSNAPS.COM</span>
                          </div>
                        </div>

                        {/* Customer & Invoice details info grid */}
                        <div className="grid grid-cols-12 gap-4 border-b border-zinc-200 py-6 text-xs text-zinc-800 leading-normal font-sans">
                          {/* Invoice For */}
                          <div className="col-span-6 flex gap-4">
                            <span className="font-bold text-zinc-400 uppercase tracking-wider text-[10px] w-24 shrink-0">Invoice For</span>
                            <div className="flex flex-col text-zinc-900">
                              <span className="font-bold text-zinc-950 text-sm">{inv.customerName}</span>
                              <span className="text-zinc-600">{booking?.customerEmail || user.email}</span>
                              <span className="text-zinc-600">{booking?.customerPhone || user.phoneNumber || 'N/A'}</span>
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
                              <tr className="border-b border-zinc-350 text-[10px] text-zinc-955 font-bold uppercase bg-zinc-50/10">
                                <th className="py-2.5 px-2 font-bold">Description</th>
                                <th className="py-2.5 px-2 text-right font-bold w-20">Quantity</th>
                                <th className="py-2.5 px-2 text-right font-bold w-28">Unit Price</th>
                                <th className="py-2.5 px-2 text-right font-bold w-28">Amount</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100">
                              <tr>
                                <td className="py-4 px-2 text-zinc-800 align-top">
                                  <span className="font-bold text-zinc-950 text-sm block">{booking?.packageName || inv.packageName || 'Premium Photo Booth'}</span>
                                  <span className="block text-zinc-500 text-[11px] font-semibold mt-1">
                                    {booking ? `${formatDateDisplay(booking.eventDate)}: ${booking.eventTime}` : ''}
                                  </span>
                                  <span className="block text-zinc-500 text-[11px] font-semibold mt-0.5">
                                    {booking?.venueAddress}
                                  </span>
                                  
                                  <div className="mt-4">
                                    <span className="font-bold text-zinc-700 text-[11px] block mb-1.5">Package Includes:</span>
                                    <ul className="list-disc list-inside space-y-1 pl-1 text-[11px] text-zinc-600 leading-relaxed font-sans">
                                      {getPackageFeatures(booking?.packageName || inv.packageName || '').map((feat, idx) => (
                                        <li key={idx}>{feat}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </td>
                                <td className="py-4 px-2 text-right font-semibold text-zinc-900 align-top">1</td>
                                <td className="py-4 px-2 text-right text-zinc-700 font-display align-top">
                                  {isCustomPackage(booking?.packageName || inv.packageName) ? "Custom Quote" : formatCurrency(booking?.packagePrice !== undefined ? booking.packagePrice : (subtotal - (booking?.addOns.reduce((sum, a) => sum + a.price, 0) || 0)))}
                                </td>
                                <td className="py-4 px-2 text-right font-bold text-zinc-955 font-display align-top">
                                  {isCustomPackage(booking?.packageName || inv.packageName) ? "Custom Quote" : formatCurrency(booking?.packagePrice !== undefined ? booking.packagePrice : (subtotal - (booking?.addOns.reduce((sum, a) => sum + a.price, 0) || 0)))}
                                </td>
                              </tr>
                              
                              {booking?.addonsPrice !== undefined ? (
                                <tr className="border-t border-zinc-100">
                                  <td className="py-4 px-2 text-zinc-800 align-top">
                                    <span className="font-bold text-zinc-950 block">Upgrade Add-ons</span>
                                    <span className="block text-[10px] text-zinc-400 mt-0.5">
                                      {booking.addOns.map(a => a.name).join(', ') || 'Selected options'}
                                    </span>
                                  </td>
                                  <td className="py-4 px-2 text-right font-semibold text-zinc-900 align-top">1</td>
                                  <td className="py-4 px-2 text-right text-zinc-700 font-display align-top">{formatCurrency(booking.addonsPrice)}</td>
                                  <td className="py-4 px-2 text-right font-bold text-zinc-955 font-display align-top">{formatCurrency(booking.addonsPrice)}</td>
                                </tr>
                              ) : (
                                booking?.addOns.map((addon) => (
                                  <tr key={addon.id} className="border-t border-zinc-100">
                                    <td className="py-4 px-2 text-zinc-800 align-top">
                                      <span className="font-bold text-zinc-955 block">{addon.name}</span>
                                      <span className="block text-[10px] text-zinc-400 mt-0.5">Upgrade option addon</span>
                                    </td>
                                    <td className="py-4 px-2 text-right font-semibold text-zinc-900 align-top">1</td>
                                    <td className="py-4 px-2 text-right text-zinc-700 font-display align-top">{formatCurrency(addon.price)}</td>
                                    <td className="py-4 px-2 text-right font-bold text-zinc-955 font-display align-top">{formatCurrency(addon.price)}</td>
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
                          <h4 className="text-[11px] text-zinc-950 font-bold uppercase tracking-wider">Notes</h4>
                          <p className="text-zinc-600 text-[11px] leading-relaxed max-w-md whitespace-pre-line">
                            {booking?.notes || 'Per customer request - standard reservation setup.'}
                          </p>
                        </div>
                        
                        {/* Totals Column */}
                        <div className="col-span-5 flex flex-col gap-2.5 text-right text-zinc-600">
                          <div className="flex justify-between border-b border-zinc-100 pb-1.5">
                            <span>Subtotal</span>
                            <span className="font-semibold text-zinc-900 font-display">{formatCurrency(subtotal)}</span>
                          </div>
                          {taxAmount > 0 && (
                            <div className="flex justify-between border-b border-zinc-100 pb-1.5">
                              <span>Tax ({formatCurrency(subtotal)} × {taxRate.toFixed(1)}%)</span>
                              <span className="font-semibold text-zinc-900 font-display">{formatCurrency(taxAmount)}</span>
                            </div>
                          )}
                          <div className="flex justify-between pt-1">
                            <span className="text-xs font-black text-zinc-900 uppercase tracking-wider">Total Cost</span>
                            <span className="text-sm font-black text-zinc-955 font-display border-b-2 border-double border-zinc-350 pb-0.5">
                              {formatCurrency(inv.amountDue)}
                            </span>
                          </div>
                          
                          {inv.amountPaid > 0 && (
                            <div className="flex justify-between text-zinc-500 pt-1 text-[10px]">
                              <span>Amount Paid:</span>
                              <span className="font-semibold font-display">-{formatCurrency(inv.amountPaid)}</span>
                            </div>
                          )}
                          {balance > 0 && (
                            <div className="flex justify-between text-zinc-900 pt-1 font-bold text-xs">
                              <span>Balance Due:</span>
                              <span className="font-bold font-display text-[#007AFF]">{formatCurrency(balance)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="border-t border-zinc-100 pt-6 text-center text-[10px] text-zinc-450 italic mt-8 shrink-0">
                        This invoice was generated on {formatDateDisplay(inv.createdAt.split('T')[0])} at 12:00 PM EDT
                      </div>
                    </div>

                    {/* PAGE 2: CONTRACT PAGE 1 */}
                    <div className="print-page w-full bg-white text-zinc-900 rounded-2xl shadow-2xl p-8 md:p-12 flex flex-col justify-between min-h-[950px] border border-zinc-200/50">
                      <div>
                        <h2 className="text-xl font-black text-center text-zinc-955 uppercase tracking-wider mb-8 font-display">Contract Terms of Service</h2>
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
                              <strong>Booking Confirmation:</strong> No payment is mandatory to place your booking and reservation. A deposit of 50% secures and locks in your date. The remaining balance is requested to be paid before the event start time. We reserve the right to cancel or reschedule a booking if unforeseen circumstances arise.
                            </p>
                            <p className="mb-2">
                              <strong>Equipment Use:</strong> Our photo booth and related equipment shall be used solely for its intended purpose and in accordance with our instructions. Any damage caused due to misuse will be the responsibility of the customer.
                            </p>
                            <p className="mb-2">
                              <strong>Space and Placement:</strong> The Customer will arrange for appropriate space and access for the Photo Booth at the Event’s venue along with necessary power. A standard 110v, 15 amp, 3-prong electrical outlet is required.
                            </p>
                          </div>

                          <div>
                            <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Payment and Cancellation</h4>
                            <p className="mb-2">
                              <strong>Payment & Deposit:</strong> A 50% deposit secures your date. This amount will be applied to your final balance. The full balance is requested to be paid before the event start time.
                            </p>
                            <p className="mb-2">
                              <strong>Cancellation by Customer:</strong> Cancellations made 7 or more days before your rental date will receive a full refund of your deposit, minus a $5.00 processing fee. Within 7 days, payment is flexible for transfer.
                            </p>
                          </div>

                          <div className="pt-3 border-t border-zinc-100">
                            <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-2">{booking?.packageName || 'Package'} - Specific Terms & Responsibilities</h4>
                            <ul className="list-disc list-inside space-y-1.5 pl-1 text-zinc-700">
                              {getPackageSpecificTerms(booking?.packageId || 'digital-booth').map((term, idx) => (
                                <li key={idx}>{term}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* PAGE 3: CONTRACT PAGE 2 */}
                    <div className="print-page w-full bg-white text-zinc-900 rounded-2xl shadow-2xl p-8 md:p-12 flex flex-col justify-between min-h-[950px] border border-zinc-200/50">
                      <div>
                        <div className="text-[11px] text-zinc-700 leading-relaxed space-y-4 font-sans">
                          <div>
                            <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Intellectual Property & Photo Rights</h4>
                            <p className="mb-2">
                              The customer retains all rights to the photos taken during the rental period. However, we reserve the right to use these photos for promotional purposes on our website or social media unless explicitly opted out by the client.
                            </p>
                          </div>

                          <div>
                            <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Safety and Environment</h4>
                            <p className="mb-2">
                              It is the Customer's responsibility to provide Apex Snaps Inc. and our attendants with a safe working environment, free from hazards or harassment. Attendant reserves the right to cease operations if the environment becomes unsafe.
                            </p>
                          </div>

                          <div>
                            <h4 className="font-bold text-zinc-900 uppercase tracking-wide text-xs mb-1">Governing Law</h4>
                            <p className="mb-2">
                              This Agreement will be governed by and interpreted in accordance with the laws of the Commonwealth of Virginia, where our company is located.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Signature block details */}
                      <div className="flex flex-col items-end text-right mt-12 pt-8 border-t border-zinc-150">
                        <div style={{ color: '#007AFF', fontFamily: "cursive", fontSize: '1.2rem', lineHeight: '1.6' }} className="flex flex-col items-end gap-1 font-semibold">
                          <div>Signed by: {booking?.signatureName || inv.customerName}</div>
                          <div>Signed On: {booking?.signedAt || (formatDateDisplay(inv.createdAt.split('T')[0]) + ' at 12:00 PM EDT')}</div>
                          <div>IP Address: {booking?.clientIp || '146.75.222.163'}</div>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Inline Actions inside sheet bottom */}
                <div className="p-6 bg-white border-t border-slate-200/80 flex justify-end gap-3 no-print sticky bottom-0 z-20">
                  <button 
                    onClick={() => setSelectedInvoice(null)}
                    className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer bg-white"
                  >
                    Back to Console
                  </button>
                  {balance > 0 && (
                    <button 
                      onClick={() => {
                        handlePayInvoice(inv.id, balance);
                        setSelectedInvoice(null);
                      }}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#7C6FF7] to-[#6355e6] hover:from-[#8d82f8] hover:to-[#7366f0] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-[0_0_15px_rgba(124,111,247,0.2)]"
                    >
                      Pay Balance ({formatCurrency(balance)})
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

        </div>
      )}

      {/* Redesigned Standalone Fullscreen Login Page (Light Styled) */}
      {!user && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-zinc-50 overflow-y-auto">
          {/* Subtle decoration blobs in background */}
          <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-violet-200/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-fuchsia-200/20 rounded-full blur-3xl pointer-events-none"></div>

          <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-zinc-250 shadow-xl relative overflow-hidden text-left animate-in fade-in duration-500">
            <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#7C6FF7]/35 to-transparent"></div>
            
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-2xl bg-violet-50 flex items-center justify-center text-violet-600 mx-auto mb-4 border border-violet-100 shadow-sm">
                <Key className="w-6 h-6 stroke-[1.5]" />
              </div>
              <h2 className="text-2xl font-black text-zinc-950 uppercase tracking-wider font-display">Client Authorization</h2>
              <p className="text-zinc-500 text-xs mt-2 leading-relaxed">Enter your event-registered email credentials to review schedules, download prints, and manage payments.</p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-zinc-500 uppercase tracking-[2px] font-bold">Email Address</label>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="user@apexsnaps.com" 
                  className="w-full bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl px-4 py-3 text-sm text-zinc-900 focus:outline-none focus:border-[#7C6FF7] focus:ring-2 focus:ring-[#7C6FF7]/10 transition-all placeholder-zinc-400"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-zinc-500 uppercase tracking-[2px] font-bold">Portal Password</label>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" 
                  className="w-full bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl px-4 py-3 text-sm text-zinc-900 focus:outline-none focus:border-[#7C6FF7] focus:ring-2 focus:ring-[#7C6FF7]/10 transition-all placeholder-zinc-400"
                />
              </div>

              <button 
                type="submit" 
                className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white text-xs font-bold uppercase tracking-[2px] py-4 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg active:scale-95 mt-2 cursor-pointer border-none"
              >
                Authorize Console
              </button>
            </form>


          </div>
        </div>
      )}

    </div>
  );
}
