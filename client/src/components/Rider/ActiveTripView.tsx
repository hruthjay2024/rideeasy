import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSocket } from '../../context/SocketContext';
import { MapView } from '../Map/MapView';
import { Car, Phone, Star, ShieldCheck, CheckCircle2, CreditCard, XCircle, AlertCircle, Sparkles, KeyRound, Copy, Check, Clock, Navigation, Banknote, Smartphone, Building2 } from 'lucide-react';

// Helper function to calculate deterministic 4-digit OTP
export function getRideOtp(rideId: string): string {
  if (!rideId) return '1234';
  let hash = 0;
  for (let i = 0; i < rideId.length; i++) {
    hash = (hash * 31 + rideId.charCodeAt(i)) % 9000;
  }
  return String(Math.abs(hash) + 1000);
}

interface ActiveTripViewProps {
  ride: any;
  onTripCompleted: () => void;
  onTripCancelled: () => void;
}

export const ActiveTripView: React.FC<ActiveTripViewProps> = ({
  ride: initialRide,
  onTripCompleted,
  onTripCancelled,
}) => {
  const { socket } = useSocket();
  const [ride, setRide] = useState(initialRide);
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number }>({
    lat: initialRide.pickupLat + 0.005,
    lng: initialRide.pickupLng + 0.005,
  });

  // Copied OTP state feedback
  const [copiedOtp, setCopiedOtp] = useState(false);

  // Modal states for payment & rating
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayMethod, setSelectedPayMethod] = useState<'cash' | 'upi' | 'card' | 'bank_transfer'>(
    initialRide?.paymentMethod || 'cash'
  );
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success'>('idle');
  const [ratingScore, setRatingScore] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  const otpCode = getRideOtp(ride?.id || '');

  useEffect(() => {
    if (!socket || !ride?.id) return;

    socket.emit('ride:join', ride.id);

    // Listen to status updates
    socket.on(`ride:${ride.id}:status`, (updatedRide: any) => {
      setRide(updatedRide);
      if (updatedRide.status === 'completed') {
        setShowPaymentModal(true);
      }
    });

    // Listen for live driver GPS location updates
    socket.on('driver:location_changed', (loc: any) => {
      setDriverLocation({ lat: loc.lat, lng: loc.lng });
    });

    return () => {
      socket.off(`ride:${ride.id}:status`);
      socket.off('driver:location_changed');
    };
  }, [socket, ride?.id]);

  // Simulate smooth driver movement towards pickup or dropoff if driver exists
  useEffect(() => {
    if (ride.status !== 'accepted' && ride.status !== 'in_progress') return;

    const targetLat = ride.status === 'accepted' ? ride.pickupLat : ride.dropoffLat;
    const targetLng = ride.status === 'accepted' ? ride.pickupLng : ride.dropoffLng;

    const interval = setInterval(() => {
      setDriverLocation((prev) => {
        const latDiff = (targetLat - prev.lat) * 0.06;
        const lngDiff = (targetLng - prev.lng) * 0.06;

        // If very close to target, stop moving
        if (Math.abs(targetLat - prev.lat) < 0.0001 && Math.abs(targetLng - prev.lng) < 0.0001) {
          return prev;
        }

        const newLoc = { lat: prev.lat + latDiff, lng: prev.lng + lngDiff };

        // Emit simulated driver movement
        if (socket && ride.driver?.id) {
          socket.emit('driver:location_update', {
            userId: ride.driver.id,
            lat: newLoc.lat,
            lng: newLoc.lng,
          });
        }

        return newLoc;
      });
    }, 1800);

    return () => clearInterval(interval);
  }, [ride.status, ride.pickupLat, ride.pickupLng, ride.dropoffLat, ride.dropoffLng]);

  const handleCancelRide = async () => {
    try {
      await axios.patch(`/api/rides/${ride.id}/status`, { status: 'cancelled' });
      onTripCancelled();
    } catch (err) {
      console.error('Failed to cancel ride:', err);
    }
  };

  const handleCopyOtp = () => {
    navigator.clipboard.writeText(otpCode);
    setCopiedOtp(true);
    setTimeout(() => setCopiedOtp(false), 2000);
  };

  const handleProcessPayment = async () => {
    setPaymentStatus('processing');
    try {
      await axios.post('/api/payments/charge', {
        rideId: ride.id,
        amount: ride.fare,
        paymentMethod: selectedPayMethod,
        stripePaymentId: `ch_stripe_test_${Math.random().toString(36).substring(2, 9)}`,
      });
      setPaymentStatus('success');
    } catch (err) {
      console.error('Payment failed:', err);
    }
  };

  const handleSubmitRating = async () => {
    setIsSubmittingRating(true);
    try {
      if (ride.driverId) {
        await axios.post('/api/ratings', {
          rideId: ride.id,
          ratedUserId: ride.driverId,
          score: ratingScore,
          comment,
        });
      }
      setShowPaymentModal(false);
      onTripCompleted();
    } catch (err) {
      console.error('Failed to submit rating:', err);
      setShowPaymentModal(false);
      onTripCompleted();
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const getStatusBadge = () => {
    switch (ride.status) {
      case 'requested':
        return (
          <span className="px-3 py-1 bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 rounded-full text-xs font-black flex items-center gap-1.5 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-yellow-400"></span> Searching for nearby driver...
          </span>
        );
      case 'accepted':
        return (
          <span className="px-3.5 py-1.5 bg-sky-400/20 text-sky-300 border border-sky-400/40 rounded-full text-xs font-black flex items-center gap-2 shadow-md">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-ping"></span> ACCEPTED — Captain is on the way to your pickup spot
          </span>
        );
      case 'in_progress':
        return (
          <span className="px-3 py-1 bg-amber-400 text-black rounded-full text-xs font-black flex items-center gap-1.5 shadow-md">
            <span className="w-2 h-2 rounded-full bg-black animate-ping"></span> Trip in Progress
          </span>
        );
      case 'completed':
        return (
          <span className="px-3 py-1 bg-yellow-400 text-black rounded-full text-xs font-black flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> Trip Arrived & Completed
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header Card */}
      <div className="glass-panel p-5 rounded-3xl border border-yellow-500/20 shadow-2xl bg-[#0d0f12] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-400 font-bold">Active Booking #{ride.id.substring(0, 8)}</div>
          <div className="text-lg font-black text-white mt-0.5">{ride.pickupAddress} → {ride.dropoffAddress}</div>
          <div className="mt-2">{getStatusBadge()}</div>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right">
            <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Total Upfront Fare</div>
            <div className="text-3xl font-black text-yellow-400 tracking-tight">₹{ride.fare}</div>
          </div>

          {ride.status === 'requested' && (
            <button
              onClick={handleCancelRide}
              className="px-4 py-2.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/40 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <XCircle className="w-4 h-4" /> Cancel Request
            </button>
          )}
        </div>
      </div>

      {/* Rider OTP PIN & Captain En-Route Status Banner when driver has accepted */}
      {ride.status === 'accepted' && (
        <div className="space-y-3">
          <div className="bg-[#14171d] border-2 border-sky-400/60 p-4 rounded-3xl text-white shadow-xl flex items-center justify-between gap-4 animate-fadeIn">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-sky-400 text-black flex items-center justify-center font-black shadow-lg">
                <Navigation className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] text-sky-400 uppercase font-black tracking-widest">RIDE ACCEPTED BY CAPTAIN</div>
                <div className="text-sm font-extrabold text-slate-100">
                  Captain <span className="text-yellow-400">{ride.driver?.name || 'Ramesh'}</span> is on its way from <span className="text-sky-300">Cubbon Park / Brigade Rd Area</span>
                </div>
              </div>
            </div>
            <div className="hidden sm:block text-right">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Estimated Arrival</div>
              <div className="text-xs font-black text-sky-400">~3-5 Mins to Pickup</div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 p-5 rounded-3xl text-black shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-fadeIn">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-black text-yellow-400 flex items-center justify-center font-black shadow-inner">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs uppercase font-black tracking-widest text-black/80">Ride Start 4-Digit PIN</div>
                <div className="text-sm font-bold text-black">Share this OTP code with captain upon pickup to verify ride</div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-black text-yellow-400 px-5 py-2.5 rounded-2xl text-2xl font-black tracking-widest font-mono shadow-lg border border-yellow-400/40">
                {otpCode}
              </div>
              <button
                onClick={handleCopyOtp}
                className="p-3 bg-black/10 hover:bg-black/20 text-black rounded-xl transition"
                title="Copy OTP"
              >
                {copiedOtp ? <Check className="w-5 h-5 text-emerald-800" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Driver Card Details */}
        <div className="lg:col-span-4 space-y-4">
          {ride.driver ? (
            <div className="glass-panel p-6 rounded-3xl border border-yellow-500/20 shadow-2xl bg-[#0d0f12] space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-yellow-400 text-black flex items-center justify-center text-2xl font-black shadow-lg shadow-yellow-400/20">
                  {ride.driver.name[0]}
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-base">{ride.driver.name}</h3>
                  <div className="flex items-center gap-1 text-yellow-400 text-xs font-black mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-yellow-400" />
                    <span>{ride.driver.driverProfile?.ratingAvg || '4.9'} Captain Rating</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-semibold">{ride.driver.driverProfile?.totalRides || 120}+ completed rides</div>
                </div>
              </div>

              <div className="p-4 bg-[#14171d] rounded-2xl border border-slate-800 space-y-2">
                <div className="text-xs text-slate-400 uppercase tracking-wider font-extrabold">Vehicle Info</div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-200 font-bold">{ride.driver.driverProfile?.vehicleMake} {ride.driver.driverProfile?.vehicleModel}</span>
                  <span className="px-2.5 py-1 bg-yellow-400 text-black text-xs font-mono font-black rounded">
                    {ride.driver.driverProfile?.plateNumber}
                  </span>
                </div>
              </div>

              {/* OTP card reminder inside sidebar if accepted */}
              {ride.status === 'accepted' && (
                <div className="p-3.5 bg-yellow-400/10 border border-yellow-400/30 rounded-2xl text-center space-y-1">
                  <span className="text-[10px] text-yellow-400 uppercase font-black tracking-wider">Pickup OTP PIN</span>
                  <div className="text-xl font-black text-yellow-400 font-mono tracking-widest">{otpCode}</div>
                </div>
              )}

              <button
                onClick={() => alert(`Calling captain at ${ride.driver.phone || '+91 91234 56789'}`)}
                className="w-full py-3.5 bg-yellow-400 hover:bg-yellow-300 text-black font-extrabold rounded-2xl text-xs flex items-center justify-center gap-2 transition shadow-lg"
              >
                <Phone className="w-4 h-4 text-black" /> Call Captain ({ride.driver.phone || '+91 91234 56789'})
              </button>
            </div>
          ) : (
            <div className="glass-panel p-6 rounded-3xl border border-yellow-500/20 shadow-2xl bg-[#0d0f12] text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center mx-auto text-yellow-400">
                <Car className="w-7 h-7 animate-bounce" />
              </div>
              <h4 className="font-extrabold text-white text-base">Matching Rapido Captain...</h4>
              <p className="text-xs text-slate-400">
                Your request is broadcast live to nearby captains. As soon as a captain accepts, their live location and OTP code will update automatically.
              </p>
            </div>
          )}
        </div>

        {/* Right Side: Map with Live Driver Location */}
        <div className="lg:col-span-8 h-[520px]">
          <MapView
            pickup={{ lat: ride.pickupLat, lng: ride.pickupLng, address: ride.pickupAddress }}
            dropoff={{ lat: ride.dropoffLat, lng: ride.dropoffLng, address: ride.dropoffAddress }}
            activeDriverLocation={ride.driver ? driverLocation : null}
          />
        </div>
      </div>

      {/* Payment & Rating Modal on Completion */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090a0c]/85 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0d0f12] border border-yellow-500/30 rounded-3xl p-6 md:p-8 shadow-2xl space-y-5">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-yellow-400 text-black rounded-full flex items-center justify-center mx-auto shadow-lg shadow-yellow-400/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-white">Trip Completed!</h3>
              <p className="text-xs text-slate-400">Total charged: <strong className="text-yellow-400 text-sm font-black">₹{ride.fare}</strong></p>
            </div>

            {/* Payment step */}
            {paymentStatus !== 'success' ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest block">
                    Select Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'cash', name: 'Cash Payout', desc: 'Pay Cash to Captain', icon: <Banknote className="w-4 h-4 text-emerald-400" /> },
                      { id: 'upi', name: 'UPI (INR)', desc: 'GPay, PhonePe, Paytm', icon: <Smartphone className="w-4 h-4 text-yellow-400" /> },
                      { id: 'card', name: 'Credit/Debit Card', desc: 'Visa, MasterCard, RuPay', icon: <CreditCard className="w-4 h-4 text-sky-400" /> },
                      { id: 'bank_transfer', name: 'Bank Transfer', desc: 'NetBanking / IMPS', icon: <Building2 className="w-4 h-4 text-purple-400" /> },
                    ].map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setSelectedPayMethod(pm.id as any)}
                        className={`p-3 rounded-2xl border text-left transition flex items-start gap-2.5 ${
                          selectedPayMethod === pm.id
                            ? 'border-yellow-400 bg-yellow-400/10 text-white shadow-lg'
                            : 'border-slate-800 bg-[#14171d] text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="mt-0.5">{pm.icon}</div>
                        <div>
                          <div className="text-xs font-black text-white">{pm.name}</div>
                          <div className="text-[10px] text-slate-400">{pm.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleProcessPayment}
                  disabled={paymentStatus === 'processing'}
                  className="w-full py-4 bg-yellow-400 hover:bg-yellow-300 text-black font-black rounded-2xl shadow-xl transition flex items-center justify-center gap-2 text-sm"
                >
                  {paymentStatus === 'processing'
                    ? 'Processing Payment...'
                    : selectedPayMethod === 'cash'
                    ? `Confirm Cash Payment of ₹${ride.fare}`
                    : selectedPayMethod === 'upi'
                    ? `Pay ₹${ride.fare} via UPI App`
                    : selectedPayMethod === 'card'
                    ? `Pay ₹${ride.fare} via Card`
                    : `Pay ₹${ride.fare} via Net Banking`}
                </button>
              </div>
            ) : (
              /* Rating step */
              <div className="space-y-4">
                <div className="text-center">
                  <label className="block text-xs font-bold text-slate-300 mb-2 uppercase tracking-wider">
                    Rate Your Captain ({ride.driver?.name})
                  </label>
                  <div className="flex justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingScore(star)}
                        className="p-1 transition hover:scale-110"
                      >
                        <Star
                          className={`w-8 h-8 ${
                            star <= ratingScore ? 'text-yellow-400 fill-yellow-400' : 'text-slate-700'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Add a friendly compliment or feedback for captain..."
                  className="w-full bg-[#14171d] border border-slate-800 rounded-2xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-yellow-400"
                />

                <button
                  onClick={handleSubmitRating}
                  disabled={isSubmittingRating}
                  className="w-full py-4 bg-yellow-400 hover:bg-yellow-300 text-black font-black rounded-2xl shadow-xl transition"
                >
                  {isSubmittingRating ? 'Submitting...' : 'Submit Rating & Done'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
