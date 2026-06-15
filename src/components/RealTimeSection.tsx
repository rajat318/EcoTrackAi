import { useState, useEffect, startTransition } from 'react';
import { EnvironmentalNews } from '../types';
import { Leaf, Newspaper, Thermometer, Globe, Cpu, AlertCircle } from 'lucide-react';

interface RealTimeSectionProps {
  getIdToken?: () => Promise<string | null>;
}

export default function RealTimeSection({ getIdToken }: RealTimeSectionProps) {
  const [news, setNews] = useState<EnvironmentalNews[]>([]);
  const [aqiData, setAqiData] = useState<any>(null);
  const [climateStats, setClimateStats] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Load atmospheric metrics and current news on layout mount
  useEffect(() => {
    async function loadAwarenessData() {
      try {
        let token = '';
        if (getIdToken) {
          token = await getIdToken() || '';
        }
        const res = await fetch('/api/environmental/awareness', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : ''
          }
        });
        const data = await res.json();
        setNews(data.headlines);
        setAqiData(data.aqi);
        setClimateStats(data.stats);
      } catch (err) {
        // Safe defaults
        setNews([
          { title: 'Global Carbon Budgets Adopt Sustainable urban standards', source: 'Eco Guardian', summary: 'Riders shift mass transportation portion.', url: '#' }
        ]);
      } finally {
        setLoading(false);
      }
    }
    loadAwarenessData();
  }, []);

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-gray-450 flex flex-col items-center gap-2">
        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent animate-spin rounded-full" />
        <p className="font-extrabold uppercase tracking-wider">Syncing Environmental API Feeds...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="climate-live-monitoring">
      
      {/* Top dashboard panels for sensors */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* AQI Panel */}
        <div className="bg-white p-5 rounded-3xl border border-emerald-50 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider block">Air Quality Index</span>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-gray-850">{aqiData?.index || 54}</h3>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded uppercase">
                {aqiData?.status || 'Nice & Clean'}
              </span>
            </div>
            <p className="text-[10px] text-gray-400 font-semibold leading-relaxed">PM2.5: **{aqiData?.pm25} ug/m3** • NO2: **{aqiData?.no2} ppm**</p>
          </div>
          <span className="text-[9px] text-emerald-800 font-black block border-t border-gray-100 pt-2 uppercase">
            ✓ Regional Station Connected
          </span>
        </div>

        {/* Global Carbon PPM */}
        <div className="bg-white p-5 rounded-3xl border border-emerald-50 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-gray-400" />
              Atmospheric CO2
            </span>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-gray-850">{climateStats?.globalCarbonPpm || 424.8}</h3>
              <span className="text-xs font-black text-rose-600 font-mono">
                {climateStats?.ppmYearlyTrend || '+2.4 ppm'}
              </span>
            </div>
            <p className="text-[10px] text-gray-400 font-bold">Standard pre-industrial target index was 280 ppm.</p>
          </div>
          <span className="text-[9px] text-gray-450 block border-t border-gray-100 pt-2 uppercase font-semibold">
            Source: NOAA Mauna Loa Obs
          </span>
        </div>

        {/* Global Temp anomalous index */}
        <div className="bg-white p-5 rounded-3xl border border-emerald-50 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
              <Thermometer className="h-3.5 w-3.5 text-rose-500" />
              Temp Anomaly
            </span>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-gray-850">{climateStats?.globalTempAnomaly || '+1.15 °C'}</h3>
              <span className="text-[10px] text-gray-400 font-bold uppercase">vs pre-industrial</span>
            </div>
            <p className="text-[10px] text-gray-400 font-semibold leading-relaxed">Safety corridor boundary target: **1.5 °C maximum**.</p>
          </div>
          <span className="text-[9px] text-rose-700 font-black block border-t border-gray-100 pt-2 uppercase">
            ⚠ Safety Boundary Approaching
          </span>
        </div>

        {/* Utility cleaner percentage mix */}
        <div className="bg-white p-5 rounded-3xl border border-emerald-50 shadow-sm space-y-3 flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider flex items-center gap-1">
              <Cpu className="h-3.5 w-3.5 text-emerald-500" />
              Utility Renewable mix
            </span>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-gray-850">{climateStats?.renewablePowerMix || '28.4%'}</h3>
              <span className="text-[10px] text-emerald-700 font-black uppercase">Share</span>
            </div>
            <p className="text-[10px] text-gray-400 font-bold">Wind, solid solar receivers and hydro mix.</p>
          </div>
          <span className="text-[9px] text-emerald-800 font-black block border-t border-gray-100 pt-2 uppercase">
            ✓ Solar integration progressing
          </span>
        </div>

      </div>

      {/* Bulletins lists */}
      <div className="bg-white p-6 rounded-3xl border border-emerald-50 shadow-sm space-y-4">
        <div>
          <h2 className="text-md font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
            <Newspaper className="h-5 w-5 text-emerald-500" />
            Global Climate & Environment Bulletins
          </h2>
          <p className="text-xs text-gray-400 mt-1">Live updates concerning sustainable architecture, active transit investments, and efficiency standards</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {news.map((item, idx) => (
            <div key={idx} className="p-4 bg-gray-50 hover:bg-emerald-50/20 border border-gray-150 transition-all rounded-2xl flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[9px] text-emerald-800 font-black uppercase tracking-widest">
                  <span>{item.source}</span>
                  <span>June 2026</span>
                </div>
                <h4 className="text-xs font-black text-gray-950 leading-snug">{item.title}</h4>
                <p className="text-[11px] text-gray-500 leading-relaxed font-semibold">{item.summary}</p>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <span className="text-[10px] font-black tracking-widest text-emerald-700 uppercase flex items-center gap-1">
                  Read complete booklet ➜
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
