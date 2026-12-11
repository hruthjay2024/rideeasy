import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { MapView } from '../Map/MapView';
import { Car, Power, MapPin, Navigation, IndianRupee, Star, CheckCircle2, Clock, AlertCircle, Phone, ArrowRight, KeyRound, ShieldAlert, Crosshair, Radio } from 'lucide-react';

// Helper to verify if lat/lng is in India bounding box (Lat: 6 to 37.5, Lng: 68 to 98)
const isIndiaCoordinate = (lat?: number | null, lng?: number | null): boolean => {
  if (lat == null || lng == null) return false;
  return lat >= 6 && lat <= 37.5 && lng >= 68 && lng <= 98;
};

export const DriverDashboard: React.FC = () => {
  const { user, updateDriverStatus } = useAuth();
  const { socket } = useSocket();

  const [isOnline, setIsOnline] = useState<boolean>(user?.driverProfile?.isOnline ?? true);
  const [incomingRequest, setIncomingRequest] = useState<any | null>(null);
  const [activeRide, setActiveRide] = useState<any | null>(null);

  // OTP input state for starting trip
  const [inputOtp, setInputOtp] = useState<string>('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isStartingTrip, setIsStartingTrip] = useState(false);

  // Real device GPS tracking state
  const [gpsStatus, setGpsStatus] = useState<'acquiring' | 'live' | 'error' | 'default'>('acquiring');
  const [gpsMessage, setGpsMessage] = useState<string>('Acquiring real device GPS location...');

  // Driver simulated coordinates (default to Bengaluru, India)
  const initialLat = isIndiaCoordinate(user?.driverProfile?.currentLat, user?.driverProfile?.currentLng)
    ? user!.driverProfile!.currentLat
    : 12.9716;

  const initialLng = isIndiaCoordinate(user?.driverProfile?.currentLat, user?.driverProfile?.currentLng)
    ? user!.driverProfile!.currentLng
    : 77.5946;

  const [driverLoc, setDriverLoc] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  });

  const [stats, setStats] = useState({
    todayEarnings: 0.00,
    totalTrips: user?.driverProfile?.totalRides || 0,
    rating: user?.driverProfile?.ratingAvg || 4.9,
  });

  // Acquire real live device GPS coordinates
  const acquireDeviceGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('default');
      setGpsMessage('Browser does not support GPS geolocation.');
      return;
    }

    setGpsStatus('acquiring');
    setGpsMessage('Locating device GPS...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setDriverLoc({ lat: latitude, lng: longitude });
        setGpsStatus('live');
        setGpsMessage(`Live GPS Active (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
        updateDriverStatus(isOnline, latitude, longitude);

        if (socket && user?.id) {
          socket.emit('driver:location_update', {
            userId: user.id,
            lat: latitude,
            lng: longitude,
          });
        }
      },
      (err) => {
        setGpsStatus('default');
        if (err.code === err.PERMISSION_DENIED) {
          setGpsMessage('GPS Permission Denied. Using Bengaluru city center.');
        } else {
          setGpsMessage('GPS Signal weak. Using fallback location.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  };

  // Fetch actual real driver stats from DB history (No random numbers)
  const fetchDriverStats = async () => {
    try {
      const res = await axios.get('/api/rides/history');
      const ridesList = res.data.rides || [];
      const completed = ridesList.filter((r: any) => r.status === 'completed');

      const todayStr = new Date().toDateString();
      const todayRides = completed.filter((r: any) => {
        const d = new Date(r.requestedAt || r.createdAt);
        return d.toDateString() === todayStr;
      });

      const grossToday = todayRides.reduce((sum: number, r: any) => sum + (r.fare || 0), 0);
      const grossTotal = completed.reduce((sum: number, r: any) => sum + (r.fare || 0), 0);

      // 90% Net Driver Payout (10% platform commission)
      const displayEarnings = grossToday > 0 ? grossToday * 0.90 : grossTotal * 0.90;

      setStats({
        todayEarnings: displayEarnings,
        totalTrips: completed.length,
        rating: user?.driverProfile?.ratingAvg || 4.9,
      });
    } catch (err) {
      console.error('Failed to fetch actual driver stats:', err);
    }
  };

  // Watch real device position continuously
  useEffect(() => {
    acquireDeviceGps();

    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setDriverLoc({ lat: latitude, lng: longitude });
        setGpsStatus('live');
        setGpsMessage(`Live GPS Stream (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);

        if (socket && user?.id) {
          socket.emit('driver:location_update', {
            userId: user.id,
            lat: latitude,
            lng: longitude,
          });
        }
      },
      () => {},
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [user?.id, socket]);

  // Check for active ride and fetch actual stats from DB on mount
  useEffect(() => {
    fetchActiveRide();
    fetchDriverStats();
  }, []);

  const fetchActiveRide = async () => {
    try {
      const res = await axios.get('/api/rides/active');
      if (res.data.ride) {
        setActiveRide(res.data.ride);
      }
    } catch (err) {
      console.error('Failed to fetch active ride:', err);
    }
  };

  // Socket listeners for incoming requests & status updates
  useEffect(() => {
    if (!socket) return;

    socket.on('ride:new_request', (rideData: any) => {
      if (isOnline && !activeRide) {
        setIncomingRequest(rideData);
      }
    });

    return () => {
      socket.off('ride:new_request');
    };
  }, [socket, isOnline, activeRide]);

  const handleToggleOnline = async () => {
    const nextState = !isOnline;
    setIsOnline(nextState);
    await updateDriverStatus(nextState, driverLoc.lat, driverLoc.lng);
  };

  const handleAcceptRide = async () => {
    if (!incomingRequest) return;
    try {
      const res = await axios.post(`/api/rides/${incomingRequest.id}/accept`);
      setActiveRide(res.data.ride);
      setIncomingRequest(null);
      setInputOtp('');
      setOtpError(null);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to accept ride');
      setIncomingRequest(null);
    }
  };

  const handleDeclineRide = () => {
    setIncomingRequest(null);
  };

  const handleStartTripWithOtp = async () => {
    if (!activeRide) return;
    if (!inputOtp || inputOtp.trim().length !== 4) {
      setOtpError('Please enter the 4-digit OTP PIN given by rider');
      return;
    }

    setIsStartingTrip(true);
    setOtpError(null);

    try {
      const res = await axios.patch(`/api/rides/${activeRide.id}/status`, {
        status: 'in_progress',
        otp: inputOtp.trim(),
      });
      setActiveRide(res.data.ride);
      setInputOtp('');
    } catch (err: any) {
      setOtpError(err.response?.data?.error || 'Invalid OTP code. Ask rider for correct PIN.');
    } finally {
      setIsStartingTrip(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!activeRide) return;
    try {
      const res = await axios.patch(`/api/rides/${activeRide.id}/status`, { status: newStatus });
      setActiveRide(res.data.ride);

      if (newStatus === 'completed') {
        setStats((prev) => ({
          ...prev,
          todayEarnings: prev.todayEarnings + activeRide.fare,
          totalTrips: prev.totalTrips + 1,
        }));
        setTimeout(() => {
          setActiveRide(null);
        }, 1500);
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Live Device GPS Status Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-[#14171d] px-5 py-3 rounded-2xl border border-slate-800 gap-2 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <Radio className={`w-4 h-4 ${gpsStatus === 'live' ? 'text-emerald-400 animate-pulse' : 'text-yellow-400'}`} />
          <span className="font-extrabold text-slate-200">Device Location:</span>
          <span className="font-mono text-yellow-400">{gpsMessage}</span>
        </div>
        <button
          type="button"
          onClick={acquireDeviceGps}
          className="px-3 py-1.5 bg-yellow-400/10 hover:bg-yellow-400/20 text-yellow-400 border border-yellow-400/30 rounded-xl text-[11px] font-black transition flex items-center gap-1.5"
        >
          <Crosshair className="w-3 h-3" /> Re-sync Device GPS
        </button>
      </div>

      {/* Top Header & Earnings Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* Online Switch */}
        <div className="glass-panel p-5 rounded-3xl border border-yellow-500/20 shadow-2xl bg-[#0d0f12] flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Captain Status</div>
            <div className="text-base font-black text-white flex items-center gap-2 mt-0.5">
              <span className={`w-3 h-3 rounded-full ${isOnline ? 'bg-yellow-400 animate-pulse' : 'bg-slate-600'}`}></span>
              {isOnline ? 'ONLINE & READY' : 'OFFLINE'}
            </div>
          </div>

          <button
            onClick={handleToggleOnline}
            className={`p-3.5 rounded-2xl font-black transition flex items-center justify-center shadow-lg ${
              isOnline
                ? 'bg-yellow-400 text-black hover:bg-yellow-300'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            <Power className="w-5 h-5" />
          </button>
        </div>

        {/* Earnings Card */}
        <div className="glass-panel p-5 rounded-3xl border border-yellow-500/20 shadow-2xl bg-[#0d0f12] flex items-center gap-4">
          <div className="p-3 bg-yellow-400/10 text-yellow-400 rounded-2xl border border-yellow-400/30">
            <IndianRupee className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-bold">Today's Earnings</div>
            <div className="text-2xl font-black text-yellow-400 tracking-tight">₹{stats.todayEarnings.toFixed(2)}</div>
          </div>
        </div>

        {/* Trips Count */}
        <div className="glass-panel p-5 rounded-3xl border border-yellow-500/20 shadow-2xl bg-[#0d0f12] flex items-center gap-4">
          <div className="p-3 bg-yellow-400/10 text-yellow-400 rounded-2xl border border-yellow-400/30">
            <Car className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-bold">Completed Trips</div>
            <div className="text-2xl font-black text-white tracking-tight">{stats.totalTrips}</div>
          </div>
        </div>

        {/* Rating Card */}
        <div className="glass-panel p-5 rounded-3xl border border-yellow-500/20 shadow-2xl bg-[#0d0f12] flex items-center gap-4">
          <div className="p-3 bg-yellow-400/10 text-yellow-400 rounded-2xl border border-yellow-400/30">
            <Star className="w-6 h-6 fill-yellow-400" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-bold">Captain Rating</div>
            <div className="text-2xl font-black text-white tracking-tight">{stats.rating.toFixed(2)} ⭐</div>
          </div>
        </div>

      </div>

      {/* Main Grid: Active Trip Controls & Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side Controls */}
        <div className="lg:col-span-5 space-y-4">
          
          {activeRide ? (
            <div className="glass-panel p-6 rounded-3xl border border-yellow-400/40 shadow-2xl bg-[#0d0f12] space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-xs font-black text-yellow-400 uppercase tracking-widest">Active Ride Duty</span>
                <span className="px-3 py-1 bg-yellow-400 text-black font-black text-xs rounded-full shadow-md">
                  ₹{activeRide.fare}
                </span>
              </div>

              {/* Rider Info */}
              <div className="flex items-center gap-3 p-3.5 bg-[#14171d] rounded-2xl border border-slate-800">
                <div className="w-10 h-10 rounded-xl bg-yellow-400 text-black flex items-center justify-center font-black">
                  {activeRide.rider?.name?.[0] || 'R'}
                </div>
                <div className="flex-1">
                  <div className="font-extrabold text-sm text-slate-100">{activeRide.rider?.name || 'Rider'}</div>
                  <div className="text-xs text-slate-400 font-mono">{activeRide.rider?.phone || '+91 98765 43210'}</div>
                </div>
                <button
                  onClick={() => alert(`Calling rider at ${activeRide.rider?.phone || '+91 98765 43210'}`)}
                  className="p-2.5 bg-yellow-400 hover:bg-yellow-300 text-black rounded-xl shadow-md transition"
                >
                  <Phone className="w-4 h-4" />
                </button>
              </div>

              {/* Addresses */}
              <div className="space-y-3 p-3 bg-[#14171d]/60 rounded-2xl border border-slate-800/80">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-yellow-400 shrink-0 mt-1" />
                  <div>
                    <div className="text-[10px] text-slate-400 font-extrabold uppercase">Pickup Location</div>
                    <div className="text-xs font-bold text-slate-100">{activeRide.pickupAddress}</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-2 border-t border-slate-800">
                  <Navigation className="w-4 h-4 text-rose-400 shrink-0 mt-1" />
                  <div>
                    <div className="text-[10px] text-slate-400 font-extrabold uppercase">Destination</div>
                    <div className="text-xs font-bold text-slate-100">{activeRide.dropoffAddress}</div>
                  </div>
                </div>
              </div>

              {/* Driver Action Workflow & 4-Digit OTP Entry */}
              <div className="pt-2 border-t border-slate-800 space-y-3">
                
                {/* OTP Field when ride is accepted */}
                {activeRide.status === 'accepted' && (
                  <div className="space-y-3 bg-[#14171d] p-4 rounded-2xl border border-yellow-400/30">
                    <div className="flex items-center gap-2 text-yellow-400 text-xs font-black uppercase tracking-wider">
                      <KeyRound className="w-4 h-4" /> Enter Rider's 4-Digit OTP PIN
                    </div>
                    
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="e.g. 4821"
                      value={inputOtp}
                      onChange={(e) => {
                        setInputOtp(e.target.value.replace(/\D/g, ''));
                        setOtpError(null);
                      }}
                      className="w-full text-center bg-[#0d0f12] border border-yellow-400/50 rounded-xl py-3 text-2xl font-mono font-black text-yellow-400 tracking-widest focus:outline-none focus:border-yellow-400"
                    />

                    {otpError && (
                      <div className="p-2.5 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                        <span>{otpError}</span>
                      </div>
                    )}

                    <button
                      onClick={handleStartTripWithOtp}
                      disabled={isStartingTrip}
                      className="w-full py-4 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-sm rounded-xl shadow-xl transition flex items-center justify-center gap-2"
                    >
                      {isStartingTrip ? (
                        <span>Verifying PIN...</span>
                      ) : (
                        <>
                          <span>Verify OTP & Start Trip</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Complete trip button when in progress */}
                {activeRide.status === 'in_progress' && (
                  <button
                    onClick={() => handleUpdateStatus('completed')}
                    className="w-full py-4 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-sm rounded-2xl shadow-xl transition flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Arrived & Complete Trip (₹{activeRide.fare})</span>
                  </button>
                )}

              </div>
            </div>
          ) : (
            <div className="glass-panel p-6 rounded-3xl border border-yellow-500/20 shadow-2xl bg-[#0d0f12] text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center mx-auto text-yellow-400">
                <Car className="w-7 h-7" />
              </div>
              <h3 className="font-extrabold text-white text-base">
                {isOnline ? 'Waiting for Live Ride Requests...' : 'Captain is Offline'}
              </h3>
              <p className="text-xs text-slate-400">
                {isOnline
                  ? 'Stay online to receive ride requests nearby. Incoming requests will pop up instantly for acceptance.'
                  : 'Toggle Online switch above to start receiving ride requests.'}
              </p>
            </div>
          )}

        </div>

        {/* Right Side Map */}
        <div className="lg:col-span-7 h-[520px]">
          <MapView
            center={[driverLoc.lat, driverLoc.lng]}
            pickup={activeRide ? { lat: activeRide.pickupLat, lng: activeRide.pickupLng, address: activeRide.pickupAddress } : null}
            dropoff={activeRide ? { lat: activeRide.dropoffLat, lng: activeRide.dropoffLng, address: activeRide.dropoffAddress } : null}
            activeDriverLocation={driverLoc}
          />
        </div>

      </div>

      {/* Incoming Request Popup Modal */}
      {incomingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090a0c]/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-md bg-[#0d0f12] border-2 border-yellow-400 rounded-3xl p-6 shadow-2xl space-y-5 animate-bounce-subtle">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 bg-yellow-400 text-black font-black text-xs rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-md">
                <span className="w-2 h-2 rounded-full bg-black animate-ping"></span> New Ride Booking!
              </span>
              <span className="text-3xl font-black text-yellow-400 tracking-tight">₹{incomingRequest.fare}</span>
            </div>

            <div className="space-y-3 p-4 bg-[#14171d] rounded-2xl border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 uppercase font-extrabold">Requested Ride Type:</span>
                <span className="px-2.5 py-0.5 bg-[#ffd60a] text-black text-[10px] font-black uppercase rounded shadow-sm">
                  {incomingRequest.rideType || 'Bike'}
                </span>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-extrabold">Pickup Address</div>
                <div className="text-sm font-bold text-slate-100">{incomingRequest.pickupAddress}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-extrabold">Destination</div>
                <div className="text-sm font-bold text-slate-100">{incomingRequest.dropoffAddress}</div>
              </div>
              <div className="flex justify-between text-xs text-slate-400 pt-2 border-t border-slate-800 font-semibold">
                <span>Distance: <strong className="text-yellow-400">{incomingRequest.distanceKm} km</strong></span>
                <span>Est. Duration: <strong className="text-white">{incomingRequest.durationMin} mins</strong></span>
              </div>

              {/* Commission & Net Driver Payout Breakdown */}
              <div className="p-3 bg-[#0d0f12] rounded-xl border border-slate-800/80 space-y-1 text-xs">
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Total Rider Fare:</span>
                  <span className="font-bold text-white">₹{incomingRequest.fare}</span>
                </div>
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>Platform Commission (10%):</span>
                  <span className="font-mono text-rose-400">-₹{(incomingRequest.fare * 0.10).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-yellow-400 font-extrabold pt-1 border-t border-slate-800">
                  <span>Net Captain Payout (90%):</span>
                  <span className="text-sm font-black">₹{(incomingRequest.fare * 0.90).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleDeclineRide}
                className="py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
              >
                Decline
              </button>
              <button
                onClick={handleAcceptRide}
                className="py-3.5 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-sm rounded-xl shadow-lg transition"
              >
                Accept Booking
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
