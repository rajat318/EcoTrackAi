import { useState, startTransition } from 'react';
import { Product, EcoStats } from '../types';
import { Award, ShoppingCart, Sparkles, Filter, Leaf, BadgePercent } from 'lucide-react';

interface MarketplaceProps {
  stats: EcoStats;
  onBuyProduct: (productId: string, pointsCost: number) => void;
  purchases: string[];
}

export default function Marketplace({ stats, onBuyProduct, purchases }: MarketplaceProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'reusable' | 'solar' | 'fashion' | 'home'>('all');

  const products: Product[] = [
    {
      id: 'p1',
      name: 'Solid-State Solar Power auxiliary charger',
      brand: 'HelioTech',
      price: 250, // Point cost
      rating: 4.8,
      savingInKg: 42.5,
      image: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=300',
      category: 'solar',
      description: 'Zero external grid demand power transmitter. Fits seamlessly on home tablet devices or phone batteries.'
    },
    {
      id: 'p2',
      name: 'Organic Recyclable Insulated Thermal flask',
      brand: 'HydroEarth',
      price: 150,
      rating: 4.9,
      savingInKg: 18.2,
      image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=300',
      category: 'reusable',
      description: 'Super compressed zero-epoxy steel water flask. Keeps liquids thermal standard up to 24 hours.'
    },
    {
      id: 'p3',
      name: 'Zero-Waste Organic Bamboo Cutlery travel pack',
      brand: 'VerdeBox',
      price: 80,
      rating: 4.7,
      savingInKg: 12.0,
      image: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=300',
      category: 'reusable',
      description: 'Set of fork, spoon, chopsticks and canvas holder crafted from clean high-quality carbon-neutral bamboo.'
    },
    {
      id: 'p4',
      name: 'Organic Hemp commuter rain jacket',
      brand: 'ApparelRoots',
      price: 320,
      rating: 4.6,
      savingInKg: 64.0,
      image: 'https://images.unsplash.com/photo-1544923246-77307dd654cb?w=300',
      category: 'fashion',
      description: 'Manufactured with 80% lower water overhead requirements than cotton, designed with sturdy rainproofing.'
    },
    {
      id: 'p5',
      name: 'Smart standby vampire wall socket switch',
      brand: 'WattStop',
      price: 120,
      rating: 4.8,
      savingInKg: 35.0,
      image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300',
      category: 'home',
      description: 'Built-in auto shutoff sensor that terminates auxiliary stand-by load drainage after 1 hour.'
    },
    {
      id: 'p6',
      name: 'Biodegradable Compost kitchen storage bin',
      brand: 'Verdia',
      price: 100,
      rating: 4.5,
      savingInKg: 28.0,
      image: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=300',
      category: 'home',
      description: 'Airtight carbon filters prevent backyard fruit odor while storing kitchen leftovers before garden soil sweeps.'
    }
  ];

  const filteredProducts = selectedCategory === 'all'
    ? products
    : products.filter(p => p.category === selectedCategory);

  const handleProductPurchase = (p: Product) => {
    if (stats.points < p.price) {
      alert('You need additional EcoPoints! Complete more Daily Missions or Quizzes to earn!');
      return;
    }
    onBuyProduct(p.id, p.price);
  };

  return (
    <div className="space-y-6" id="marketplace-hub">
      
      {/* Top points display tray */}
      <div className="p-5 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white rounded-3xl flex justify-between items-center shadow-lg">
        <div className="flex items-center gap-3">
          <Award className="h-10 w-10 text-amber-100" />
          <div>
            <h2 className="text-lg font-extrabold">Redeem your EcoPoints Balance</h2>
            <p className="text-xs text-amber-100 leading-snug">Trade point balances earned via active sustainable loops for brand discount certificates or organic goods.</p>
          </div>
        </div>
        <div className="bg-black/10 px-4 py-2 border border-white/5 rounded-2xl backdrop-blur-sm text-right">
          <span className="text-[10px] text-amber-200 uppercase font-black">Your Point Ledger</span>
          <p className="text-xl font-black text-amber-300">{stats.points} Pts</p>
        </div>
      </div>

      {/* Filter Categories Horizontal Scroll */}
      <div className="flex border-b border-gray-100 pb-3 gap-2 overflow-x-auto">
        {[
          { id: 'all', label: '☘️ All items' },
          { id: 'solar', label: '☀️ Solar gadgets' },
          { id: 'reusable', label: '🥤 Reusable Products' },
          { id: 'fashion', label: '🧥 Sustainable Apparel' },
          { id: 'home', label: '🏡 Clean Home Items' }
        ].map((cat) => (
          <button
            key={cat.id}
            onClick={() => startTransition(() => setSelectedCategory(cat.id as any))}
            className={`py-1.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center shrink-0 ${
              selectedCategory === cat.id
                ? 'bg-emerald-500 text-white shadow-emerald-100 shadow-md'
                : 'bg-gray-50 text-gray-55 hover:bg-gray-100'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Product Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((p) => {
          const isPurchased = purchases.includes(p.id);
          const pointsRequired = p.price;
          const isAffordable = stats.points >= pointsRequired;

          return (
            <div key={p.id} className="bg-white border border-emerald-50 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between">
              
              <div className="relative">
                <img src={p.image} alt={p.name} className="w-full h-44 object-cover" />
                <span className="absolute top-2.5 right-2.5 bg-black/55 text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full backdrop-blur-sm">
                  ★ {p.rating} star rate
                </span>
                <span className="absolute bottom-2.5 left-2.5 bg-emerald-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded flex items-center gap-1 shadow-sm">
                  <Leaf className="h-3 w-3" />
                  -{p.savingInKg}kg CO2e saved
                </span>
              </div>

              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1">
                  <span className="text-[9px] uppercase font-bold text-gray-400">{p.brand} brand</span>
                  <h4 className="text-xs font-black text-gray-950 leading-tight">{p.name}</h4>
                  <p className="text-[10px] text-gray-500 leading-normal font-semibold">{p.description}</p>
                </div>

                <div className="flex gap-2 items-center justify-between pt-3 border-t border-gray-50">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-gray-405 block">Point Cost</span>
                    <span className="text-xs font-black text-amber-600 block">{pointsRequired} Pts</span>
                  </div>

                  {isPurchased ? (
                    <span className="py-2 px-3 bg-emerald-50/50 border border-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded-xl flex items-center gap-1 uppercase tracking-wider">
                      <BadgePercent className="h-4 w-4 text-emerald-600" />
                      Code Claimed!
                    </span>
                  ) : (
                    <button
                      onClick={() => handleProductPurchase(p)}
                      className={`py-1.5 px-3 rounded-xl text-[10px] font-extrabold uppercase tracking-widest flex items-center gap-1 transition-all ${
                        isAffordable
                          ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-100 shadow-sm'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Redeem Cert
                    </button>
                  )}
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Redeemed item coupon indicators */}
      {purchases.length > 0 && (
        <div className="p-5 bg-gray-50 rounded-3xl border border-gray-150 space-y-3">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4.5 w-4.5 text-amber-500 fill-amber-500" />
            <span className="text-xs font-black uppercase text-gray-850">Your Unlocked Discount Coupons</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {purchases.map((id, index) => {
              const matchedProd = products.find(p => p.id === id);
              if (!matchedProd) return null;
              return (
                <div key={index} className="p-3 bg-white border border-dashed border-gray-200 rounded-2xl flex justify-between items-center">
                  <div>
                    <p className="text-xs font-bold text-gray-900 leading-none">{matchedProd.name}</p>
                    <span className="text-[10px] text-gray-400 font-semibold">{matchedProd.brand} brand cert</span>
                  </div>
                  <span className="font-mono text-xs font-black text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded">
                    ECO-{matchedProd.brand.toUpperCase()}-{(1000 + index)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
