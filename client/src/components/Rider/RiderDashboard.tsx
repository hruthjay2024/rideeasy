import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { MapView, DriverMarker } from '../Map/MapView';
import { MapPin, Navigation, Car, Shield, Clock, ArrowRight, AlertCircle, Zap, Bike, ChevronUp, ChevronDown, Crosshair, Target, Banknote, Smartphone, CreditCard, Building2 } from 'lucide-react';

interface RiderDashboardProps {
  onRideRequested: (ride: any) => void;
}

const PRESET_LOCATIONS = [
  { name: 'Koramangala 5th Block, Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'Kempegowda International Airport (BLR)', lat: 13.1986, lng: 77.7066 },
  { name: 'Indiranagar 100ft Road, Bengaluru', lat: 12.9784, lng: 77.6408 },
  { name: 'MG Road Metro Station, Bengaluru', lat: 12.9756, lng: 77.6066 },
  { name: 'Electronic City Phase 1, Bengaluru', lat: 12.8399, lng: 77.6770 },
  { name: 'Whitefield ITPL Main Gate, Bengaluru', lat: 12.9863, lng: 77.7337 },
];

export const RiderDashboard: React.FC<RiderDashboardProps> = ({ onRideRequested }) => {
  const { user, loginAsDemoRider } = useAuth();

  const [pickup, setPickup] = useState<{ lat: number; lng: number; address: string }>({
    lat: 12.9756,
    lng: 77.6066,
    address: 'MG Road & Brigade Rd Junction, Bengaluru',
  });

  const [dropoff, setDropoff] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [estimates, setEstimates] = useState<any[]>([]);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [durationMin, setDurationMin] = useState<number | null>(null);
  const [selectedOption, setSelectedOption] = useState<string>('bike');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'cash' | 'upi' | 'card' | 'bank_transfer'>('cash');
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Map click target mode: 'pickup' or 'dropoff'
  const [mapClickTarget, setMapClickTarget] = useState<'pickup' | 'dropoff'>('dropoff');
  const [isLocating, setIsLocating] = useState(false);
  const [locationPermissionError, setLocationPermissionError] = useState<string | null>(null);

  // Available drivers on map in Bengaluru
  const [availableDrivers] = useState<DriverMarker[]>([
    { id: '1', lat: 12.9780, lng: 77.6010, name: 'Ramesh Kumar', vehicle: 'RideEasy Bike (Yellow)', plate: 'KA-01-EQ-4821' },
    { id: '2', lat: 12.9710, lng: 77.6120, name: 'Suresh Gowda', vehicle: 'RideEasy Auto (Yellow/Black)', plate: 'KA-03-MK-9900' },
    { id: '3', lat: 12.9820, lng: 77.6050, name: 'Anil Patil', vehicle: 'RideEasy Cab (Silver)', plate: 'KA-05-AB-1234' },
  ]);

  useEffect(() => {
    if (pickup && dropoff) {
      fetchEstimate();
    }
  }, [pickup, dropoff]);

  const fetchEstimate = async () => {
    if (!pickup || !dropoff) return;
    setError(null);

    try {
      const res = await axios.post('/api/rides/estimate', {
        pickupLat: pickup.lat,
        pickupLng: pickup.lng,
        dropoffLat: dropoff.lat,
        dropoffLng: dropoff.lng,
      });

      setEstimates(res.data.options);
      setDistanceKm(res.data.distanceKm);
      setDurationMin(res.data.durationMin);
      if (res.data.options.length > 0) {
        setSelectedOption(res.data.options[0].type);
      }
    } catch (err: any) {
      setError('Failed to calculate fare estimate');
    }
  };

  const handleSelectPresetDropoff = (loc: { name: string; lat: number; lng: number }) => {
    setDropoff({
      lat: loc.lat,
      lng: loc.lng,
      address: loc.name,
    });
  };

  const handleUseCurrentLocation = () => {
    setLocationPermissionError(null);
    if (!navigator.geolocation) {
      setLocationPermissionError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setPickup({
          lat: latitude,
          lng: longitude,
          address: `My Current Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
        });
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationPermissionError(
            '⚠️ Location access is disabled. Please enable location permissions in your device settings to auto-detect position, or click on the map to set location.'
          );
        } else {
          setLocationPermissionError('Could not fetch device location. Click on the map to set location.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleMapClick = (lat: number, lng: number) => {
    if (mapClickTarget === 'dropoff') {
      setDropoff({
        lat,
        lng,
        address: `Destination (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      });
    } else {
      setPickup({
        lat,
        lng,
        address: `Pickup Spot (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      });
    }
  };

  const handleRequestRide = async () => {
    if (!pickup || !dropoff) return;
    const selectedEstimate = estimates.find((opt) => opt.type === selectedOption) || estimates[0];

    setIsRequesting(true);
    setError(null);

    try {
      if (!user) {
        setError('Please sign in or create an account to book a ride.');
        return;
      }

      const res = await axios.post('/api/rides/request', {
        pickupAddress: pickup.address,
        dropoffAddress: dropoff.address,
        pickupLat: pickup.lat,
        pickupLng: pickup.lng,
        dropoffLat: dropoff.lat,
        dropoffLng: dropoff.lng,
        rideType: selectedOption,
        paymentMethod: selectedPaymentMethod,
        fare: selectedEstimate ? selectedEstimate.fare : 85,
        distanceKm: distanceKm || 5.2,
        durationMin: durationMin || 14,
      });

      onRideRequested(res.data.ride);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to request ride');
    } finally {
      setIsRequesting(false);
    }
  };

  const getOptionIcon = (iconName: string) => {
    switch (iconName) {
      case 'shield':
        return <Shield className="w-5 h-5 text-[#ffd60a]" />;
      case 'car':
        return <Car className="w-5 h-5 text-[#ffd60a]" />;
      default:
        return <Zap className="w-5 h-5 text-[#ffd60a]" />;
    }
  };

  return (
    <div className="relative w-full h-[calc(100vh-130px)] min-h-[640px] rounded-3xl overflow-hidden border border-[#ffd60a]/20 shadow-2xl">
      
      {/* Full Bleed Interactive Map Background */}
      <div className="absolute inset-0 z-0">
        <MapView
          center={[12.9716, 77.5946]}
          pickup={pickup}
          dropoff={dropoff}
          drivers={availableDrivers}
          onMapClick={handleMapClick}
        />
      </div>

      {/* Floating Bottom-Sheet Panel (Responsive overlay on bottom-left for desktop, bottom for mobile) */}
      <div
        className={`absolute bottom-4 left-4 right-4 md:right-auto md:w-[450px] z-30 transition-all duration-300 ease-in-out ${
          isSheetCollapsed ? 'translate-y-[calc(100%-60px)]' : 'translate-y-0'
        }`}
      >
        <div className="bottom-sheet-panel rounded-3xl p-5 shadow-2xl space-y-4 max-h-[82vh] overflow-y-auto">
          
          {/* Bottom Sheet Header Handle */}
          <div
            className="flex items-center justify-between cursor-pointer pb-1 border-b border-slate-800/80"
            onClick={() => setIsSheetCollapsed(!isSheetCollapsed)}
          >
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ffd60a] animate-pulse"></span>
              <h2 className="text-base font-black text-white uppercase tracking-wider">Book RideEasy</h2>
            </div>
            <button className="p-1 text-slate-400 hover:text-white transition">
              {isSheetCollapsed ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>
          </div>

          {!isSheetCollapsed && (
            <>
              {/* Location Permission Warning Banner */}
              {locationPermissionError && (
                <div className="p-3 bg-rose-950/80 border border-rose-500/50 rounded-2xl text-rose-200 text-xs space-y-1.5 animate-fadeIn">
                  <div className="flex items-center gap-2 font-bold text-rose-300">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Location Services Notice</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-rose-200/90">{locationPermissionError}</p>
                </div>
              )}

              {/* Map Click Target Mode Selector */}
              <div className="flex items-center justify-between bg-[#14171d] p-2 rounded-2xl border border-slate-800 text-xs">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1 pl-1">
                  <Target className="w-3.5 h-3.5 text-[#ffd60a]" /> Map Pin Target:
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setMapClickTarget('pickup')}
                    className={`px-3 py-1 rounded-xl text-[11px] font-black transition ${
                      mapClickTarget === 'pickup'
                        ? 'bg-[#ffd60a] text-black shadow-md'
                        : 'text-slate-400 hover:text-slate-200 bg-slate-900/60'
                    }`}
                  >
                    📍 Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapClickTarget('dropoff')}
                    className={`px-3 py-1 rounded-xl text-[11px] font-black transition ${
                      mapClickTarget === 'dropoff'
                        ? 'bg-rose-500 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200 bg-slate-900/60'
                    }`}
                  >
                    🏁 Destination
                  </button>
                </div>
              </div>

              {/* Pickup & Destination Inputs */}
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#ffd60a]"></span> Pickup Spot
                    </label>
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      disabled={isLocating}
                      className="text-[10px] font-extrabold text-[#ffd60a] hover:text-yellow-300 flex items-center gap-1 transition"
                    >
                      <Crosshair className={`w-3 h-3 ${isLocating ? 'animate-spin' : ''}`} />
                      <span>{isLocating ? 'Detecting GPS...' : 'Use Current Location'}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={pickup.address}
                    onChange={(e) => setPickup({ ...pickup, address: e.target.value })}
                    className="w-full bg-[#14171d] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-100 focus:border-[#ffd60a] focus:outline-none transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span> Destination
                  </label>
                  <input
                    type="text"
                    placeholder="Where do you want to go? (or tap on map)"
                    value={dropoff?.address || ''}
                    onChange={(e) => setDropoff({ lat: 12.9352, lng: 77.6245, address: e.target.value })}
                    className="w-full bg-[#14171d] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-100 focus:border-[#ffd60a] focus:outline-none placeholder-slate-500 transition"
                  />
                </div>
              </div>

              {/* Preset Destinations Quick Select */}
              {!dropoff && (
                <div className="pt-1">
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Quick Locations</div>
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {PRESET_LOCATIONS.map((loc, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectPresetDropoff(loc)}
                        className="w-full text-left p-2.5 rounded-xl bg-[#14171d] hover:bg-slate-800 border border-slate-800/80 text-xs text-slate-300 hover:text-white flex items-center justify-between transition group"
                      >
                        <span className="flex items-center gap-2 font-medium truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#ffd60a] shrink-0" />
                          {loc.name}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-[#ffd60a] transition shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* Ride Type Selection Cards & Fare Calculation */}
              {estimates.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-slate-800/80">
                  
                  {/* Distance & Trip Estimate Header */}
                  <div className="flex items-center justify-between text-xs text-slate-400 bg-[#14171d] p-2.5 rounded-xl border border-slate-800">
                    <span className="font-bold flex items-center gap-1 text-slate-300">
                      <Navigation className="w-3.5 h-3.5 text-[#ffd60a]" /> {distanceKm} km
                    </span>
                    <span className="font-bold flex items-center gap-1 text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-[#ffd60a]" /> ~{durationMin} mins
                    </span>
                    <span className="text-[10px] text-[#ffd60a] font-black uppercase">Upfront Pricing</span>
                  </div>

                  {/* 3 Selectable Ride Type Cards: Bike, Auto, Cab */}
                  <div className="grid grid-cols-3 gap-2">
                    {estimates.map((opt) => (
                      <button
                        key={opt.type}
                        onClick={() => setSelectedOption(opt.type)}
                        className={`p-3 rounded-2xl border text-center transition flex flex-col items-center justify-between gap-1.5 ${
                          selectedOption === opt.type
                            ? 'border-[#ffd60a] bg-[#ffd60a]/15 shadow-lg shadow-yellow-400/10'
                            : 'border-slate-800 bg-[#14171d] hover:border-slate-700'
                        }`}
                      >
                        <div className="p-2 bg-[#0d0f12] rounded-xl border border-[#ffd60a]/30">
                          {getOptionIcon(opt.icon)}
                        </div>

                        <div className="w-full">
                          <div className="font-black text-xs text-white truncate">{opt.name.replace('RideEasy ', '')}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{opt.capacity} {opt.capacity === 1 ? 'seat' : 'seats'}</div>
                        </div>

                        <div className="text-base font-black text-[#ffd60a] tracking-tight">₹{opt.fare}</div>
                      </button>
                    ))}
                  </div>

                  {/* 4 Selectable Payment Methods: Cash, UPI, Card, Bank Transfer */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest flex items-center gap-1">
                      <span>Select Payment Method</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { id: 'cash', label: 'Cash', icon: <Banknote className="w-3.5 h-3.5" /> },
                        { id: 'upi', label: 'UPI', icon: <Smartphone className="w-3.5 h-3.5" /> },
                        { id: 'card', label: 'Card', icon: <CreditCard className="w-3.5 h-3.5" /> },
                        { id: 'bank_transfer', label: 'NetBank', icon: <Building2 className="w-3.5 h-3.5" /> },
                      ].map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setSelectedPaymentMethod(pm.id as any)}
                          className={`p-2 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                            selectedPaymentMethod === pm.id
                              ? 'border-[#ffd60a] bg-[#ffd60a]/20 text-[#ffd60a] shadow-md font-black'
                              : 'border-slate-800 bg-[#14171d] text-slate-400 hover:text-white'
                          }`}
                        >
                          {pm.icon}
                          <span className="text-[10px] font-bold">{pm.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Confirm & Book Button */}
                  <button
                    onClick={handleRequestRide}
                    disabled={isRequesting || !dropoff}
                    className="w-full py-3.5 bg-[#ffd60a] hover:bg-yellow-300 text-black font-black text-sm rounded-2xl shadow-xl transition flex items-center justify-center gap-2"
                  >
                    {isRequesting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                        <span>Matching Captain...</span>
                      </>
                    ) : (
                      <>
                        <span>Book RideEasy ({estimates.find(o => o.type === selectedOption)?.name || 'Ride'})</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          )}

        </div>
      </div>

    </div>
  );
};
