import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import { LoginPage } from './components/Auth/LoginPage';
import { RiderDashboard } from './components/Rider/RiderDashboard';
import { ActiveTripView } from './components/Rider/ActiveTripView';
import { DriverDashboard } from './components/Driver/DriverDashboard';
import { TripHistoryView } from './components/History/TripHistoryView';
import { Car, User, Clock, LogOut, Navigation } from 'lucide-react';

const AppContent: React.FC = () => {
  const { user, logout } = useAuth();
  const { isConnected } = useSocket();

  const [activeTab, setActiveTab] = useState<'home' | 'driver' | 'history'>('home');
  const [activeRide, setActiveRide] = useState<any | null>(null);

  // Set default tab based on user role
  useEffect(() => {
    if (user?.role === 'driver') {
      setActiveTab('driver');
    } else if (user?.role === 'rider') {
      setActiveTab('home');
    }
  }, [user]);

  // Check for existing active ride on mount for rider only
  useEffect(() => {
    if (user && user.role !== 'driver') {
      checkActiveRide();
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    setActiveTab('home');
    setActiveRide(null);
  };

  const checkActiveRide = async () => {
    try {
      const res = await axios.get('/api/rides/active');
      if (res.data.ride) {
        setActiveRide(res.data.ride);
      }
    } catch (err) {
      console.error('Failed to check active ride:', err);
    }
  };

  const handleRideRequested = (newRide: any) => {
    setActiveRide(newRide);
  };

  // If user is not logged in, render the custom split-screen Login Page
  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-[#090a0c] text-slate-100 flex flex-col font-sans">
      
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0d0f12]/90 backdrop-blur-md border-b border-yellow-500/20 px-4 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab(user.role === 'driver' ? 'driver' : 'home')}>
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#ffd60a] to-amber-500 flex items-center justify-center text-black font-black shadow-lg shadow-yellow-500/25">
              <Car className="w-6 h-6 text-black" />
            </div>
            <div>
              <div className="text-xl font-black tracking-tight text-white flex items-center gap-1">
                Ride<span className="text-[#ffd60a]">Easy</span>
              </div>
              <div className="text-[10px] text-slate-400 font-medium">Real-Time Bike, Auto & Cab Hailing</div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center gap-2 bg-[#14171d] p-1.5 rounded-2xl border border-slate-800">
            {user?.role !== 'driver' && (
              <button
                onClick={() => setActiveTab('home')}
                className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 ${
                  activeTab === 'home'
                    ? 'bg-yellow-400 text-black shadow-md shadow-yellow-400/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Navigation className="w-4 h-4" /> <span className="hidden sm:inline">Rider Dashboard</span><span className="sm:hidden">Rider</span>
              </button>
            )}

            {user?.role === 'driver' && (
              <button
                onClick={() => setActiveTab('driver')}
                className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 ${
                  activeTab === 'driver'
                    ? 'bg-yellow-400 text-black shadow-md shadow-yellow-400/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Car className="w-4 h-4" /> <span className="hidden sm:inline">Driver Console</span><span className="sm:hidden">Driver</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 ${
                activeTab === 'history'
                  ? 'bg-yellow-400 text-black shadow-md shadow-yellow-400/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Clock className="w-4 h-4" /> <span className="hidden sm:inline">Trip History</span><span className="sm:hidden">History</span>
            </button>
          </nav>

          {/* User Profile / Auth Button */}
          <div className="flex items-center gap-3">
            
            {/* Realtime Status Indicator */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-[#14171d] border border-slate-800 rounded-full text-[11px] font-semibold text-slate-400">
              {isConnected ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse"></span> Live Socket Connected
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span> Socket Offline
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-slate-100">{user.name}</div>
                <div className="text-[10px] text-yellow-400 font-bold uppercase tracking-wider">{user.role}</div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2.5 bg-[#14171d] hover:bg-slate-800 text-slate-400 hover:text-rose-400 rounded-xl border border-slate-800 transition"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6">
        {activeTab === 'history' ? (
          <TripHistoryView />
        ) : activeTab === 'driver' || user?.role === 'driver' ? (
          <DriverDashboard />
        ) : activeRide ? (
          <ActiveTripView
            ride={activeRide}
            onTripCompleted={() => setActiveRide(null)}
            onTripCancelled={() => setActiveRide(null)}
          />
        ) : (
          <RiderDashboard onRideRequested={handleRideRequested} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        <p>RideEasy Full-Stack Application • Express + React + Socket.io + Prisma + Stripe Integration</p>
      </footer>

    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <AppContent />
      </SocketProvider>
    </AuthProvider>
  );
};

