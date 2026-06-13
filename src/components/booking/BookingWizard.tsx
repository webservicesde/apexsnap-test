import React, { useState, useEffect, useRef } from 'react';
import { dbAPI } from '../../lib/db';
import type { Package, Booking, Availability, AddOn, PromoCode, Settings } from '../../lib/db';
import { formatCurrency } from '../../lib/utils';
import { 
  Calendar as CalendarIcon, Sparkles, Check, MapPin, Clock, 
  Layers, Smile, UserCheck, Lock, ChevronDown, Mail, Phone,
  Sliders, Share2
} from 'lucide-react';
import { auth, isConfigValid } from '../../lib/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import FlippingLoader from '../shared/FlippingLoader';

const getAddonIcon = (id: string) => {
  switch (id) {
    case 'idle-time': return <Clock className="w-5 h-5 text-[#C9A84C]" />;
    case 'red-carpet': return <Sparkles className="w-5 h-5 text-blue-400" />;
    case 'special-backdrop': return <Layers className="w-5 h-5 text-indigo-400" />;
    case 'props': return <Smile className="w-5 h-5 text-[#00F2FE]" />;
    case 'attendant-dropoff': return <UserCheck className="w-5 h-5 text-emerald-400" />;
    case 'backup-power': return <BatteryCharging className="w-5 h-5 text-amber-400" />;
    case 'cellular-hotspot': return <Wifi className="w-5 h-5 text-blue-450" />;
    default: return <Sparkles className="w-5 h-5 text-blue-450" />;
  }
};

// Simple Fallbacks for missing components
const BatteryCharging = ({ className }: { className?: string }) => <Sliders className={className} />;
const Wifi = ({ className }: { className?: string }) => <Share2 className={className} />;

const FacebookIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
);

const InstagramIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const getAddonCategory = (id: string) => {
  switch (id) {
    case 'idle-time': return 'Scheduling';
    case 'red-carpet': return 'VIP Setup';
    case 'special-backdrop': return 'Design';
    case 'props': return 'Party';
    case 'attendant-dropoff': return 'Support';
    case 'backup-power': return 'Hardware';
    case 'cellular-hotspot': return 'Connectivity';
    default: return 'Experience';
  }
};

interface BookingWizardProps {
  initialPackageId?: string;
}

// ---------------- CUSTOM CALENDAR PICKER ----------------
function CalendarPicker({ 
  selectedDate, 
  onSelectDate, 
  isDateBooked 
}: { 
  selectedDate: string; 
  onSelectDate: (d: string) => void; 
  isDateBooked: (d: string) => boolean; 
}) {
  const [currentDate, setCurrentDate] = useState(() => {
    return selectedDate ? new Date(selectedDate + "T00:00:00") : new Date();
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDayOfWeek = new Date(year, month, 1).getDay();

  const monthNames = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const prevMonthDate = new Date(year, month - 1, 1);
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  
  const slots = [];
  const todayStr = new Date().toLocaleDateString('sv').split(' ')[0]; // YYYY-MM-DD local format
  
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const prevDay = daysInPrevMonth - i;
    const dateStr = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}-${String(prevDay).padStart(2, '0')}`;
    slots.push({
      day: prevDay,
      dateStr,
      isCurrentMonth: false,
      isBooked: isDateBooked(dateStr),
      isPast: true,
      isToday: dateStr === todayStr
    });
  }

  const todayObj = new Date();
  const todayLocalStr = `${todayObj.getFullYear()}-${String(todayObj.getMonth() + 1).padStart(2, '0')}-${String(todayObj.getDate()).padStart(2, '0')}`;
  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    slots.push({
      day: i,
      dateStr,
      isCurrentMonth: true,
      isBooked: isDateBooked(dateStr),
      isPast: dateStr < todayLocalStr,
      isToday: dateStr === todayLocalStr
    });
  }

  const remainingSlots = 42 - slots.length;
  const nextMonthDate = new Date(year, month + 1, 1);
  for (let i = 1; i <= remainingSlots; i++) {
    const dateStr = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    slots.push({
      day: i,
      dateStr,
      isCurrentMonth: false,
      isBooked: isDateBooked(dateStr),
      isPast: false,
      isToday: dateStr === todayLocalStr
    });
  }

  return (
    <div className="w-full flex flex-col gap-2 text-slate-800 select-none p-1.5 bg-white rounded-2xl border border-slate-200 shadow-lg max-w-[280px]">
      <div className="flex justify-between items-center mb-1 gap-2">
        <div className="flex gap-1 items-center">
          {/* Month Select */}
          <div className="relative">
            <select
              value={month}
              onChange={e => setCurrentDate(new Date(year, parseInt(e.target.value), 1))}
              className="bg-white border border-slate-200 hover:border-blue-500 focus:border-blue-500 rounded-lg px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-800 focus:outline-none cursor-pointer appearance-none pr-4"
            >
              {monthNames.map((name, index) => (
                <option key={name} value={index} className="bg-white text-slate-800">
                  {name.substring(0, 3)}
                </option>
              ))}
            </select>
          </div>

          {/* Year Select */}
          <div className="relative">
            <select
              value={year}
              onChange={e => setCurrentDate(new Date(parseInt(e.target.value), month, 1))}
              className="bg-white border border-slate-200 hover:border-blue-500 focus:border-blue-500 rounded-lg px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-800 focus:outline-none cursor-pointer appearance-none pr-4"
            >
              {Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 1 + i).map(y => (
                <option key={y} value={y} className="bg-white text-slate-800">
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="w-5 h-5 flex items-center justify-center bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-500 rounded-md transition-all cursor-pointer text-[9px] font-bold text-slate-700"
          >
            &larr;
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="w-5 h-5 flex items-center justify-center bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-500 rounded-md transition-all cursor-pointer text-[9px] font-bold text-slate-700"
          >
            &rarr;
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span key={`${d}-${i}`} className="text-[9px] font-bold text-slate-400">{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {slots.map((slot, idx) => {
          const isSelected = selectedDate === slot.dateStr;
          const isDisabled = slot.isPast || slot.isBooked || !slot.isCurrentMonth;
          const isToday = slot.isToday;

          return (
            <button
              key={`${slot.dateStr}-${idx}`}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectDate(slot.dateStr)}
              className={`aspect-square rounded-md flex flex-col items-center justify-center text-[10px] font-bold transition-all relative ${
                isSelected 
                  ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-[0_0_8px_rgba(37,99,235,0.4)] border-transparent' 
                  : !slot.isCurrentMonth
                    ? 'text-slate-200 bg-transparent border border-transparent cursor-not-allowed'
                    : isDisabled
                      ? slot.isBooked
                        ? 'bg-red-50 text-red-400 border border-red-100 cursor-not-allowed line-through'
                        : 'text-slate-300 cursor-not-allowed'
                      : isToday
                        ? 'bg-blue-50 border border-blue-500 text-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.15)]'
                        : 'bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-500 text-slate-800 cursor-pointer'
              }`}
            >
              <span>{slot.day}</span>
              {slot.isCurrentMonth && slot.isBooked && (
                <span className="absolute bottom-0.5 w-0.5 h-0.5 rounded-full bg-red-500"></span>
              )}
              {slot.isCurrentMonth && isToday && !isSelected && (
                <span className="absolute top-0.5 w-0.5 h-0.5 rounded-full bg-blue-500"></span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex justify-between items-center text-[8.5px] font-bold text-slate-400 uppercase tracking-wider border-t border-slate-200 pt-1 mt-0.5">
        <button
          type="button"
          onClick={() => {
            const today = new Date();
            setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
          }}
          className="text-[9px] font-black text-blue-400 hover:text-indigo-400 uppercase tracking-wider transition-colors cursor-pointer"
        >
          Today
        </button>
        <span className="text-[8px] text-slate-400">Select available date</span>
      </div>
    </div>
  );
}

// ---------------- VALIDATION & HELPER UTILITIES ----------------
const isValidCoverageZip = (zip: string): boolean => {
  const cleanZip = zip.trim().split(/[- ]/)[0];
  const numericZip = parseInt(cleanZip, 10);
  if (isNaN(numericZip)) return false;
  const inDC = (numericZip >= 20000 && numericZip <= 20099) || (numericZip >= 20200 && numericZip <= 20599);
  const inVA = (numericZip >= 20100 && numericZip <= 20199) || (numericZip >= 22000 && numericZip <= 22399);
  const inMD = (numericZip >= 20700 && numericZip <= 20999);
  return inDC || inVA || inMD;
};

const STATE_MAP: Record<string, string> = {
  "district of columbia": "DC", "maryland": "MD", "virginia": "VA",
  "delaware": "DE", "west virginia": "WV", "pennsylvania": "PA",
  "new york": "NY", "california": "CA"
};

const STATE_CODES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA",
  "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY",
  "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX",
  "UT", "VT", "VA", "WA", "WV", "WI", "WY"
];

const TWENTY_FOUR_HOURS = [
  "12:00 AM", "1:00 AM", "2:00 AM", "3:00 AM", "4:00 AM", "5:00 AM", "6:00 AM", "7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM", "11:00 AM",
  "12:00 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM", "8:00 PM", "9:00 PM", "10:00 PM", "11:00 PM"
];

const getStateAbbreviation = (stateName?: string): string => {
  if (!stateName) return "";
  const clean = stateName.trim().toLowerCase();
  return STATE_MAP[clean] || stateName;
};

const extractZip = (addressStr: string): string => {
  const match = addressStr.match(/\b\d{5}(-\d{4})?\b/);
  return match ? match[0] : '';
};

interface OSMAddress {
  house_number?: string;
  road?: string;
  city?: string;
  town?: string;
  village?: string;
  suburb?: string;
  state?: string;
  postcode?: string;
}

interface OSMSuggestion {
  place_id: number;
  display_name: string;
  address: OSMAddress;
}

const timeToNumber = (t: string) => {
  const match = t.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) return 0;
  let h = parseInt(match[1]);
  const m = parseInt(match[2]);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && h !== 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return h + m / 60;
};

const calculateDuration = (start: string, end: string): number => {
  const startNum = timeToNumber(start);
  let endNum = timeToNumber(end);
  if (endNum <= startNum) {
    endNum += 24;
  }
  return endNum - startNum;
};

// ---------------- MAIN WIZARD COMPONENT ----------------
export default function BookingWizard({ initialPackageId }: BookingWizardProps) {
  const [step, setStep] = useState(1);
  const [packages, setPackages] = useState<Package[]>([]);
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [addons, setAddons] = useState<AddOn[]>([]);
  
  // Selection States
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('5:00 PM');
  const [endTime, setEndTime] = useState<string>('8:00 PM');
  const [durationHours, setDurationHours] = useState<number>(3);
  const [selectedAddons, setSelectedAddons] = useState<AddOn[]>([]);
  
  // Contact States
  const [contactName, setContactName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  
  // Venue States
  const [venueName, setVenueName] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [venueStreet, setVenueStreet] = useState('');
  const [venueCity, setVenueCity] = useState('');
  const [venueState, setVenueState] = useState('');
  const [venueZip, setVenueZip] = useState('');

  // Autocomplete States
  const [showCoverageList, setShowCoverageList] = useState(false);
  
  // Address Autocomplete Suggestions States
  const [addressSuggestions, setAddressSuggestions] = useState<any[]>([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);

  // Address Auto-complete Fetching Logic
  useEffect(() => {
    if (!venueStreet.trim() || venueStreet.length < 3) {
      setAddressSuggestions([]);
      setShowAddressSuggestions(false);
      return;
    }

    const selectedAddress = addressSuggestions.find(s => {
      const streetName = [s.address.house_number, s.address.road || s.address.pedestrian].filter(Boolean).join(' ') || s.name;
      return streetName === venueStreet;
    });
    if (selectedAddress) return;

    const delayDebounce = setTimeout(async () => {
      setIsSearchingAddress(true);
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=us&limit=5&q=${encodeURIComponent(venueStreet)}`,
          {
            headers: {
              'User-Agent': 'ApexSnapsBookingWizard/1.0'
            }
          }
        );
        const data = await response.json();
        setAddressSuggestions(data);
        setShowAddressSuggestions(data.length > 0);
      } catch (err) {
        console.error("Address autocomplete error:", err);
      } finally {
        setIsSearchingAddress(false);
      }
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [venueStreet]);

  const selectAddressSuggestion = (suggestion: any) => {
    const address = suggestion.address;
    
    // Map street address
    let street = [address.house_number, address.road || address.pedestrian].filter(Boolean).join(' ');
    if (!street) {
      street = suggestion.name || address.amenity || address.shop || address.tourism || address.building || '';
    }
    
    // Map city
    const city = address.city || address.town || address.village || address.suburb || address.county || '';
    
    // Map zip
    const zip = address.postcode || '';
    
    // Map state code
    let stateCode = '';
    const stateNameLower = (address.state || '').toLowerCase();
    if (stateNameLower.includes('virginia')) stateCode = 'VA';
    else if (stateNameLower.includes('maryland')) stateCode = 'MD';
    else if (stateNameLower.includes('columbia') || stateNameLower.includes('washington')) stateCode = 'DC';
    
    setVenueStreet(street);
    setVenueCity(city);
    if (zip) setVenueZip(zip);
    if (stateCode) setVenueState(stateCode);
    
    setShowAddressSuggestions(false);
  };

  const handleStreetBlur = () => {
    setTimeout(() => {
      setShowAddressSuggestions(false);
    }, 250);
  };
  
  // Additional Mockup States
  const [eventType, setEventType] = useState(() => {
    if (initialPackageId && initialPackageId !== 'digital-booth' && initialPackageId !== 'premium-booth') {
      return 'Party';
    }
    return 'Wedding';
  });
  const [guestCount, setGuestCount] = useState('100-200');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  
  // Signature & Promo Code States
  const [signatureName, setSignatureName] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState(0); // e.g. 0.10 for 10%
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [systemSettings, setSystemSettings] = useState<Settings | null>(null);
  const [clientIp, setClientIp] = useState('127.0.0.1');

  useEffect(() => {
    fetch('https://api.ipify.org?format=json')
      .then(res => res.json())
      .then(data => setClientIp(data.ip))
      .catch(err => console.warn("Failed to get client IP:", err));
  }, []);
  
  // Success / Loader States
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [generatedPassword, setGeneratedPassword] = useState('');

  const calendarRef = useRef<HTMLDivElement>(null);
  const taxRate = 0.0;

  // Auto-close calendar click outside listener
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setShowCalendar(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch db configuration
  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      dbAPI.getPackages(),
      dbAPI.getAvailability(),
      dbAPI.getSettings()
    ]).then(([pkgData, availData, settingsData]) => {
      const activePkgs = pkgData.filter(p => p.isActive);
      setPackages(activePkgs);
      setAvailabilities(availData);
      const filteredAddons = settingsData.pricingAddons.filter(a => a.id !== 'extra-hour');
      setAddons(filteredAddons);
      setSystemSettings(settingsData);
      
      if (initialPackageId) {
        const found = activePkgs.find(p => p.id === initialPackageId);
        if (found) {
          setSelectedPackage(found);
        }
      } else if (activePkgs.length > 0) {
        setSelectedPackage(activePkgs[0]);
      }
      setIsLoading(false);
    }).catch(err => {
      console.error("Error loading booking details:", err);
      setIsLoading(false);
    });
  }, [initialPackageId]);

  // Sync end time based on start time and duration hours
  useEffect(() => {
    const computedEnd = calculateEndTime(startTime, durationHours);
    setEndTime(computedEnd);
  }, [startTime, durationHours]);

  // Sync locationSearch with separate address fields
  useEffect(() => {
    const parts = [venueStreet, venueCity, venueState, venueZip].filter(Boolean);
    setLocationSearch(parts.join(', '));
  }, [venueStreet, venueCity, venueState, venueZip]);

  const handleContactNameChange = (val: string) => {
    setContactName(val);
    const parts = val.trim().split(/\s+/);
    if (parts.length > 0) {
      setFirstName(parts[0]);
      setLastName(parts.slice(1).join(' '));
    } else {
      setFirstName('');
      setLastName('');
    }
  };

  // Pricing Calculations
  const getBaseHours = (pkgId: string) => {
    return 3;
  };

  const basePrice = selectedPackage?.price || 0;
  const baseHours = selectedPackage ? getBaseHours(selectedPackage.id) : 3;
  const extraHours = Math.max(0, durationHours - baseHours);
  const extraHoursPrice = extraHours * 50;

  const addonsPrice = selectedAddons.reduce((sum, addon) => sum + addon.price, 0);
  const subtotal = basePrice + extraHoursPrice + addonsPrice;
  const discountVal = appliedPromo
    ? (appliedPromo.discountType === 'percentage'
      ? subtotal * (appliedPromo.discountValue / 100)
      : Math.min(subtotal, appliedPromo.discountValue))
    : (subtotal * discountApplied);
  const taxableSubtotal = subtotal - discountVal;
  const taxAmount = (taxableSubtotal * taxRate) / 100;
  const totalPrice = taxableSubtotal + taxAmount;

  const getDepositAmount = (total: number) => {
    if (!systemSettings) return total;
    const structure = systemSettings.paymentStructure || 'percentage';
    const val = systemSettings.paymentValue !== undefined ? systemSettings.paymentValue : 50;
    
    if (structure === 'full') return total;
    if (structure === 'fixed') return Math.min(total, val);
    return total * (val / 100);
  };

  const handleToggleAddon = (addon: AddOn) => {
    const isSelected = selectedAddons.some(a => a.id === addon.id);
    if (isSelected) {
      setSelectedAddons(selectedAddons.filter(a => a.id !== addon.id));
    } else {
      setSelectedAddons([...selectedAddons, addon]);
    }
  };

  const isDateBooked = (dateStr: string) => {
    return availabilities.some(a => a.id === dateStr && a.isBooked);
  };

  const calculateEndTime = (startTimeStr: string, duration: number): string => {
    const match = startTimeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return "";
    let hours = parseInt(match[1]);
    const minutes = match[2];
    const ampm = match[3].toUpperCase();
    
    if (ampm === 'PM' && hours !== 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    
    let endHours = hours + duration;
    let endAmpm = 'AM';
    
    if (endHours >= 24) {
      endHours = endHours % 24;
    }
    
    if (endHours >= 12) {
      endAmpm = 'PM';
      if (endHours > 12) endHours -= 12;
    } else {
      if (endHours === 0) endHours = 12;
    }
    
    return `${endHours}:${minutes} ${endAmpm}`;
  };

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleRedeemPromo = async () => {
    if (!promoCode.trim()) {
      alert("Please enter a promo code.");
      return;
    }
    try {
      const result = await dbAPI.validatePromoCode(promoCode);
      if (result.valid && result.promo) {
        setAppliedPromo(result.promo);
        setDiscountApplied(result.promo.discountType === 'percentage' ? result.promo.discountValue / 100 : 0);
        alert(result.message);
      } else {
        alert(result.message);
        setAppliedPromo(null);
        setDiscountApplied(0);
      }
    } catch (err) {
      console.error("Error validating promo code:", err);
      alert("An error occurred while validating the promo code.");
    }
  };

  // Navigations
  const handleNextStep = () => {
    if (step === 1) {
      if (!selectedDate || !startTime || !venueName || !venueStreet || !venueZip || !venueCity || !venueState || !contactName || !customerEmail || !customerPhone) {
        alert("Please fill in all required Event & Contact Details fields.");
        return;
      }
      if (!isValidCoverageZip(venueZip)) {
        alert("We do not currently service this area. Please enter a valid coverage area zip code.");
        return;
      }
      if (durationHours < 3) {
        alert("Rental duration must be at least 3 hours.");
        return;
      }
      if (isDateBooked(selectedDate)) {
        alert("The selected date is already booked. Please choose another date.");
        return;
      }
    }
    if (step === 2 && !selectedPackage) {
      alert("Please select a package activation booth.");
      return;
    }
    setStep(step + 1);
  };

  const handlePrevStep = () => {
    setStep(step - 1);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signatureName.trim() || !termsAccepted) {
      alert("Please type your name and accept the rental agreement to confirm your reservation.");
      return;
    }
    
    setIsSubmitting(true);

    try {
      let finalCustomerId = 'cust-' + Math.floor(1000 + Math.random() * 9000);
      const randHex = Math.random().toString(36).substring(2, 8).toUpperCase();
      const tempPassword = `AS-${randHex}`;
      let isNewUser = true;

      if (isConfigValid && auth) {
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, customerEmail, tempPassword);
          finalCustomerId = userCredential.user.uid;
        } catch (authErr: any) {
          if (authErr.code === 'auth/email-already-in-use') {
            isNewUser = false;
            const users = await dbAPI.getAllUsers();
            const existing = users.find(u => u.email.toLowerCase() === customerEmail.toLowerCase());
            if (existing) {
              finalCustomerId = existing.uid;
            }
          } else {
            console.warn("Firebase Auth registration failed:", authErr);
          }
        }
      } else {
        const users = await dbAPI.getAllUsers();
        const existing = users.find(u => u.email.toLowerCase() === customerEmail.toLowerCase());
        if (existing) {
          isNewUser = false;
          finalCustomerId = existing.uid;
        }
      }

      const fullCustName = contactName;
      const fullVenueAddr = locationSearch;
      const computedEventTime = `${startTime} to ${endTime}`;
      
      const formatSignedAtDate = (date: Date) => {
        const monthsFull = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        const month = monthsFull[date.getMonth()];
        const day = date.getDate();
        const year = date.getFullYear();
        let hours = date.getHours();
        const minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        const minutesStr = minutes < 10 ? '0' + minutes : minutes;
        return `${month} ${day}, ${year} at ${hours}:${minutesStr} ${ampm} EDT`;
      };

      const newBooking = await dbAPI.createBooking({
        customerId: finalCustomerId,
        customerName: fullCustName,
        customerEmail,
        customerPhone,
        eventDate: selectedDate,
        eventTime: computedEventTime,
        eventType,
        venueName,
        venueAddress: fullVenueAddr,
        packageId: selectedPackage?.id || '',
        packageName: selectedPackage?.name || '',
        addOns: selectedAddons.map(a => ({ id: a.id, name: a.name, price: a.price })),
        totalPrice,
        subtotal,
        tax: 0.0,
        taxRate: 0.0,
        status: 'pending',
        createdAt: new Date().toISOString(),
        ...(appliedPromo?.code ? { promoCode: appliedPromo.code } : {}),
        ...(discountVal > 0 ? { discountAmount: discountVal } : {}),
        notes: additionalNotes,
        signatureName,
        clientSignature: '',
        signedAt: formatSignedAtDate(new Date()),
        clientIp,
        ...(isNewUser ? { password: tempPassword } : {}),
        packagePrice: basePrice + extraHoursPrice - discountVal,
        addonsPrice: addonsPrice
      });

      if (appliedPromo) {
        try {
          await dbAPI.incrementPromoCodeUsage(appliedPromo.code);
        } catch (incErr) {
          console.warn("Could not increment promo code usage count:", incErr);
        }
      }

      if (isNewUser) {
        await dbAPI.saveUserProfile({
          uid: finalCustomerId,
          email: customerEmail,
          displayName: fullCustName,
          role: 'customer',
          phoneNumber: customerPhone,
          createdAt: new Date().toISOString(),
          password: tempPassword
        });
        setGeneratedPassword(tempPassword);
      } else {
        setGeneratedPassword('');
      }

      setConfirmedBooking(newBooking);
      setStep(5); // Success step
    } catch (error) {
      console.error("Error creating booking:", error);
      alert("Reservation failed. Please check field validation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading || isSubmitting) {
    return (
      <FlippingLoader 
        message={isSubmitting ? "Securing Your Reservation..." : "Accessing Apex Cloud..."} 
      />
    );
  }

  const isWizStep = step >= 1 && step <= 4;
  const stepsList = [
    { number: 1, name: 'Event Details', description: 'Tell us about your event', icon: CalendarIcon },
    { number: 2, name: 'Choose Package', description: 'Select your perfect package', icon: Layers },
    { number: 3, name: 'Add-ons', description: 'Enhance your experience', icon: Sparkles },
    { number: 4, name: 'Review & Confirm', description: 'Confirm and submit', icon: UserCheck }
  ];

  return (
    <div className="w-full flex flex-col justify-between bg-[#F8F9FD] text-slate-800 min-h-screen">
      
      {/* ---------------- MOCKUP HEADER ---------------- */}
      <header className="sticky top-0 left-0 right-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-slate-200/60 shrink-0 select-none">
        <nav className="max-w-7xl mx-auto px-6 md:px-8 py-2.5 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5 group" aria-label="Apex Snaps Home">
            <img 
              src="/headericon.png" 
              alt="Apex Snaps Logo" 
              className="h-5.5 md:h-6.5 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]" 
            />
          </a>
          <div className="hidden md:flex items-center gap-7 text-xs font-bold uppercase tracking-wider text-slate-600">
            {/* Home */}
            <div className="relative group py-2">
              <a href="/" className="hover:text-slate-900 transition-colors duration-200 flex items-center gap-1 cursor-pointer">
                <span>Home</span>
                <ChevronDown className="w-3 h-3 text-slate-400 transition-transform duration-300 group-hover:rotate-180" />
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-44 bg-white border border-slate-200/60 rounded-2xl p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 shadow-lg flex flex-col gap-1 z-50 text-left normal-case">
                <a href="/#reviews" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Client Reviews</a>
                <a href="/#features" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Service Features</a>
              </div>
            </div>

            {/* Packages */}
            <div className="relative group py-2">
              <a href="/packages" className="hover:text-slate-900 transition-colors duration-200 flex items-center gap-1 cursor-pointer">
                <span>Packages</span>
                <ChevronDown className="w-3 h-3 text-slate-400 transition-transform duration-300 group-hover:rotate-180" />
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-44 bg-white border border-slate-200/60 rounded-2xl p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 shadow-lg flex flex-col gap-1 z-50 text-left normal-case">
                <a href="/packages/digital-booth" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Digital Booth</a>
                <a href="/packages/premium-booth" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">DSLR Booth</a>
                <a href="/packages/360-booth" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">360 Video Booth</a>
              </div>
            </div>

            {/* Services */}
            <div className="relative group py-2">
              <a href="#" className="hover:text-slate-900 transition-colors duration-200 flex items-center gap-1 cursor-pointer">
                <span>Services</span>
                <ChevronDown className="w-3 h-3 text-slate-400 transition-transform duration-300 group-hover:rotate-180" />
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-44 bg-white border border-slate-200/60 rounded-2xl p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 shadow-lg flex flex-col gap-1 z-50 text-left normal-case">
                <a href="/weddings" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Weddings</a>
                <a href="/corporate" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Corporate</a>
                <a href="/booking?type=School" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">School Events</a>
                <a href="/booking?type=Birthday" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Birthdays</a>
                <a href="/booking?type=Private" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Private Events</a>
              </div>
            </div>

            {/* How It Works */}
            <div className="relative group py-2">
              <a href="/#how-it-works" className="hover:text-slate-900 transition-colors duration-200 flex items-center gap-1 cursor-pointer">
                <span>How It Works</span>
                <ChevronDown className="w-3 h-3 text-slate-400 transition-transform duration-300 group-hover:rotate-180" />
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-44 bg-white border border-slate-200/60 rounded-2xl p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 shadow-lg flex flex-col gap-1 z-50 text-left normal-case">
                <a href="/#how-it-works" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Setup Guide</a>
                <a href="/#how-it-works" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Booking Process</a>
                <a href="/#how-it-works" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Custom Prints</a>
                <a href="/#how-it-works" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Digital Delivery</a>
              </div>
            </div>

            {/* FAQ */}
            <div className="relative group py-2">
              <a href="/#faq" className="hover:text-slate-900 transition-colors duration-200 flex items-center gap-1 cursor-pointer">
                <span>FAQ</span>
                <ChevronDown className="w-3 h-3 text-slate-400 transition-transform duration-300 group-hover:rotate-180" />
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-44 bg-white border border-slate-200/60 rounded-2xl p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 shadow-lg flex flex-col gap-1 z-50 text-left normal-case">
                <a href="/#faq" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">General FAQ</a>
                <a href="/#faq" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Coverage Area</a>
                <a href="/#faq" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Payment Methods</a>
                <a href="/#faq" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Cancellation Policy</a>
              </div>
            </div>

            {/* Contact */}
            <div className="relative group py-2">
              <a href="/contact" className="hover:text-slate-900 transition-colors duration-200 flex items-center gap-1 cursor-pointer">
                <span>Contact</span>
                <ChevronDown className="w-3 h-3 text-slate-400 transition-transform duration-300 group-hover:rotate-180" />
              </a>
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-44 bg-white border border-slate-200/60 rounded-2xl p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 shadow-lg flex flex-col gap-1 z-50 text-left normal-case">
                <a href="/contact" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Inquiry Form</a>
                <a href="/contact" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Live Chat</a>
                <a href="/contact" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Call Helpline</a>
                <a href="mailto:info@apexsnaps.com" className="px-3 py-1.5 rounded-lg hover:bg-slate-50 text-[11px] text-slate-500 hover:text-slate-900 transition-all font-bold">Email Helpline</a>
              </div>
            </div>
          </div>
          {/* Socials & Contacts */}
          <div className="hidden md:flex items-center gap-3.5 mr-2">
            <a href="tel:+15714305887" className="text-slate-500 hover:text-slate-900 transition-colors duration-300" title="Call Us">
              <Phone className="w-4 h-4" />
            </a>
            <a href="mailto:info@apexsnaps.com" className="text-slate-500 hover:text-slate-900 transition-colors duration-300" title="Email Us">
              <Mail className="w-4 h-4" />
            </a>
            <a href="https://www.facebook.com/apexsnaps" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-slate-900 transition-colors duration-300" title="Facebook">
              <FacebookIcon className="w-4 h-4" />
            </a>
            <a href="https://www.instagram.com/apexsnapsdmv/" target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-slate-900 transition-colors duration-300" title="Instagram">
              <InstagramIcon className="w-4 h-4" />
            </a>
          </div>
          <button 
            onClick={() => setStep(1)}
            className="px-5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] font-black uppercase tracking-widest rounded-lg transition-all duration-300 shadow-[0_0_15px_rgba(37,99,235,0.4)] cursor-pointer"
          >
            BOOK NOW
          </button>
        </nav>
      </header>

      {/* ---------------- MAIN VIEWPORT CONTENT ---------------- */}
      <main className={`flex-grow w-full px-4 md:px-8 flex flex-col items-center relative z-10 ${isWizStep ? 'py-4 justify-start' : 'py-5 justify-start'}`}>
        
        {/* SUCCESS TICKET SCREEN (STEP 5) */}
        {step === 5 && confirmedBooking ? (
          <div className="max-w-2xl mx-auto w-full py-6">
            <div className="bg-white rounded-3xl p-5 md:p-8 border border-slate-200/60 shadow-xl text-center relative overflow-hidden">
              <div className="pointer-events-none absolute -top-12 -left-12 w-48 h-48 rounded-full bg-blue-600/5 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-12 -right-12 w-48 h-48 rounded-full bg-indigo-600/5 blur-3xl" />
              
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 mx-auto mb-4 shadow-[0_0_15px_rgba(52,211,153,0.15)] animate-pulse">
                <Check className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-black mb-1 uppercase font-display bg-gradient-to-r from-emerald-500 to-[#00A2CE] bg-clip-text text-transparent tracking-wider">
                BOOKING RESERVED
              </h2>
              <p className="text-amber-700 text-[10px] tracking-wider uppercase mb-4 font-mono font-bold">
                Reference ID: {confirmedBooking.id}
              </p>
              
              {/* VIP Ticket Stub */}
              <div className="bg-slate-50 rounded-2xl p-5 text-left border border-slate-200 mb-4 flex flex-col gap-2.5 text-xs relative overflow-hidden">
                <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#F8F9FD] border-r border-slate-200" />
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-6 h-6 rounded-full bg-[#F8F9FD] border-l border-slate-200" />
                
                <div className="flex justify-between"><span className="text-slate-500">Client Name:</span><span className="text-slate-800 font-bold">{confirmedBooking.customerName}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Date:</span><span className="text-slate-800 font-bold">{formatDateDisplay(confirmedBooking.eventDate)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Session Time:</span><span className="text-slate-800 font-bold">{confirmedBooking.eventTime}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Booth Package:</span><span className="text-slate-800 font-bold">{confirmedBooking.packageName}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Subtotal:</span><span className="text-amber-700 font-bold font-mono">{formatCurrency(confirmedBooking.subtotal || confirmedBooking.totalPrice)}</span></div>
                {confirmedBooking.tax > 0 && (
                  <div className="flex justify-between"><span className="text-slate-500">Sales Tax ({(confirmedBooking.taxRate || 0.0).toFixed(2)}%):</span><span className="text-amber-700 font-bold font-mono">{formatCurrency(confirmedBooking.tax)}</span></div>
                )}
                
                <div className="w-full border-t border-dashed border-slate-200 my-2" />
                
                <div className="flex justify-between text-base font-black text-slate-800">
                  <span>Grand Total:</span>
                  <span className="text-blue-600 font-mono">{formatCurrency(confirmedBooking.totalPrice)}</span>
                </div>
              </div>

              {/* Barcode */}
              <div className="flex justify-center items-center gap-[2px] h-6 opacity-35 mb-4 select-none pointer-events-none">
                {[4, 2, 8, 1, 6, 2, 4, 8, 2, 1, 6, 4, 2, 8, 1, 4, 6, 2, 8, 2, 4, 1, 8, 6, 2, 4].map((w, i) => (
                  <div key={i} className="bg-slate-800 h-full" style={{ width: `${w}px` }} />
                ))}
              </div>

              {/* Stripe checkout session trigger */}
              {confirmedBooking && (() => {
                const structure = systemSettings?.paymentStructure || 'percentage';
                const val = systemSettings?.paymentValue !== undefined ? systemSettings.paymentValue : 50;
                
                const depositAmount = getDepositAmount(confirmedBooking.totalPrice);
                const isFullPayment = structure === 'full' || depositAmount >= confirmedBooking.totalPrice;
                
                return (
                  <div className="bg-blue-50/30 border border-blue-200/50 rounded-2xl p-4 text-left mb-4 flex flex-col gap-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-amber-700 font-bold uppercase tracking-wider text-[10px]">Payment Status</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-600 font-bold uppercase text-[9px] tracking-wider animate-pulse">Unpaid</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      Your reservation is secured! A 50% deposit is required to lock in your date, which is not mandatory immediately after booking. You can choose to pay the full balance of {formatCurrency(confirmedBooking.totalPrice)} now.
                    </p>
                    
                    <div className="flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          setIsLoading(true);
                          try {
                            const response = await fetch('/api/create-checkout-session', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                invoiceId: confirmedBooking.invoiceId,
                                amount: confirmedBooking.totalPrice,
                                customerEmail: confirmedBooking.customerEmail
                              })
                            });
                            const data = await response.json();
                            if (data.url) {
                              window.location.href = data.url;
                            } else {
                              throw new Error(data.error || 'Failed to create payment session.');
                            }
                          } catch (err: any) {
                            console.error("Stripe Checkout launch failed:", err);
                            alert(`Could not start payment checkout: ${err.message}`);
                            setIsLoading(false);
                          }
                        }}
                        className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(37,99,235,0.35)] hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer font-black tracking-widest text-center"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Pay Full Balance ({formatCurrency(confirmedBooking.totalPrice)})</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              <p className="text-slate-600 text-xs leading-relaxed mb-4">
                We have generated your temporary access password for logging into the client portal to download prints, manage upgrades, and download invoices.
              </p>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 mb-4 text-xs flex flex-col gap-2 text-left">
                <div><strong className="text-slate-500">Client Portal Login URL:</strong> <a href="/portal" className="text-blue-600 hover:underline font-bold font-mono ml-1">apexsnaps.com/portal</a></div>
                <div><strong className="text-slate-500">Username (Email):</strong> <span className="font-mono text-slate-800 font-bold">{confirmedBooking.customerEmail}</span></div>
                <div><strong className="text-slate-500">Temporary Password:</strong> <span className="font-mono text-blue-650 font-black bg-blue-50 px-2 py-0.5 rounded border border-blue-200 select-all ml-1">{generatedPassword}</span></div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a href="/portal" className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-[0_4px_15px_rgba(37,99,235,0.3)] text-center">
                  Enter Client Portal
                </a>
                <a href="/" className="px-6 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-xl transition-all text-center">
                  Back to Home
                </a>
              </div>
            </div>
          </div>
        ) : (
          // ---------------- 4-STEP WIZARD GRID ----------------
          <div className="max-w-7xl mx-auto w-full flex flex-col gap-6 font-sans flex-grow">
            
            {/* HERO BOOK YOUR EVENT BANNER */}
            <div className="text-center py-1.5 shrink-0 select-none">
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-950 font-display uppercase tracking-wider mb-0.5">Book Your Event</h1>
              <p className="text-slate-500 text-xs md:text-sm">
                Let's make your event <span className="text-blue-600 font-bold">unforgettable!</span>
              </p>
            </div>

            {/* STEP PROGRESS BAR */}
            <div className="flex justify-between items-center max-w-5xl mx-auto w-full mb-3 relative select-none shrink-0 px-4">
              {stepsList.map((s, idx) => {
                const Icon = s.icon;
                const isActive = step === s.number;
                const isCompleted = step > s.number;
                return (
                  <React.Fragment key={s.number}>
                    <div className="flex items-center gap-2.5 z-10">
                      <div className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center transition-all shrink-0 ${
                        isActive 
                          ? 'bg-blue-600 border border-blue-400 text-white shadow-[0_0_12px_rgba(37,99,235,0.4)]' 
                          : isCompleted 
                            ? 'bg-emerald-600 text-white border border-emerald-450' 
                            : 'bg-white border border-slate-200 text-slate-400'
                      }`}>
                        {isCompleted ? <Check className="w-4.5 h-4.5" /> : <Icon className="w-4.5 h-4.5" />}
                      </div>
                      <div className="text-left hidden md:block">
                        <h4 className={`text-[11px] font-bold uppercase tracking-wider ${isActive ? 'text-slate-900 font-black' : 'text-slate-400'}`}>{s.name}</h4>
                        <p className="text-[10px] text-slate-500 leading-none">{s.description}</p>
                      </div>
                    </div>
                    {idx < stepsList.length - 1 && (
                      <div className="flex-grow h-[1.5px] bg-slate-200 mx-2.5 relative">
                        <div className={`absolute top-0 left-0 h-full bg-blue-600 transition-all duration-300 ${isCompleted ? 'w-full' : 'w-0'}`} />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* ACTIVE STEP FORM */}
            <div className="max-w-5xl mx-auto w-full flex flex-col gap-5 px-4 flex-grow">
              <div className="text-left text-slate-800 flex flex-col justify-between flex-grow relative">
                  
                  {/* STEP 1: EVENT DETAILS */}
                  {step === 1 && (
                    <div className="flex flex-col justify-between flex-grow">
                      <div className="flex items-center gap-3 shrink-0 mb-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                          <CalendarIcon className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col text-left">
                          <h3 className="text-base font-black uppercase tracking-wider text-slate-900 font-display leading-tight">Event Details</h3>
                          <p className="text-[10px] text-slate-500">Please provide the details of your event.</p>
                        </div>
                      </div>

                      {/* Form grid container */}
                      <div className="my-0.5">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                          
                          {/* Event Date (popup input trigger) */}
                          <div className="flex flex-col gap-1 relative col-span-1" ref={calendarRef}>
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Event Date *</label>
                            <div className="relative">
                              <input 
                                type="text"
                                readOnly
                                value={selectedDate ? formatDateDisplay(selectedDate) : ''}
                                onClick={() => setShowCalendar(!showCalendar)}
                                placeholder="Select date" 
                                className="w-full bg-white border border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all cursor-pointer pr-10"
                              />
                              <CalendarIcon className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            </div>

                            {/* Popup Calendar Dropdown */}
                            {showCalendar && (
                              <div className="absolute top-full left-0 z-50 mt-1 shadow-lg">
                                <CalendarPicker 
                                  selectedDate={selectedDate} 
                                  onSelectDate={d => {
                                    setSelectedDate(d);
                                    setShowCalendar(false);
                                  }} 
                                  isDateBooked={isDateBooked} 
                                />
                              </div>
                            )}
                          </div>

                          {/* Start Time */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Start Time *</label>
                            <div className="relative">
                              <select
                                value={startTime}
                                onChange={e => setStartTime(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none transition-all appearance-none cursor-pointer"
                              >
                                {TWENTY_FOUR_HOURS.map(time => (
                                  <option key={time} value={time} className="bg-white text-slate-800">{time}</option>
                                ))}
                              </select>
                              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                                <Clock className="w-4 h-4" />
                              </div>
                            </div>
                          </div>

                          {/* Number of Hours */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Number of Hours *</label>
                            <div className="relative">
                              <select
                                value={durationHours}
                                onChange={e => setDurationHours(Number(e.target.value))}
                                className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none transition-all appearance-none cursor-pointer"
                              >
                                {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(hours => (
                                  <option key={hours} value={hours} className="bg-white text-slate-800">{hours} Hours</option>
                                ))}
                              </select>
                              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                                <ChevronDown className="w-4 h-4" />
                              </div>
                            </div>
                          </div>

                          {/* Event Type */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Event Type *</label>
                            <div className="relative">
                              <select
                                value={eventType}
                                onChange={e => {
                                  const newType = e.target.value;
                                  setEventType(newType);
                                  // Auto-adjust package selection if changing to Wedding
                                  if (newType === 'Wedding' && selectedPackage && selectedPackage.id !== 'digital-booth' && selectedPackage.id !== 'premium-booth') {
                                    const defaultPkg = packages.find(p => p.id === 'premium-booth') || packages.find(p => p.id === 'digital-booth');
                                    if (defaultPkg) setSelectedPackage(defaultPkg);
                                  }
                                }}
                                className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none transition-all appearance-none cursor-pointer"
                              >
                                <option value="Wedding" className="bg-white text-slate-800">Wedding Celebration</option>
                                <option value="Corporate" className="bg-white text-slate-800">Corporate Event</option>
                                <option value="Party" className="bg-white text-slate-800">Party / Social</option>
                                <option value="Other" className="bg-white text-slate-800">Other Occasion</option>
                              </select>
                              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                                <ChevronDown className="w-4 h-4" />
                              </div>
                            </div>
                          </div>

                          {/* Event Location (Venue name) */}
                          <div className="flex flex-col gap-1 col-span-1 md:col-span-2">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Event Location *</label>
                            <input 
                              type="text" 
                              value={venueName} 
                              onChange={e => setVenueName(e.target.value)}
                              placeholder="Venue name" 
                              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
                            />
                          </div>

                          {/* Landmark / Street Address */}
                          <div className="flex flex-col gap-1 col-span-1 md:col-span-3 relative">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Landmark / Street Address *</label>
                            <input 
                              type="text" 
                              value={venueStreet} 
                              onChange={e => setVenueStreet(e.target.value)}
                              onBlur={handleStreetBlur}
                              placeholder="e.g. 123 Main St or Landmark" 
                              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
                            />
                            {showAddressSuggestions && addressSuggestions.length > 0 && (
                              <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto overflow-x-hidden">
                                {addressSuggestions.map((s, idx) => {
                                  const label = s.display_name;
                                  return (
                                    <button
                                      key={s.place_id || idx}
                                      type="button"
                                      onClick={() => selectAddressSuggestion(s)}
                                      className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 border-b border-slate-100 last:border-0 cursor-pointer block truncate"
                                    >
                                      {label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Zip Code */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <div className="flex justify-between items-center">
                              <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Zip Code *</label>
                              <button 
                                type="button"
                                onClick={() => setShowCoverageList(!showCoverageList)}
                                className="text-[10px] font-bold text-blue-500 hover:text-blue-600 uppercase tracking-wider transition-colors cursor-pointer focus:outline-none"
                              >
                                {showCoverageList ? "Hide" : "Covered ZIPs"}
                              </button>
                            </div>
                            <input 
                              type="text" 
                              value={venueZip} 
                              onChange={e => setVenueZip(e.target.value)}
                              placeholder="20171" 
                              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
                            />
                          </div>

                          {/* City */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">City *</label>
                            <input 
                              type="text" 
                              value={venueCity} 
                              onChange={e => setVenueCity(e.target.value)}
                              placeholder="McLean" 
                              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
                            />
                          </div>

                          {/* State */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">State *</label>
                            <div className="relative">
                              <select
                                value={venueState}
                                onChange={e => setVenueState(e.target.value)}
                                className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none transition-all appearance-none cursor-pointer"
                              >
                                <option value="" className="bg-white text-slate-400">Select State</option>
                                {STATE_CODES.map(code => (
                                  <option key={code} value={code} className="bg-white text-slate-800">{code}</option>
                                ))}
                              </select>
                              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                                <ChevronDown className="w-4 h-4" />
                              </div>
                            </div>
                          </div>

                          {/* Contact Name */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Contact Name *</label>
                            <input 
                              type="text" 
                              value={contactName} 
                              onChange={e => handleContactNameChange(e.target.value)}
                              placeholder="Your full name" 
                              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
                            />
                          </div>

                          {/* Email Address */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Email Address *</label>
                            <input 
                              type="email" 
                              value={customerEmail} 
                              onChange={e => setCustomerEmail(e.target.value)}
                              placeholder="youremail@example.com" 
                              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
                            />
                          </div>

                          {/* Phone Number */}
                          <div className="flex flex-col gap-1 col-span-1">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Phone Number *</label>
                            <input 
                              type="tel" 
                              value={customerPhone} 
                              onChange={e => setCustomerPhone(e.target.value)}
                              placeholder="(201) 555-0123" 
                              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all"
                            />
                          </div>

                          {showCoverageList && (
                            <div className="bg-white border border-slate-200 rounded-xl p-2.5 text-[10px] text-slate-500 mt-0.5 mb-0.5 flex flex-col gap-1.5 transition-all col-span-1 md:col-span-3 shadow-sm">
                              <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px] text-blue-600 flex items-center gap-1">
                                <span>📍</span> Supported DMV Area Service Zones & ZIP Codes
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-bold text-slate-800 uppercase text-[9.5px] tracking-wider text-indigo-600">Virginia (VA)</span>
                                  <span className="text-[10px] font-bold text-slate-700">ZIP: 201xx, 220xx–223xx</span>
                                  <span className="text-[10px] text-slate-500 leading-tight">Arlington, Alexandria, McLean, Herndon, Reston, Vienna, Fairfax, Great Falls, Tyson's</span>
                                </div>
                                <div className="flex flex-col gap-0.5 border-t sm:border-t-0 sm:border-l border-slate-200/60 pt-1.5 sm:pt-0 sm:pl-2.5">
                                  <span className="font-bold text-slate-800 uppercase text-[9.5px] tracking-wider text-indigo-600">Maryland (MD)</span>
                                  <span className="text-[10px] font-bold text-slate-700">ZIP: 207xx–209xx</span>
                                  <span className="text-[10px] text-slate-500 leading-tight">Bethesda, Silver Spring, Rockville, Potomac, Chevy Chase, Gaithersburg, National Harbor</span>
                                </div>
                                <div className="flex flex-col gap-0.5 border-t sm:border-t-0 sm:border-l border-slate-200/60 pt-1.5 sm:pt-0 sm:pl-2.5">
                                  <span className="font-bold text-slate-800 uppercase text-[9.5px] tracking-wider text-indigo-600">Washington DC</span>
                                  <span className="text-[10px] font-bold text-slate-700">ZIP: 200xx, 202xx–205xx</span>
                                  <span className="text-[10px] text-slate-500 leading-tight">Dupont Circle, Georgetown, Capitol Hill, Adams Morgan, Navy Yard, West End</span>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Zip validation feedback inside step */}
                          {venueZip && !isValidCoverageZip(venueZip) && (
                            <p className="text-[9.5px] text-red-600 font-semibold mt-0.5 col-span-1 md:col-span-3">
                              Outside of coverage zone (VA, MD, & DC). Please check the ZIP code.
                            </p>
                          )}
                          {venueZip && isValidCoverageZip(venueZip) && (
                            <p className="text-[9.5px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1 col-span-1 md:col-span-3">
                              <span>✓</span> Valid address within our DMV service area (ZIP: {venueZip})
                            </p>
                          )}

                          {/* Additional Notes */}
                          <div className="flex flex-col gap-1 col-span-1 md:col-span-3">
                            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Additional Notes</label>
                            <textarea 
                              value={additionalNotes} 
                              onChange={e => setAdditionalNotes(e.target.value)}
                              placeholder="Any special requests or additional information..." 
                              className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 rounded-xl px-3.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all h-10 min-h-[40px]"
                            />
                          </div>
                          
                        </div>
                      </div>

                      {/* Locked Bottom Action Row */}
                      <div className="flex justify-between items-center gap-4 mt-2 pt-2 border-t border-slate-200/60 shrink-0">
                        <span className="text-[9px] text-amber-700/70 italic font-mono font-bold leading-none">
                          * Minimum reservation is 3 hours
                        </span>
                        <button 
                          onClick={handleNextStep} 
                          className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_4px_15px_rgba(37,99,235,0.3)] flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Next: Choose Package</span>
                          <span>&rarr;</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: CHOOSE PACKAGE */}
                  {step === 2 && (
                    <div className="flex flex-col justify-between flex-grow">
                      <div className="flex items-center gap-3 shrink-0 mb-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                          <Layers className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col text-left">
                          <h3 className="text-base font-black uppercase tracking-wider text-slate-900 font-display leading-tight">Choose Package</h3>
                          <p className="text-[10px] text-slate-500">Select the activation booth for your event.</p>
                        </div>
                      </div>

                      {/* Grid cards wrapper */}
                      <div className="my-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {packages
                            .filter(pkg => eventType !== 'Wedding' || pkg.id === 'digital-booth' || pkg.id === 'premium-booth')
                            .map((pkg) => (
                              <div 
                                key={pkg.id} 
                                onClick={() => setSelectedPackage(pkg)}
                              className={`p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 h-full bg-white shadow-sm hover:shadow-md ${
                                selectedPackage?.id === pkg.id 
                                  ? 'border-blue-500 ring-2 ring-blue-500/10' 
                                  : 'border-slate-200/60 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex flex-col gap-1.5">
                                <div className="w-full h-[68px] rounded-lg bg-slate-50 overflow-hidden border border-slate-200/60 shrink-0">
                                  <img src={pkg.id === '360-booth' ? '/360-booth-packages.png' : pkg.image} alt={pkg.name} className="w-full h-full object-cover animate-pulse-slow" />
                                </div>
                                <div>
                                  <div className="flex justify-between items-start gap-1.5 mb-0.5">
                                    <h4 className="font-bold text-slate-800 text-xs font-display uppercase tracking-wider leading-tight">
                                      {pkg.name}
                                    </h4>
                                    <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                      selectedPackage?.id === pkg.id 
                                        ? 'border-blue-500 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white' 
                                        : 'border-slate-200 bg-slate-50'
                                    }`}>
                                      {selectedPackage?.id === pkg.id && <Check className="w-2.5 h-2.5" />}
                                    </span>
                                  </div>
                                  <p className="text-slate-500 text-[10px] leading-normal line-clamp-2">
                                    {pkg.description || pkg.tagline}
                                  </p>
                                </div>
                              </div>
                              
                              <div className="border-t border-slate-200/60 pt-1.5 mt-auto">
                                <div className="flex justify-between items-baseline mb-0.5">
                                  <span className="text-[9px] text-blue-600 font-black uppercase tracking-wider">FEATURES</span>
                                  <span className="text-xs font-black text-amber-700 font-mono">{formatCurrency(pkg.price)}</span>
                                </div>
                                {pkg.features && pkg.features.length > 0 && (
                                  <ul className="flex flex-col gap-0.5 text-[9.5px] text-slate-500 font-medium leading-tight">
                                    {pkg.features.slice(0, 3).map((feature, i) => (
                                      <li key={i} className="flex items-center gap-1 truncate">
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                                        <span className="truncate">{feature}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Locked Bottom Action Row */}
                      <div className="flex justify-between items-center gap-4 mt-2 pt-2 border-t border-slate-200/60 shrink-0">
                        <button 
                          onClick={handlePrevStep} 
                          className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                        >
                          Back
                        </button>
                        <button 
                          onClick={handleNextStep} 
                          className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_4px_15px_rgba(37,99,235,0.3)] flex items-center gap-1.5 cursor-pointer ml-auto"
                        >
                          <span>Next: Add-ons</span>
                          <span>&rarr;</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: EXPERIENCE UPGRADES */}
                  {step === 3 && (
                    <div className="flex flex-col justify-between flex-grow">
                      <div className="flex items-center gap-3 shrink-0 mb-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col text-left">
                          <h3 className="text-base font-black uppercase tracking-wider text-slate-900 font-display leading-tight">Add-ons</h3>
                          <p className="text-[10px] text-slate-500">Enhance your experience with custom options. Select multiple.</p>
                        </div>
                      </div>

                      {/* Grid upgrades wrapper */}
                      <div className="my-1">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {addons.map((addon) => {
                            const isSelected = selectedAddons.some(a => a.id === addon.id);
                            return (
                              <div
                                key={addon.id}
                                onClick={() => handleToggleAddon(addon)}
                                className={`p-3 rounded-xl border transition-all cursor-pointer flex justify-between items-start gap-2.5 bg-white shadow-sm hover:shadow-md ${
                                  isSelected 
                                    ? 'border-blue-500 ring-2 ring-blue-500/10' 
                                    : 'border-slate-200/60 hover:border-slate-300'
                                }`}
                              >
                                <div className="flex gap-2.5 text-left">
                                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                    isSelected ? 'bg-blue-50 border border-blue-200/40 text-blue-600' : 'bg-slate-50 border border-slate-200/60 text-slate-500'
                                  }`}>
                                    {getAddonIcon(addon.id)}
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-1.5">
                                      <h4 className="font-bold text-slate-800 text-xs font-display uppercase tracking-wide leading-none">{addon.name}</h4>
                                      <span className="text-[9px] px-1 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500 font-bold uppercase tracking-wider leading-none">
                                        {getAddonCategory(addon.id)}
                                      </span>
                                    </div>
                                    <p className="text-slate-500 text-[11px] leading-relaxed max-w-xs">{addon.description}</p>
                                  </div>
                                </div>
                                <div className="flex flex-col items-end gap-1.5 shrink-0">
                                  <span className="text-amber-700 font-bold text-xs font-mono">+{formatCurrency(addon.price)}</span>
                                  <span className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                                    isSelected 
                                      ? 'border-blue-500 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white' 
                                      : 'border-slate-200 bg-slate-50'
                                  }`}>
                                    {isSelected && <Check className="w-2.5 h-2.5" />}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Locked Bottom Action Row */}
                      <div className="flex justify-between items-center gap-4 mt-2 pt-2 border-t border-slate-200/60 shrink-0">
                        <button 
                          onClick={handlePrevStep} 
                          className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                        >
                          Back
                        </button>
                        <button 
                          onClick={handleNextStep} 
                          className="px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] font-black uppercase tracking-widest rounded-xl transition-all shadow-[0_4px_15px_rgba(37,99,235,0.3)] flex items-center gap-1.5 cursor-pointer ml-auto"
                        >
                          <span>Next: Review & Confirm</span>
                          <span>&rarr;</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: REVIEW & CONFIRM */}
                  {step === 4 && (
                    <div className="flex flex-col justify-between flex-grow">
                      <div className="flex items-center gap-3 shrink-0 mb-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                          <UserCheck className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col text-left">
                          <h3 className="text-base font-black uppercase tracking-wider text-slate-900 font-display leading-tight">Review & Confirm</h3>
                          <p className="text-[10px] text-slate-500">Review details and sign the rental agreement.</p>
                        </div>
                      </div>

                      {/* Wrapper for table invoice and terms contract */}
                      <div className="my-1 flex flex-col gap-3">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                                <th className="py-1 pr-2 font-bold">Description</th>
                                <th className="py-1 px-2 text-center font-bold">Quantity</th>
                                <th className="py-1 px-2 text-right font-bold">Unit Price</th>
                                <th className="py-1 pl-2 text-right font-bold">Amount</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/60 text-slate-800 font-medium">
                              {/* Selected Package */}
                              <tr>
                                <td className="py-2 pr-2">
                                  <div className="flex items-center gap-1 font-bold text-slate-850 text-xs">
                                    <span>{selectedPackage?.name} ({durationHours} hours)</span>
                                    <button 
                                      type="button" 
                                      onClick={() => setStep(2)} 
                                      className="text-slate-400 hover:text-red-500 text-base font-bold ml-1 transition-colors cursor-pointer leading-none"
                                      title="Edit package selection"
                                    >
                                      ×
                                    </button>
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed font-sans">
                                    {formatDateDisplay(selectedDate)}<br />
                                    {startTime} to {endTime}
                                  </div>
                                </td>
                                <td className="py-2 px-2 text-center font-bold text-xs">1</td>
                                <td className="py-2 px-2 text-right text-slate-500 font-mono">{formatCurrency(basePrice + extraHoursPrice)}</td>
                                <td className="py-2 pl-2 text-right font-bold text-xs font-mono">
                                  {formatCurrency(basePrice + extraHoursPrice)}
                                </td>
                              </tr>
                              
                              {/* Selected Upgrades */}
                              {selectedAddons.map((addon) => (
                                <tr key={addon.id}>
                                  <td className="py-2 pr-2">
                                    <div className="flex items-center gap-1 font-bold text-slate-850 text-xs">
                                      <span>{addon.name}</span>
                                      <button 
                                        type="button" 
                                        onClick={() => handleToggleAddon(addon)} 
                                        className="text-slate-400 hover:text-red-500 text-base font-bold ml-1 transition-colors cursor-pointer leading-none"
                                        title="Remove upgrade option"
                                      >
                                        ×
                                      </button>
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed font-sans">{addon.description}</div>
                                  </td>
                                  <td className="py-2 px-2 text-center font-bold text-xs">1</td>
                                  <td className="py-2 px-2 text-right text-slate-500 font-mono">{formatCurrency(addon.price)}</td>
                                  <td className="py-2 pl-2 text-right font-bold text-xs font-mono">{formatCurrency(addon.price)}</td>
                                </tr>
                              ))}

                              {/* Ledger summary */}
                              <tr className="border-t border-slate-200">
                                <td colSpan={2} className="py-1"></td>
                                <td className="py-1 text-right text-slate-500 font-bold uppercase text-[10px] tracking-wider">Subtotal</td>
                                <td className="py-1 pl-2 text-right font-bold text-xs font-mono">{formatCurrency(subtotal)}</td>
                              </tr>
                              
                              {discountVal > 0 && (
                                <tr>
                                  <td colSpan={2} className="py-1"></td>
                                  <td className="py-1 text-right text-emerald-600 font-bold uppercase text-[10px] tracking-wider">
                                    Discount {appliedPromo ? `(${appliedPromo.code})` : ''}
                                  </td>
                                  <td className="py-1 pl-2 text-right font-bold text-emerald-600 text-xs font-mono">
                                    -{formatCurrency(discountVal)}
                                  </td>
                                </tr>
                              )}

                              {taxAmount > 0 && (
                                <tr>
                                  <td colSpan={2} className="py-1"></td>
                                  <td className="py-1 text-right text-slate-500 font-bold uppercase text-[10px] tracking-wider">Tax ({taxRate.toFixed(2)}%)</td>
                                  <td className="py-1 pl-2 text-right font-bold text-xs font-mono">{formatCurrency(taxAmount)}</td>
                                </tr>
                              )}

                              <tr className="border-t border-slate-200">
                                <td colSpan={2} className="py-1.5"></td>
                                <td className="py-1.5 text-right text-slate-800 font-black uppercase text-xs tracking-wider">Total</td>
                                <td className="py-1.5 pl-2 text-right font-black text-blue-650 text-sm border-b-2 border-double border-blue-500/25 font-mono">
                                  {formatCurrency(totalPrice)}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* Coupon Code Input Block */}
                        <div className="flex flex-col gap-1.5 p-4 rounded-xl bg-white border border-slate-200/60 shadow-sm mt-1 mb-3">
                          <label className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Promo / Coupon Code</label>
                          <div className="flex gap-2">
                            <input 
                              type="text"
                              value={promoCode}
                              onChange={(e) => setPromoCode(e.target.value)}
                              placeholder="Enter coupon code"
                              className="flex-grow bg-slate-50 border border-slate-200 hover:border-slate-350 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none transition-all uppercase"
                            />
                            <button
                              type="button"
                              onClick={handleRedeemPromo}
                              className="px-5 py-2 bg-slate-900 text-white font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-slate-850 active:scale-95 transition-all cursor-pointer"
                            >
                              Apply
                            </button>
                          </div>
                          {appliedPromo && (
                            <div className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1.5">
                              <span>✓ Coupon <span className="font-bold">{appliedPromo.code}</span> applied successfully ({appliedPromo.discountType === 'percentage' ? `${appliedPromo.discountValue}%` : `$${appliedPromo.discountValue}`} off)!</span>
                              <button 
                                type="button" 
                                onClick={() => {
                                  setAppliedPromo(null);
                                  setDiscountApplied(0);
                                  setPromoCode('');
                                }} 
                                className="text-red-500 hover:text-red-750 font-bold ml-1 transition-colors cursor-pointer text-xs"
                              >
                                [Remove]
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Rental agreement text */}
                        <div className="flex flex-col gap-1 mt-1">
                          <div className="border border-slate-200 rounded-xl p-3 bg-white text-[11.5px] text-slate-600 leading-relaxed font-sans shadow-sm">
                            <h4 className="font-bold text-amber-700 uppercase tracking-wider text-[9.5px] mb-1">Rental Agreement</h4>
                            <p className="mb-1.5">
                              Welcome to Apex Snaps Inc. We are delighted to provide you with our photo booth rental services. Please carefully review the following Terms of Service ("Terms") that outline the agreement between you (referred to as "Customer," "Client," "You," or "Your") and Apex Snaps Inc (referred to as "Company," "We," "Us," or "Our") regarding the use of our photo booth rental services. By booking our services, you acknowledge that you have read, understood, and agree to be bound by these Terms.
                            </p>
                            <p className="font-bold text-slate-800 uppercase tracking-wider text-[9.5px] mb-0.5">Rental Period</p>
                            <p className="mb-1.5">
                              The rental period begins at the agreed start time and ends at the agreed end time. Additional charges may apply for extending the rental period beyond the agreed time.
                            </p>
                            <p className="font-bold text-slate-800 uppercase tracking-wider text-[9.5px] mb-0.5">Booking Confirmation</p>
                            <p className="mb-1">
                              No payment is mandatory to place your booking and reservation. A deposit of 50% secures and locks in your date, which will be applied to your final balance. You can receive a full refund of your deposit if you cancel at least 7 days before your event, or you can choose to apply it to a future booking with us. The remaining balance is requested to be paid before the event start time. We reserve the right to cancel or reschedule a booking if unforeseen circumstances arise, in which case a full refund of any payments made will be provided.
                            </p>
                          </div>
                        </div>

                        {/* Signature text field */}
                        <div className="flex flex-col gap-1 mt-1">
                          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                            Type your full name to serve as your electronic signature *
                          </label>
                          <input 
                            type="text" 
                            value={signatureName}
                            onChange={e => setSignatureName(e.target.value)}
                            placeholder="Sign here"
                            className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-1.5 text-blue-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/25 transition-all placeholder-slate-400 shadow-sm"
                            style={{ fontFamily: "'Brush Script MT', 'Great Vibes', 'Pacifico', cursive", fontSize: '1.25rem' }}
                          />
                        </div>

                        {/* Agreement checkbox */}
                        <label className="flex items-center gap-2 mt-1 text-[11px] text-slate-600 cursor-pointer select-none font-medium">
                          <input 
                            type="checkbox" 
                            checked={termsAccepted}
                            onChange={e => setTermsAccepted(e.target.checked)}
                            className="rounded border-slate-200 text-blue-600 focus:ring-blue-500 bg-white h-3.5 w-3.5 cursor-pointer"
                          />
                          <span>I have read and agree to the above Terms and conditions.</span>
                        </label>
                      </div>

                      {/* Locked Bottom Action Row */}
                      <div className="flex justify-between items-center gap-4 mt-2 pt-2 border-t border-slate-200/60 shrink-0">
                        <button 
                          type="button" 
                          onClick={handlePrevStep} 
                          className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                        >
                          Back
                        </button>
                        <button
                          type="button"
                          disabled={!termsAccepted || !signatureName.trim()}
                          onClick={handleSubmitBooking}
                          className="flex-grow py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all duration-300 shadow-[0_0_15px_rgba(37,99,235,0.3)] cursor-pointer disabled:cursor-not-allowed text-center font-black tracking-widest max-w-xs ml-auto"
                        >
                          Sign & Reserve Booking
                        </button>
                      </div>
                    </div>
                  )}

              </div>
            </div>

          </div>
        )}
      </main>
      
      {/* ---------------- FOOTER (Step 5 only) ---------------- */}
      {(step === 5 || confirmedBooking) && (
        <footer className="bg-slate-50 border-t border-slate-200/60 py-4 px-6 md:px-8 relative z-10 mt-auto w-full text-slate-500 text-[11px] select-none shrink-0 text-left">
          <div className="max-w-6xl mx-auto w-full flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <p>© 2026 Apex Snaps Inc. All rights reserved.</p>
            </div>
            <div className="leading-relaxed">
              <p className="font-bold text-slate-800">Apex Snaps Inc.</p>
              <p>2496 Sycamore Lakes CV,</p>
              <p>Herndon VA 20171</p>
            </div>
            <div className="leading-relaxed">
              <p>📞 571-430-5887</p>
              <p>✉ info@apexsnaps.com</p>
            </div>
            <div className="flex gap-4 items-center">
              <span className="font-semibold text-slate-400">Follow Us:</span>
              <a href="https://www.facebook.com/apexsnaps" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 transition-colors duration-300">Facebook</a>
              <a href="https://www.instagram.com/apexsnapsdmv/" target="_blank" rel="noopener noreferrer" className="hover:text-slate-900 transition-colors duration-300">Instagram</a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
