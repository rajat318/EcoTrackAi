import { useState, startTransition } from 'react';
import { CalculatorInput, EmissionBreakdown } from '../types';
import { Leaf, Plane, Home, Shield, Trash2, ShoppingBag, Sparkles, Sliders, Check, Download, AlertTriangle, HelpCircle } from 'lucide-react';

interface CalculatorProps {
  currentInputs: CalculatorInput;
  breakdown: EmissionBreakdown;
  onSaveInput: (inputs: Partial<CalculatorInput>) => void;
  onExportCSV: () => void;
  getIdToken?: () => Promise<string | null>;
}

export default function Calculator({ currentInputs, breakdown, onSaveInput, onExportCSV, getIdToken }: CalculatorProps) {
  const [step, setStep] = useState<'transport' | 'energy' | 'food' | 'lifestyle' | 'waste' | 'results'>('transport');
  const [localInputs, setLocalInputs] = useState<CalculatorInput>({ ...currentInputs });
  const [reportText, setReportText] = useState<string>('');
  const [loadingReport, setLoadingReport] = useState<boolean>(false);

  // Future Forecasting & What-If scenario states
  const [whatIfBike, setWhatIfBike] = useState<number>(0); // additional km/week
  const [whatIfVegetarianDays, setWhatIfVegetarianDays] = useState<number>(0); // days/week
  const [whatIfSolar, setWhatIfSolar] = useState<boolean>(false); // toggle solar
  const [whatIfNoWaste, setWhatIfNoWaste] = useState<boolean>(false); // toggle food waste to none

  // Calculate simulated emission drops based on what-if adjustments
  const bikeSavings = (whatIfBike * 52 * 0.18) / 1000; // replaces car usage
  const vegSavings = whatIfVegetarianDays * ((52 / 7) * 0.3) / 1000; // meat-heavy to vegetarian transition
  const solarSavings = whatIfSolar ? ((localInputs.electricityUsage * 12 * 0.38) / 1000) : 0;
  const wasteSavings = whatIfNoWaste ? (localInputs.foodWaste === 'high' ? 0.4 : 0.2) : 0;
  const totalForecastedReduction = bikeSavings + vegSavings + solarSavings + wasteSavings;
  const simulatedTotal = Math.max(0, parseFloat((breakdown.total - totalForecastedReduction).toFixed(2)));

  const handleFieldChange = (key: keyof CalculatorInput, val: any) => {
    setLocalInputs(prev => ({
      ...prev,
      [key]: val
    }));
  };

  const handleFormSubmit = async () => {
    onSaveInput(localInputs);
    setStep('results');
  };

  const handleGetAIReport = async () => {
    setLoadingReport(true);
    try {
      let token = '';
      if (getIdToken) {
        token = await getIdToken() || '';
      }
      const res = await fetch('/api/calculator/report', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ calculatorInput: localInputs })
      });
      const data = await res.json();
      setReportText(data.report);
    } catch (err) {
      setReportText('### Offline AI Evaluation\nUnable to reach AI server. Please confirm your internet connection and API key setup.');
    } finally {
      setLoadingReport(false);
    }
  };

  const globalBenchmarkAvg = 4.8;
  const percentageComparison = ((breakdown.total / globalBenchmarkAvg) * 100).toFixed(0);
  const isBetterThanAvg = breakdown.total <= globalBenchmarkAvg;

  return (
    <div className="space-y-6" id="calculator-section">
      <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-artistic-border shadow-sm">
        
        {/* Navigation stepper buttons */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 border-b border-artistic-border pb-6 mb-6">
          {[
            { id: 'transport', label: '🚗 Transit', icon: Plane },
            { id: 'energy', label: '🔌 Home Energy', icon: Home },
            { id: 'food', label: '🍎 Food Habits', icon: Shield },
            { id: 'lifestyle', label: '🛍️ Shopping', icon: ShoppingBag },
            { id: 'waste', label: '🗑️ Waste', icon: Trash2 },
            { id: 'results', label: '📊 Outcomes', icon: Sliders },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                if (tab.id === 'results') {
                  onSaveInput(localInputs);
                }
                setStep(tab.id as any);
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                step === tab.id
                  ? 'bg-artistic-green text-white shadow-lg shadow-artistic-green/10'
                  : 'text-artistic-muted bg-artistic-cardbg hover:bg-white border border-artistic-border'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* STEP 1: TRANSPORTATION */}
        {step === 'transport' && (
          <div className="space-y-6" id="step-transport">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-artistic-darkgreen font-serif">Transportation Footprint</h2>
              <p className="text-xs text-artistic-muted">Your commute options represent up to 40% of standard citizens carbon releases.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-artistic-text">
                  <label htmlFor="input-car-usage">Weekly Gasoline Car Usage</label>
                  <span className="text-artistic-green font-bold bg-artistic-cardbg px-2.5 py-1 text-xs border border-artistic-border rounded">{localInputs.carUsage} km / wk</span>
                </div>
                <input
                  type="range"
                  id="input-car-usage"
                  min="0"
                  max="600"
                  step="10"
                  value={localInputs.carUsage}
                  onChange={(e) => handleFieldChange('carUsage', parseInt(e.target.value))}
                  className="w-full accent-artistic-green"
                />
                <span className="text-[10px] text-artistic-muted block text-right">Average driver commutes ~150km weekly</span>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-75 block" htmlFor="input-fuel-type">Fuel/Engine Type</label>
                <select
                  id="input-fuel-type"
                  value={localInputs.carFuelType}
                  onChange={(e) => handleFieldChange('carFuelType', e.target.value)}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                >
                  <option value="gasoline">Standard Gasoline (SUV/Sedan)</option>
                  <option value="diesel">Diesel (High NOx releases)</option>
                  <option value="hybrid">Hybrid Engine (Fuel-Efficient)</option>
                  <option value="electric">Electric eV (Saves up to 75% carbon)</option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-public-transport">Public Transit Commute</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.publicTransport} hrs / wk</span>
                </div>
                <input
                  type="range"
                  id="input-public-transport"
                  min="0"
                  max="40"
                  value={localInputs.publicTransport}
                  onChange={(e) => handleFieldChange('publicTransport', parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-flights-short">Short Flights (Under 3 hrs)</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.flightsShort} flights / yr</span>
                </div>
                <input
                  type="number"
                  id="input-flights-short"
                  min="0"
                  max="20"
                  value={localInputs.flightsShort}
                  onChange={(e) => handleFieldChange('flightsShort', Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full p-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-flights-long">Long Haul Flights (Transoceanic)</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.flightsLong} flights / yr</span>
                </div>
                <input
                  type="number"
                  id="input-flights-long"
                  min="0"
                  max="10"
                  value={localInputs.flightsLong}
                  onChange={(e) => handleFieldChange('flightsLong', Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full p-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                />
              </div>

            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={() => setStep('energy')}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1"
              >
                Next (Home Energy)
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: HOME ENERGY */}
        {step === 'energy' && (
          <div className="space-y-6 pt-6" id="step-energy">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-gray-900">Home Energy Consumption</h2>
              <p className="text-xs text-gray-400">Heating, cooling, solar integration and domestic appliances influence carbon release ratios.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-electricity">Electricity Draw</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.electricityUsage} kWh / mo</span>
                </div>
                <input
                  type="range"
                  id="input-electricity"
                  min="50"
                  max="1000"
                  step="25"
                  value={localInputs.electricityUsage}
                  onChange={(e) => handleFieldChange('electricityUsage', parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-ac-usage">Average Air Conditioner Draw</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.acUsage} hrs / day</span>
                </div>
                <input
                  type="range"
                  id="input-ac-usage"
                  min="0"
                  max="24"
                  value={localInputs.acUsage}
                  onChange={(e) => handleFieldChange('acUsage', parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-2 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 flex items-center justify-between">
                <div>
                  <label className="text-sm font-bold text-emerald-950 block" htmlFor="input-solar">Renewable Solar / Wind utility</label>
                  <span className="text-[10px] text-emerald-700 font-semibold text-left">My residence operates clean self-generated power</span>
                </div>
                <input
                  type="checkbox"
                  id="input-solar"
                  checked={localInputs.renewableEnergy}
                  onChange={(e) => handleFieldChange('renewableEnergy', e.target.checked)}
                  className="w-5 h-5 accent-emerald-500 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-75 block" htmlFor="input-appliance">Utility Appliance Energy Rating</label>
                <select
                  id="input-appliance"
                  value={localInputs.applianceRating}
                  onChange={(e) => handleFieldChange('applianceRating', e.target.value)}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                >
                  <option value="A+++">A+++ (Highly efficient solid-state draw)</option>
                  <option value="A">A Standard Star rating</option>
                  <option value="B">B Minor power leak</option>
                  <option value="C">C Traditional appliance</option>
                  <option value="D">D Energy intensive / Old style</option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-water-consumption">Fresh Water Consumption</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.waterConsumption} L / day</span>
                </div>
                <input
                  type="range"
                  id="input-water-consumption"
                  min="40"
                  max="600"
                  step="10"
                  value={localInputs.waterConsumption}
                  onChange={(e) => handleFieldChange('waterConsumption', parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setStep('transport')} className="px-5 py-2 bg-gray-50 text-gray-75 rounded-xl text-xs font-bold border border-gray-100 hover:bg-gray-100 transition-all">
                Back
              </button>
              <button
                onClick={() => setStep('food')}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1"
              >
                Next (Food & Diet)
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: FOOD HABITS */}
        {step === 'food' && (
          <div className="space-y-6 pt-6" id="step-food">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-gray-900">Food & Diet habits</h2>
              <p className="text-xs text-gray-400">Enter dairy intake preferences and package waste sizes.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-75 block" htmlFor="input-diet">Diet Style Category</label>
                <select
                  id="input-diet"
                  value={localInputs.dietType}
                  onChange={(e) => handleFieldChange('dietType', e.target.value)}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                >
                  <option value="meat-heavy">Heavy Meat Consumer (Beef/Ruminant focused)</option>
                  <option value="omnivore">Omnivore (Standard poultry / fish / meat mixture)</option>
                  <option value="pescatarian">Pescatarian (Fish & veggies only)</option>
                  <option value="vegetarian">Vegetarian (No meat, eggs & dairy ok)</option>
                  <option value="vegan">Vegan (100% Plant-rich style, lowest footprint)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-75 block" htmlFor="input-dairy">Dairy Intake Scale</label>
                <select
                  id="input-dairy"
                  value={localInputs.dairyConsumption}
                  onChange={(e) => handleFieldChange('dairyConsumption', e.target.value)}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                >
                  <option value="high">High Dairy (Frequent milk, cheese, butter)</option>
                  <option value="medium">Medium Dairy intake</option>
                  <option value="low">Low dairy or organic options</option>
                  <option value="none">None (Pure plant dairy subs)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-75 block" htmlFor="input-food-waste">Food Wasted on average</label>
                <select
                  id="input-food-waste"
                  value={localInputs.foodWaste}
                  onChange={(e) => handleFieldChange('foodWaste', e.target.value)}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                >
                  <option value="high">High (Discard leftovers, high expiry spoil rate)</option>
                  <option value="medium">Medium food spillages</option>
                  <option value="low">Minimal food throwaways</option>
                  <option value="none">Zero food waste (We freeze and finish all!)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-75 block" htmlFor="input-packaged">Plastic Packaged Food purchases</label>
                <select
                  id="input-packaged"
                  value={localInputs.packagedFood}
                  onChange={(e) => handleFieldChange('packagedFood', e.target.value)}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                >
                  <option value="always">Always prepackaged items (High plastic footprint)</option>
                  <option value="often">Often packaged goods</option>
                  <option value="rarely">Rarely buy packaged items (prefer open bulk bags)</option>
                  <option value="never">Never prepackaged (Loose organic farms buy pattern)</option>
                </select>
              </div>

            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setStep('energy')} className="px-5 py-2 bg-gray-50 text-gray-75 rounded-xl text-xs font-bold border border-gray-100 hover:bg-gray-100 transition-all">
                Back
              </button>
              <button
                onClick={() => setStep('lifestyle')}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1"
              >
                Next (Shopping)
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: LIFESTYLE & SHOPPING */}
        {step === 'lifestyle' && (
          <div className="space-y-6 pt-6" id="step-lifestyle">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-gray-900">Lifestyle & Shopping</h2>
              <p className="text-xs text-gray-400">Packaging delivery, apparel and electronic lifetimes have high manufacturer overhead emissions.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-online-shopping">Online Orders Delivered</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.onlineShopping} orders / mo</span>
                </div>
                <input
                  type="range"
                  id="input-online-shopping"
                  min="0"
                  max="20"
                  value={localInputs.onlineShopping}
                  onChange={(e) => handleFieldChange('onlineShopping', parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-clothing">New Clothing Purchased</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.clothingPurchases} items / mo</span>
                </div>
                <input
                  type="range"
                  id="input-clothing"
                  min="0"
                  max="15"
                  value={localInputs.clothingPurchases}
                  onChange={(e) => handleFieldChange('clothingPurchases', parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-electronics">New Electronic Gadget Buys</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.electronicDevices} items / yr</span>
                </div>
                <input
                  type="number"
                  id="input-electronics"
                  min="0"
                  max="10"
                  value={localInputs.electronicDevices}
                  onChange={(e) => handleFieldChange('electronicDevices', Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full p-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-75 block" htmlFor="input-plastic">Private Single-use Plastic usage</label>
                <select
                  id="input-plastic"
                  value={localInputs.plasticUsage}
                  onChange={(e) => handleFieldChange('plasticUsage', e.target.value)}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                >
                  <option value="minimal">Minimal (Zero plastic straws, rely on steel straws)</option>
                  <option value="moderate">Moderate single plastic footprint</option>
                  <option value="excessive">Excessive (Frequent plastic packaging drinks)</option>
                </select>
              </div>

            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setStep('food')} className="px-5 py-2 bg-gray-50 text-gray-75 rounded-xl text-xs font-bold border border-gray-100 hover:bg-gray-100 transition-all">
                Back
              </button>
              <button
                onClick={() => setStep('waste')}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1"
              >
                Next (Waste Cycles)
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: WASTE CYCLES */}
        {step === 'waste' && (
          <div className="space-y-6 pt-6" id="step-waste">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-gray-900">Waste Management</h2>
              <p className="text-xs text-gray-400">Separating recycle streams and composting home organic residues reduces landfill methane leaks.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-75">
                  <label htmlFor="input-garbage-bags">Non-recyclable Trash Bags</label>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">{localInputs.garbageBags} bags / wk</span>
                </div>
                <input
                  type="range"
                  id="input-garbage-bags"
                  min="0"
                  max="12"
                  value={localInputs.garbageBags}
                  onChange={(e) => handleFieldChange('garbageBags', parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-75 block" htmlFor="input-recycling">Daily Recycling Habits</label>
                <select
                  id="input-recycling"
                  value={localInputs.recyclingHabits}
                  onChange={(e) => handleFieldChange('recyclingHabits', e.target.value)}
                  className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-700 focus:outline-emerald-500"
                >
                  <option value="always">Always (Separate bottle cards, plastic caps, steel cans)</option>
                  <option value="sometimes">Sometimes recycle</option>
                  <option value="never">Never recycling (Everything goes to standard trash bin)</option>
                </select>
              </div>

              <div className="space-y-2 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 flex items-center justify-between">
                <div>
                  <label className="text-sm font-bold text-emerald-950 block" htmlFor="input-compost-chk">Home Soil Composting Active</label>
                  <span className="text-[10px] text-emerald-700 font-semibold block text-left">We compost fruit peels and onion leftovers</span>
                </div>
                <input
                  type="checkbox"
                  id="input-compost-chk"
                  checked={localInputs.composting}
                  onChange={(e) => handleFieldChange('composting', e.target.checked)}
                  className="w-5 h-5 accent-emerald-500 cursor-pointer"
                />
              </div>

            </div>

            <div className="flex justify-between pt-4">
              <button onClick={() => setStep('lifestyle')} className="px-5 py-2 bg-gray-50 text-gray-75 rounded-xl text-xs font-bold border border-gray-100 hover:bg-gray-100 transition-all">
                Back
              </button>
              <button
                onClick={handleFormSubmit}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
              >
                Calculate Emissions Total
                <Sliders className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: OUTCOMES & AI REPORT */}
        {step === 'results' && (
          <div className="space-y-6 pt-6" id="evaluation-outcomes">
            
            {/* Visual Header Gauge */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-3xl border border-emerald-100 flex flex-col justify-between">
                <div className="space-y-1">
                  <span className="text-xs text-emerald-800 font-bold uppercase tracking-wider">Your Personal Evaluation</span>
                  <h3 className="text-3xl font-black text-emerald-950">{breakdown.total} <span className="text-sm font-semibold">Tons/Yr</span></h3>
                  <p className="text-[11px] text-emerald-700 font-medium">Metric Tons CO2e computed annually.</p>
                </div>

                <div className="pt-4 border-t border-emerald-100/55">
                  <span className="text-[10px] uppercase font-extrabold text-emerald-800">Impact Level</span>
                  <span className={`block text-xs font-black p-1.5 rounded mt-1 text-center ${
                    breakdown.total <= 3.5 ? 'bg-emerald-500 text-white' : breakdown.total <= 7.5 ? 'bg-amber-500 text-white' : 'bg-rose-500 text-white'
                  }`}>
                    {breakdown.total <= 3.5 ? 'LOW ENVIRONMENTAL FOOTPRINT' : breakdown.total <= 7.5 ? 'MODERATE CO2 FOOTPRINT' : 'CRITICAL OVER-TARGET FOOTPRINT'}
                  </span>
                </div>
              </div>

              <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100 flex flex-col justify-between">
                <div className="space-y-1">
                  <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">Average Regional Index</span>
                  <h3 className="text-3xl font-black text-gray-800">{globalBenchmarkAvg} <span className="text-sm font-semibold">Tons/Yr</span></h3>
                  <p className="text-[11px] text-gray-500 font-medium">Standard threshold targets for sustainability development.</p>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <span className="text-[10px] uppercase font-bold text-gray-500">Regional Comparison</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    {isBetterThanAvg ? (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">✓ OVER {percentageComparison}% cleaner</span>
                    ) : (
                      <span className="text-xs font-bold text-rose-700 bg-rose-150 px-2 py-0.5 rounded">⚠ OVER {percentageComparison}% higher</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-emerald-900 text-white p-6 rounded-3xl flex flex-col justify-between shadow-lg relative overflow-hidden">
                <div className="absolute right-0 bottom-0 w-32 h-32 bg-emerald-850 rounded-full translate-x-12 translate-y-12 blur-md" />
                <div className="relative space-y-1">
                  <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-wider">Reports & Sharing</span>
                  <h4 className="text-sm font-extrabold leading-tight">Advanced downloadable metrics ready</h4>
                  <p className="text-[11px] text-emerald-100">Export as standards compliant CSV formats instantly.</p>
                </div>

                <div className="relative flex gap-2 mt-4 pt-4 border-t border-emerald-800">
                  <button
                    onClick={onExportCSV}
                    className="flex-1 py-2 bg-white text-emerald-900 rounded-xl text-xs font-bold hover:bg-emerald-50 transition-all flex items-center justify-center gap-1"
                  >
                    <Download className="h-4 w-4" />
                    Download CSV
                  </button>
                </div>
              </div>

            </div>

            {/* Category Bars Visualizer */}
            <div className="p-6 bg-white border border-emerald-50 rounded-3xl">
              <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-widest mb-4">Carbon Category Percent Share</h3>
              <div className="space-y-4">
                {[
                  { name: 'Transportation', value: breakdown.transportation, color: 'bg-emerald-500' },
                  { name: 'Home Energy', value: breakdown.homeEnergy, color: 'bg-violet-500' },
                  { name: 'Food habits', value: breakdown.food, color: 'bg-amber-500' },
                  { name: 'Shopping & Style', value: breakdown.lifestyle, color: 'bg-sky-500' },
                  { name: 'Waste separation', value: breakdown.waste, color: 'bg-rose-500' },
                ].map((item, i) => {
                  const sharePct = breakdown.total > 0 ? (item.value / breakdown.total) * 100 : 0;
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-gray-700">
                        <span>{item.name}</span>
                        <span>{item.value} t CO2e ({sharePct.toFixed(0)}%)</span>
                      </div>
                      <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color} rounded-full transition-all duration-500`} style={{ width: `${sharePct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ADVANCED FORECASTING & "WHAT-IF" SCENARIOS */}
            <div className="p-6 bg-emerald-50/50 border border-emerald-100 rounded-3xl">
              <div className="flex items-center gap-2 mb-2">
                <Sliders className="h-5 w-5 text-emerald-600" />
                <h3 className="text-md font-bold text-emerald-950">AI "What-If" Life Simulation</h3>
              </div>
              <p className="text-xs text-emerald-800 mb-6">See how direct actionable transitions affect your future annual baseline carbon forecast instantly!</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold text-emerald-950">
                    <label htmlFor="whatif-bike">Add Active Commuter Cycling</label>
                    <span>+{whatIfBike} km / week</span>
                  </div>
                  <input
                    type="range"
                    id="whatif-bike"
                    min="0"
                    max="100"
                    step="5"
                    value={whatIfBike}
                    onChange={(e) => startTransition(() => setWhatIfBike(parseInt(e.target.value)))}
                    className="w-full h-1.5 bg-emerald-200 accent-emerald-600 rounded-lg cursor-pointer"
                  />
                  <span className="text-[10px] text-emerald-700 block">Offsets combustion gasoline travel</span>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold text-emerald-950">
                    <label htmlFor="whatif-veg">Meat-Free Vegetarian Days</label>
                    <span>{whatIfVegetarianDays} days / week</span>
                  </div>
                  <input
                    type="range"
                    id="whatif-veg"
                    min="0"
                    max="7"
                    value={whatIfVegetarianDays}
                    onChange={(e) => startTransition(() => setWhatIfVegetarianDays(parseInt(e.target.value)))}
                    className="w-full h-1.5 bg-emerald-200 accent-emerald-600 rounded-lg cursor-pointer"
                  />
                  <span className="text-[10px] text-emerald-700 block">Triggers immediate enteric methane drop</span>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white border border-emerald-100 rounded-xl">
                  <div>
                    <label className="text-xs font-bold text-emerald-950 block" htmlFor="whatif-solar-chk">Simulate Residential Solar Panels</label>
                    <span className="text-[9px] text-emerald-700 font-semibold block">Diverts 100% grid utility demand</span>
                  </div>
                  <input
                    type="checkbox"
                    id="whatif-solar-chk"
                    checked={whatIfSolar}
                    onChange={(e) => startTransition(() => setWhatIfSolar(e.target.checked))}
                    className="w-4.5 h-4.5 accent-emerald-600 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-3.5 bg-white border border-emerald-100 rounded-xl">
                  <div>
                    <label className="text-xs font-bold text-emerald-950 block" htmlFor="whatif-waste-chk">Eliminate Household Food Waste</label>
                    <span className="text-[9px] text-emerald-700 font-semibold block">Zero landfills organic spoilage</span>
                  </div>
                  <input
                    type="checkbox"
                    id="whatif-waste-chk"
                    checked={whatIfNoWaste}
                    onChange={(e) => startTransition(() => setWhatIfNoWaste(e.target.checked))}
                    className="w-4.5 h-4.5 accent-emerald-600 cursor-pointer"
                  />
                </div>

              </div>

              {/* Dynamic simulated counter panel */}
              <div className="p-4 bg-emerald-900 text-white rounded-2xl mt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase text-emerald-300">Predictive Simulation Results</p>
                  <p className="text-lg font-extrabold mt-1">If you enact these changes, emissions fall to:</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs line-through text-emerald-300">{breakdown.total} Tons</p>
                    <p className="text-2xl font-black text-amber-300">{simulatedTotal} Tons/Yr</p>
                  </div>
                  <span className="text-xs px-2 py-1 bg-emerald-800 text-emerald-100 font-black rounded-lg border border-emerald-700">
                    -{((totalForecastedReduction)).toFixed(1)} t CO2e Saved ({(breakdown.total > 0 ? (totalForecastedReduction / breakdown.total) * 100 : 0).toFixed(0)}%)
                  </span>
                </div>
              </div>
            </div>

            {/* DECISION REPORT INTEL (EcoBot AI) */}
            <div className="p-6 bg-gray-50 rounded-3xl border border-gray-150 space-y-4">
              <div className="flex justify-between items-center flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-emerald-600" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-gray-900">Personalized AI Evaluation Summary</h3>
                </div>
                <button
                  onClick={handleGetAIReport}
                  disabled={loadingReport}
                  className="py-2 px-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                >
                  {loadingReport ? 'Querying Gemini AI...' : 'Generate New AI Roadmap'}
                </button>
              </div>

              {reportText ? (
                <div className="p-4 bg-white rounded-2xl border border-gray-200 text-xs text-gray-700 space-y-2 leading-relaxed">
                  <p className="whitespace-pre-line">{reportText}</p>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-gray-400 bg-white/55 border border-dashed border-gray-200 rounded-2xl">
                  Click the button above to have Gemini model draft a personalized, high-impact domestic carbon reduction strategy.
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
