import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check } from 'lucide-react';
import { api } from '@/lib/api';

interface AddUniversityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (universityName: string) => void;
  initialName?: string;
}

export default function AddUniversityModal({ isOpen, onClose, onSuccess, initialName = '' }: AddUniversityModalProps) {
  const [name, setName] = useState(initialName);
  const [shortName, setShortName] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [similarInstitutions, setSimilarInstitutions] = useState<any[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSimilarInstitutions([]);

    try {
      const response: any = await api.post('/universities', {
        name,
        shortName,
        city,
        state,
        country
      });

      if (response.success) {
        setSubmitted(true);
      }
    } catch (err: any) {
      if (err.response?.status === 409) {
        setError(err.response.data.message || 'Similar institution already exists');
        if (err.response.data.similar) {
          setSimilarInstitutions(err.response.data.similar);
        }
      } else {
        setError('Failed to add university. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  if (submitted) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-[#101014] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl p-6 flex flex-col items-center text-center space-y-4"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
            <Check size={32} className="stroke-[3]" />
          </div>
          
          <h3 className="text-lg font-bold text-[#FAFAFA]">Request Submitted!</h3>
          
          <p className="text-xs text-[#A1A1AA] leading-relaxed max-w-xs">
            Your request to add <strong className="text-white">"{name}"</strong> has been successfully sent to coderyx admins for review.
          </p>
          
          <p className="text-[10px] text-zinc-500 italic leading-relaxed">
            You can proceed with your onboarding now. This university will remain private on your profile until it's verified.
          </p>

          <button
            onClick={() => {
              onSuccess(name);
              setSubmitted(false);
              onClose();
            }}
            className="w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-orange-500/20 transition-all"
          >
            Continue Onboarding
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-[#101014] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="flex justify-between items-center p-5 border-b border-white/5">
            <h3 className="text-[#FAFAFA] font-bold">Request New University</h3>
            <button onClick={onClose} className="text-[#A1A1AA] hover:text-white transition-colors" aria-label="Close" title="Close">
              <X size={18} />
            </button>
          </div>

          <div className="p-5 overflow-y-auto max-h-[70vh]">
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {error}
                {similarInstitutions.length > 0 && (
                  <div className="mt-2 space-y-2">
                    <p className="font-bold text-white">Did you mean one of these?</p>
                    {similarInstitutions.map((sim, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          onSuccess(sim.name);
                          onClose();
                        }}
                        className="w-full text-left p-2 bg-white/5 rounded hover:bg-white/10 flex items-center justify-between"
                      >
                        <span>{sim.name}</span>
                        <Check size={14} className="text-emerald-500" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5 ml-1">University Name *</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#09090B] border border-white/5 text-[#FAFAFA] text-xs rounded-xl py-3 px-4 focus:border-orange-500 focus:outline-none transition-all"
                  placeholder="e.g. Indian Institute of Technology Delhi"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5 ml-1">Short Name (Optional)</label>
                <input
                  type="text"
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  className="w-full bg-[#09090B] border border-white/5 text-[#FAFAFA] text-xs rounded-xl py-3 px-4 focus:border-orange-500 focus:outline-none transition-all"
                  placeholder="e.g. IIT Delhi"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5 ml-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-[#09090B] border border-white/5 text-[#FAFAFA] text-xs rounded-xl py-3 px-4 focus:border-orange-500 focus:outline-none transition-all"
                    placeholder="e.g. New Delhi"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5 ml-1">State</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full bg-[#09090B] border border-white/5 text-[#FAFAFA] text-xs rounded-xl py-3 px-4 focus:border-orange-500 focus:outline-none transition-all"
                    placeholder="e.g. Delhi"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A1A1AA] mb-1.5 ml-1">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g. India"
                  title="Country"
                  className="w-full bg-[#09090B] border border-white/5 text-[#FAFAFA] text-xs rounded-xl py-3 px-4 focus:border-orange-500 focus:outline-none transition-all"
                />
              </div>

              <div className="pt-4 border-t border-white/5">
                <button
                  type="submit"
                  disabled={loading || !name}
                  className="w-full bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-orange-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Submitting Request...' : 'Submit Request'}
                </button>
                <p className="text-center text-[9px] text-[#A1A1AA] mt-2">
                  All requests are verified by admins before public listing.
                </p>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
