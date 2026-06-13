import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBMwL-87p2TJd9RaD-0SIEkFwxekI_3-So",
  authDomain: "apexsnaptest.firebaseapp.com",
  projectId: "apexsnaptest",
  storageBucket: "apexsnaptest.firebasestorage.app",
  messagingSenderId: "794434840380",
  appId: "1:794434840380:web:29621fca893afffc782039",
  measurementId: "G-YXQ155PPQ7"
};

const initialPackages = [
  {
    id: 'digital-booth',
    name: 'Digital Booth',
    tagline: 'Modern Drop-off & Sleek Digital Sharing',
    description: 'Bespoke digital photo booth activations for weddings, corporate events, and parties. Easy drop-off setup with instant digital sharing.',
    price: 299,
    features: [
      'Setup digital photo booth with lighting',
      'Unlimited sessions',
      'Instant Digital sharing by text, email, airdrop, Instagram',
      'Unlimited GIFF, Boomerang’s',
      'Personal online gallery',
      'Custom designed Photo template',
      '3-hour photo booth session',
      'Backdrop setup or client provided backdrop',
      'Free setup within 30 miles of ZIP Code 20171'
    ],
    image: '/images/party_booth.png',
    isActive: true
  },
  {
    id: 'premium-booth',
    name: 'Premium DSLR Booth',
    tagline: 'Premium Photo Booth with Custom Designed Prints',
    description: 'Studio grade lighting, professional DSLR camera clarity, and customized layouts/templates. Perfect for weddings and corporate branding.',
    price: 599,
    features: [
      'Setup DSLR photo booth with lighting',
      'Unlimited sessions with unlimited prints',
      'Instant Digital sharing by text, email, airdrop, Instagram',
      'Personal online gallery',
      'Custom designed Photo template',
      '3-hour photo booth session',
      'Backdrop setup or client provided backdrop',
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
      'Setup 360 photo booth with lighting',
      'Unlimited sessions',
      'Instant Digital sharing by text, email, airdrop, Instagram',
      'Personal online gallery',
      'Custom designed Photo template',
      '3-hour photo booth session',
      'Professional on-site attendant(s)',
      'Free setup within 30 miles of ZIP Code 20171'
    ],
    image: '/For Subs Riverside.mp4',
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

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function sync() {
  console.log("Starting packages sync...");
  try {
    for (const pkg of initialPackages) {
      const docRef = doc(db, 'packages', pkg.id);
      await setDoc(docRef, pkg);
      console.log(`Synced package: ${pkg.name}`);
    }
    console.log("All packages synced successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Error syncing packages:", error);
    process.exit(1);
  }
}

sync();
