import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { User, Car, Shield, Mail, Lock, Phone, AlertCircle, Sparkles } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { login, signup } = useAuth();
  const [isLoginTab, setIsLoginTab] = useState(true);
  const [role, setRole] = useState<'rider' | 'driver'>('rider');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  // Driver fields
  const [vehicleMake, setVehicleMake] = useState('RideEasy Auto');
  const [vehicleModel, setVehicleModel] = useState('TukTuk');
  const [plateNumber, setPlateNumber] = useState('KA-01-EA-9922');
  const [licenseNumber, setLicenseNumber] = useState('DL-908123');

  if (!isOpen) return null;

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
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Authentication failed. Please check inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090a0c]/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-[#0d0f12] border border-yellow-500/30 rounded-3xl p-6 md:p-8 shadow-2xl">
        
        {/* Tab Switchers */}
        <div className="flex bg-[#14171d] p-1.5 rounded-2xl mb-6 border border-slate-800">
          <button
            onClick={() => { setIsLoginTab(true); setError(null); }}
            className={`flex-1 py-2.5 rounded-xl font-extrabold text-xs transition ${
              isLoginTab ? 'bg-yellow-400 text-black shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsLoginTab(false); setError(null); }}
            className={`flex-1 py-2.5 rounded-xl font-extrabold text-xs transition ${
              !isLoginTab ? 'bg-yellow-400 text-black shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLoginTab && (
            <>
              {/* Role Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Select Account Role</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('rider')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition ${
                      role === 'rider'
                        ? 'border-yellow-400 bg-yellow-400/10 text-yellow-400 font-bold'
                        : 'border-slate-800 bg-[#14171d] text-slate-400'
                    }`}
                  >
                    <User className="w-5 h-5 text-yellow-400" />
                    <div>
                      <div className="font-extrabold text-sm text-slate-100">Rider</div>
                      <div className="text-[10px] text-slate-400">Book rides</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('driver')}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition ${
                      role === 'driver'
                        ? 'border-yellow-400 bg-yellow-400/10 text-yellow-400 font-bold'
                        : 'border-slate-800 bg-[#14171d] text-slate-400'
                    }`}
                  >
                    <Car className="w-5 h-5 text-yellow-400" />
                    <div>
                      <div className="font-extrabold text-sm text-slate-100">Captain</div>
                      <div className="text-[10px] text-slate-400">Drive & earn</div>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-3.5 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full bg-[#14171d] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-yellow-400"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3.5 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#14171d] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-yellow-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3.5 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#14171d] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-yellow-400"
              />
            </div>
          </div>

          {!isLoginTab && (
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-3.5 text-slate-500" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-[#14171d] border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-yellow-400"
                />
              </div>
            </div>
          )}

          {/* Extra fields for Driver signup */}
          {!isLoginTab && role === 'driver' && (
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div className="text-xs font-black text-yellow-400 uppercase tracking-wider">Captain Vehicle Details</div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Make (e.g. Rapido Bike)"
                  value={vehicleMake}
                  onChange={(e) => setVehicleMake(e.target.value)}
                  className="bg-[#14171d] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  placeholder="Model (e.g. Pulsar 150)"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  className="bg-[#14171d] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="License Plate"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  className="bg-[#14171d] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white uppercase font-mono"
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

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-3.5 bg-yellow-400 hover:bg-yellow-300 text-black font-black rounded-xl shadow-lg transition"
          >
            {loading ? 'Processing...' : isLoginTab ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <button
          onClick={onClose}
          className="mt-4 w-full text-center text-xs text-slate-500 hover:text-slate-300 font-semibold"
        >
          Cancel & Close
        </button>
      </div>
    </div>
  );
};
