import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Clock, MapPin, Navigation, IndianRupee, Download, CheckCircle2, XCircle, Calendar, Star, Wallet, TrendingUp } from 'lucide-react';

export const TripHistoryView: React.FC = () => {
  const { user } = useAuth();
  const [rides, setRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/rides/history');
      setRides(res.data.rides);
    } catch (err) {
      console.error('Failed to fetch ride history:', err);
    } finally {
      setLoading(false);
    }
  };

  const isDriver = user?.role === 'driver';

  const filteredRides = rides.filter((r) => {
    if (filterStatus === 'completed') return r.status === 'completed';
    if (filterStatus === 'cancelled') return r.status === 'cancelled';
    return true;
  });

  const completedRides = rides.filter((r) => r.status === 'completed');
  const grossTotal = completedRides.reduce((sum, r) => sum + (r.fare || 0), 0);
  const netCaptainPayout = grossTotal * 0.90; // 90% Net Driver Payout

  const handleDownloadReceipt = (ride: any) => {
    const netPayout = (ride.fare * 0.90).toFixed(2);
    const commFee = (ride.fare * 0.10).toFixed(2);
    const text = `
========================================
           RIDE EASY TRIP RECEIPT
========================================
Receipt ID: REC-${ride.id.substring(0, 8)}
Date: ${new Date(ride.requestedAt).toLocaleString()}
Pickup: ${ride.pickupAddress}
Dropoff: ${ride.dropoffAddress}
Ride Type: ${ride.rideType.toUpperCase()}
Distance: ${ride.distanceKm} km
----------------------------------------
Total Rider Fare Collected: ₹${ride.fare}
Platform Commission (10%): -₹${commFee}
Captain Net Payout (90%): ₹${netPayout}
Payment Currency: INR (₹)
Payment Status: SUCCEEDED (UPI / Cards)
========================================
Thank you for driving with RideEasy India!
    `;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Receipt-RideEasy-${ride.id.substring(0, 8)}.txt`;
    a.click();
  };

  const getPaymentMethodBadge = (pm?: string) => {
    switch (pm) {
      case 'cash':
        return <span className="px-2 py-0.5 bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 text-[10px] font-black rounded uppercase">💵 Cash</span>;
      case 'card':
        return <span className="px-2 py-0.5 bg-sky-950/80 text-sky-400 border border-sky-500/40 text-[10px] font-black rounded uppercase">💳 Card</span>;
      case 'bank_transfer':
        return <span className="px-2 py-0.5 bg-purple-950/80 text-purple-400 border border-purple-500/40 text-[10px] font-black rounded uppercase">🏦 NetBank</span>;
      default:
        return <span className="px-2 py-0.5 bg-yellow-950/80 text-yellow-400 border border-yellow-500/40 text-[10px] font-black rounded uppercase">📱 UPI</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white">
            {isDriver ? 'Captain Trip Earnings & History' : 'Trip History & Receipts'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isDriver ? 'Track your per-ride net earnings, 10% platform commission, and completed trip receipts.' : 'View your past completed rides and download detailed receipts.'}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex bg-[#14171d] p-1.5 rounded-2xl border border-slate-800">
          {['all', 'completed', 'cancelled'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-4 py-2 rounded-xl text-xs font-black capitalize transition ${
                filterStatus === st
                  ? 'bg-yellow-400 text-black shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Driver Total Earnings Summary Banner */}
      {isDriver && (
        <div className="glass-panel p-5 rounded-3xl border border-yellow-400/40 shadow-2xl bg-gradient-to-r from-[#0d0f12] via-[#14171d] to-[#0d0f12] flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-yellow-400 text-black rounded-2xl shadow-lg shadow-yellow-400/20 font-black">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-extrabold uppercase tracking-wider">Total Net Captain Payout (90%)</div>
              <div className="text-3xl font-black text-yellow-400 tracking-tight">₹{netCaptainPayout.toFixed(2)}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Gross Rides Total: ₹{grossTotal.toFixed(2)} (10% platform fee deducted)</div>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <div className="text-xs text-slate-400 font-bold">Completed Rides</div>
            <div className="text-lg font-black text-white">{completedRides.length} Trips</div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Loading trip history...</div>
      ) : filteredRides.length === 0 ? (
        <div className="glass-panel p-12 rounded-3xl border border-slate-800 text-center text-slate-400 bg-[#0d0f12]">
          No trips found matching the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRides.map((ride) => {
            const riderFare = ride.fare || 0;
            const commFee = (riderFare * 0.10).toFixed(2);
            const netEarnings = (riderFare * 0.90).toFixed(2);

            return (
              <div
                key={ride.id}
                className="glass-panel p-5 rounded-3xl border border-yellow-500/10 shadow-xl bg-[#0d0f12] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 glass-panel-hover"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-0.5 bg-yellow-400 text-black font-black text-[10px] rounded uppercase tracking-wider">
                      {ride.rideType}
                    </span>
                    {getPaymentMethodBadge(ride.paymentMethod)}
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(ride.requestedAt).toLocaleDateString()} at {new Date(ride.requestedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {ride.status === 'completed' ? (
                      <span className="text-[11px] text-yellow-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                      </span>
                    ) : (
                      <span className="text-[11px] text-rose-400 font-bold flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Cancelled
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                    <div className="text-xs flex items-center gap-2 text-slate-200 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                      <span className="truncate">{ride.pickupAddress}</span>
                    </div>
                    <div className="text-xs flex items-center gap-2 text-slate-200 font-medium">
                      <Navigation className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">{ride.dropoffAddress}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end pt-3 md:pt-0 border-t md:border-t-0 border-slate-800">
                  <div className="text-right space-y-0.5">
                    {isDriver ? (
                      <>
                        <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                          Net Payout (90%)
                        </div>
                        <div className="text-2xl font-black text-yellow-400 tracking-tight">₹{netEarnings}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Fare: ₹{riderFare} | Fee (10%): -₹{commFee}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                          Total Fare
                        </div>
                        <div className="text-2xl font-black text-yellow-400 tracking-tight">₹{riderFare}</div>
                      </>
                    )}
                  </div>

                  {ride.status === 'completed' && (
                    <button
                      onClick={() => handleDownloadReceipt(ride)}
                      className="p-3 bg-[#14171d] hover:bg-slate-800 text-yellow-400 rounded-2xl border border-slate-800 transition shadow-md"
                      title="Download Receipt"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
