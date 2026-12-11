import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Car, User, Mail, Lock, Phone, AlertCircle, Sparkles, Eye, EyeOff, ShieldCheck, ArrowRight, Zap, Shield } from 'lucide-react';

interface LoginPageProps {
  onSuccess?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess }) => {
  const { login, signup, loginAsDemoRider, loginAsDemoDriver } = useAuth();
  
  const [isLoginTab, setIsLoginTab] = useState(true);
  const [role, setRole] = useState<'rider' | 'driver'>('rider');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  // Driver fields
  const [vehicleMake, setVehicleMake] = useState('RideEasy Bike');
  const [vehicleModel, setVehicleModel] = useState('Pulsar 150');
  const [plateNumber, setPlateNumber] = useState('KA-01-EA-9922');
  const [licenseNumber, setLicenseNumber] = useState('DL-908123-KA');

  // Preview card selection on left hero
  const [previewRideType, setPreviewRideType] = useState<'bike' | 'auto' | 'cab'>('bike');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLoginTab) {
        await login(email, password);
      } else {
        await signup({
          name,
          email,
          password,
          role,
          phone,
          vehicleMake: role === 'driver' ? vehicleMake : undefined,
          vehicleModel: role === 'driver' ? vehicleModel : undefined,
          plateNumber: role === 'driver' ? plateNumber : undefined,
          licenseNumber: role === 'driver' ? licenseNumber : undefined,
        });
      }
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoRider = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginAsDemoRider();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError('Failed to log in as demo rider.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoDriver = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginAsDemoDriver();
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError('Failed to log in as demo captain.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#090a0c] text-slate-100 flex flex-col lg:flex-row overflow-hidden font-sans">
      
      {/* LEFT SIDE: Hero Section & Animated Map Graphics */}
      <div className="lg:w-1/2 relative bg-gradient-to-br from-[#0c0e12] via-[#11141b] to-[#090a0c] p-8 lg:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80 min-h-[520px] lg:min-h-screen">
        
        {/* Top Brand Logo */}
        <div className="flex items-center gap-3 z-10">
          <div className="w-11 h-11 rounded-2xl bg-[#ffd60a] flex items-center justify-center text-black font-black shadow-lg shadow-yellow-500/20">
            <Car className="w-6 h-6 text-black" />
          </div>
          <span className="text-2xl font-black tracking-tight text-white flex items-center gap-1">
            Ride<span className="text-[#ffd60a]">Easy</span>
          </span>
        </div>

        {/* Hero Tagline Heading */}
        <div className="my-8 z-10 max-w-lg space-y-3">
          <h1 className="text-4xl lg:text-5xl font-black text-white leading-tight tracking-tight">
            Get there faster.<br />
            <span className="text-[#ffd60a]">Earn on your own terms.</span>
          </h1>
          <p className="text-sm font-semibold text-slate-400">
            One app for riders and drivers. Safe, fast, and transparent ride hailing across India.
          </p>
        </div>

        {/* Interactive Map Visual with Route & Arriving Badge */}
        <div className="relative my-auto w-full h-[260px] rounded-3xl bg-[#090a0c]/80 border border-slate-800/90 overflow-hidden shadow-2xl p-4 flex items-center justify-center">
          
          {/* Subtle Grid Backdrop */}
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#ffd60a_1px,transparent_1px)] [background-size:24px_24px]"></div>

          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 500 250" fill="none">
            {/* Glowing Yellow Route Line */}
            <path
              d="M 60 210 C 140 210, 150 140, 240 140 C 330 140, 360 40, 440 40"
              stroke="#ffd60a"
              strokeWidth="6"
              strokeLinecap="round"
              className="drop-shadow-[0_0_12px_rgba(255,214,10,0.6)]"
            />
            {/* Start Pin Dot */}
            <circle cx="60" cy="210" r="8" fill="#ffffff" stroke="#ffd60a" strokeWidth="4" />

            {/* Destination Pin Marker */}
            <g transform="translate(425, 10)">
              <path
                d="M15 0C6.7 0 0 6.7 0 15c0 10.5 15 25 15 25s15-14.5 15-25c0-8.3-6.7-15-15-15z"
                fill="#ffd60a"
                stroke="#000000"
                strokeWidth="2"
              />
              <circle cx="15" cy="15" r="5" fill="#000000" />
            </g>
          </svg>

          {/* Animated Rider Icon along Path */}
          <div className="absolute left-[34%] top-[42%] translate-x-[-50%] translate-y-[-50%] flex flex-col items-center animate-pulse">
            <div className="w-12 h-12 rounded-2xl bg-[#ffd60a] border-2 border-black flex items-center justify-center shadow-2xl shadow-yellow-400/40">
              <Zap className="w-6 h-6 text-black fill-black" />
            </div>
          </div>

          {/* Floating Arrival Status Badge */}
          <div className="absolute left-[45%] top-[56%] bg-[#ffd60a] text-black px-4 py-2 rounded-2xl font-black text-xs shadow-2xl flex items-center gap-2 border border-black/20">
            <span className="w-2 h-2 rounded-full bg-black animate-ping"></span>
            <span>Captain arriving in <strong>3 min • 0.8 km</strong></span>
          </div>

        </div>

        {/* Bottom Left "Where to?" Booking Preview Card */}
        <div className="z-10 bg-[#0d0f12]/95 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-3 mt-4">
          <div className="text-xs font-black uppercase text-slate-400 tracking-wider">Where to?</div>
          
          <div className="grid grid-cols-3 gap-2">
            {[
              { type: 'bike', label: 'Bike', price: '₹48' },
              { type: 'auto', label: 'Auto', price: '₹72' },
              { type: 'cab', label: 'Cab', price: '₹110' },
            ].map((option) => (
              <button
                key={option.type}
                type="button"
                onClick={() => setPreviewRideType(option.type as any)}
                className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between ${
                  previewRideType === option.type
                    ? 'bg-[#ffd60a] border-[#ffd60a] text-black shadow-lg font-black'
                    : 'bg-[#14171d] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="text-xs font-bold">{option.label}</span>
                <span className="text-lg font-black tracking-tight mt-1">{option.price}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="w-full py-3 bg-white text-black hover:bg-slate-200 font-black text-xs rounded-xl shadow-lg transition uppercase tracking-wider"
          >
            Book {previewRideType.toUpperCase()}
          </button>
        </div>

      </div>

      {/* RIGHT SIDE: Authentication Form Panel */}
      <div className="lg:w-1/2 bg-[#090a0c] p-8 lg:p-16 flex flex-col justify-center items-center min-h-screen">
        <div className="w-full max-w-md space-y-6">
          
          {/* Header */}
          <div className="space-y-2 text-left">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-[#ffd60a] flex items-center justify-center text-black font-black">
                <Car className="w-4 h-4 text-black" />
              </div>
              <span className="text-lg font-black text-white">RideEasy</span>
            </div>
            
            <h2 className="text-3xl font-black text-white tracking-tight">Welcome back</h2>
            <p className="text-xs text-slate-400">Sign in to book a ride or start earning.</p>
          </div>

          {/* Tab Switcher: Sign In vs Create Account */}
          <div className="flex bg-[#14171d] p-1.5 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => { setIsLoginTab(true); setError(null); }}
              className={`flex-1 py-3 rounded-xl font-black text-xs transition ${
                isLoginTab ? 'bg-[#ffd60a] text-black shadow-lg' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsLoginTab(false); setError(null); }}
              className={`flex-1 py-3 rounded-xl font-black text-xs transition ${
                !isLoginTab ? 'bg-[#ffd60a] text-black shadow-lg' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3 bg-rose-950/80 border border-rose-500/50 rounded-2xl text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {!isLoginTab && (
              <>
                {/* Account Role Selector */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Account Role</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('rider')}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition ${
                        role === 'rider'
                          ? 'border-[#ffd60a] bg-[#ffd60a]/10 text-[#ffd60a] font-black'
                          : 'border-slate-800 bg-[#14171d] text-slate-400'
                      }`}
                    >
                      <User className="w-4 h-4 text-[#ffd60a]" />
                      <div>
                        <div className="text-xs font-black text-white">Rider</div>
                        <div className="text-[10px] text-slate-400">Book rides</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole('driver')}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 transition ${
                        role === 'driver'
                          ? 'border-[#ffd60a] bg-[#ffd60a]/10 text-[#ffd60a] font-black'
                          : 'border-slate-800 bg-[#14171d] text-slate-400'
                      }`}
                    >
                      <Car className="w-4 h-4 text-[#ffd60a]" />
                      <div>
                        <div className="text-xs font-black text-white">Captain</div>
                        <div className="text-[10px] text-slate-400">Drive & earn</div>
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Full Name</label>
                  <div className="relative mt-1">
                    <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full bg-[#14171d] border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#ffd60a] transition"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Email Address</label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#14171d] border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#ffd60a] transition"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Password</label>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#14171d] border border-slate-800 rounded-xl pl-10 pr-10 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#ffd60a] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!isLoginTab && (
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Phone Number</label>
                <div className="relative mt-1">
                  <Phone className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-[#14171d] border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#ffd60a] transition"
                  />
                </div>
              </div>
            )}

            {!isLoginTab && role === 'driver' && (
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div className="text-[10px] font-black text-[#ffd60a] uppercase tracking-wider">Captain Vehicle Specs</div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Vehicle Make"
                    value={vehicleMake}
                    onChange={(e) => setVehicleMake(e.target.value)}
                    className="bg-[#14171d] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Model"
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    className="bg-[#14171d] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Plate #"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    className="bg-[#14171d] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase"
                  />
                  <input
                    type="text"
                    placeholder="License #"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    className="bg-[#14171d] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#ffd60a] hover:bg-yellow-300 text-black font-black text-sm rounded-2xl shadow-xl transition flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <span>{isLoginTab ? 'Sign In' : 'Create Account'}</span>
              )}
            </button>
          </form>

          {/* Try a Demo Account Divider & Shortcuts */}
          <div className="space-y-4 pt-4 border-t border-slate-800/80">
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-3 text-[10px] text-slate-500 uppercase font-black tracking-widest">
                Try a demo account
              </span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleDemoRider}
                disabled={loading}
                className="py-3 bg-[#14171d] hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-black transition text-center"
              >
                Demo Rider
              </button>
              <button
                type="button"
                onClick={handleDemoDriver}
                disabled={loading}
                className="py-3 bg-[#14171d] hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-xl text-xs font-black transition text-center"
              >
                Demo Driver
              </button>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-500">
            By continuing you agree to the <span className="underline cursor-pointer hover:text-slate-400">Terms and Privacy Policy</span>
          </div>

        </div>
      </div>

    </div>
  );
};
