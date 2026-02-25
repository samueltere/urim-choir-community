import React, { useState } from 'react';
import { auth, db } from '../lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { UserRole } from '../types';
import { Logo } from './Logo';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Phone, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const ADMIN_PROMO_CODE = (import.meta.env.VITE_ADMIN_PROMO_CODE || '4321').trim().toLowerCase();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [otpExpiresAt, setOtpExpiresAt] = useState<number>(0);
  const [enteredOtp, setEnteredOtp] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    promoCode: ''
  });

  const createUserProfile = async (uid: string) => {
    const role: UserRole = formData.promoCode.trim().toLowerCase() === ADMIN_PROMO_CODE ? 'admin' : 'user';
    await setDoc(doc(db, 'users', uid), {
      uid,
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      role,
      isVerified: true
    });
  };

  const sendOtpEmail = async (email: string, otp: string) => {
    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID || 'service_0dh05da';
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'template_f1avdrj';
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'VL5AS95VWJZed8TJm';

    if (!serviceId || !templateId || !publicKey) {
      throw new Error('OTP email service is not configured.');
    }

    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          email,
          passcode: otp,
          time: '10 minutes',
          to_email: email,
          otp_code: otp,
          app_name: 'Urim Choir Community'
        }
      })
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Failed to send OTP email: ${text || response.status}`);
    }
  };

  const startSignupOtp = async () => {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    await sendOtpEmail(formData.email, otp);
    setGeneratedOtp(otp);
    setOtpExpiresAt(Date.now() + 10 * 60 * 1000);
    setEnteredOtp('');
    setStep('otp');
    toast.success('Verification code sent to your email.');
  };

  const completeSignup = async () => {
    if (!generatedOtp || Date.now() > otpExpiresAt) {
      throw new Error('OTP expired. Please request a new code.');
    }
    if (enteredOtp.trim() !== generatedOtp) {
      throw new Error('Invalid verification code.');
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      await createUserProfile(userCredential.user.uid);
      toast.success('Account created successfully!');
    } catch (error: any) {
      if (error?.code === 'auth/email-already-in-use') {
        throw new Error('This email already has an account. Use Sign In. For admin promo, register with a new email.');
      }
      throw error;
    }

    setIsLogin(true);
    setStep('form');
    setGeneratedOtp('');
    setOtpExpiresAt(0);
    setEnteredOtp('');
    setFormData({
      email: formData.email,
      password: '',
      name: '',
      phone: '',
      promoCode: ''
    });
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, formData.email, formData.password);
        toast.success('Welcome back!');
      } else if (step === 'form') {
        await startSignupOtp();
      } else {
        await completeSignup();
      }
    } catch (error: any) {
      toast.error(error?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen urim-gradient flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-[40px] shadow-2xl p-10 border border-white/20"
      >
        <div className="flex flex-col items-center mb-10">
          <Logo size={100} className="mb-6" />
          <h1 className="text-4xl font-black text-urim-primary tracking-tighter uppercase leading-none">Urim Choir</h1>
          <p className="text-slate-400 text-sm font-bold uppercase tracking-[0.2em] mt-2">Hosanna Community</p>
        </div>

        {!isLogin && step === 'form' && (
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-sm text-sky-700 mb-4">
            Registration uses OTP code sent to your email.
          </div>
        )}

        {!isLogin && step === 'otp' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-700 mb-4">
            Enter the 6-digit code sent to {formData.email}.
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {isLogin || step === 'form' ? (
            <>
              {!isLogin && (
                <>
                  <div className="relative">
                    <User className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Full Name"
                      className="input-field pl-11"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                    <input
                      type="tel"
                      placeholder="Phone Number"
                      className="input-field pl-11"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}

              <div className="relative">
                <Mail className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                <input
                  type="email"
                  placeholder="Email Address"
                  className="input-field pl-11"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                <input
                  type="password"
                  placeholder="Password"
                  className="input-field pl-11"
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>
              {!isLogin && (
                <div className="relative">
                  <ShieldCheck className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Admin Promo Code (Optional)"
                    className="input-field pl-11"
                    value={formData.promoCode}
                    onChange={e => setFormData({ ...formData, promoCode: e.target.value })}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Enter OTP Code"
                className="input-field pl-11"
                value={enteredOtp}
                onChange={e => setEnteredOtp(e.target.value)}
                required
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-urim-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-urim-bg transition-all shadow-lg shadow-urim-primary/20 disabled:opacity-70"
          >
            {loading ? <Loader2 className="animate-spin" /> : (isLogin ? 'Sign In' : (step === 'form' ? 'Send OTP' : 'Verify & Create Account'))}
            {!loading && <ArrowRight className="w-5 h-5" />}
          </button>

          {!isLogin && step === 'otp' && (
            <button
              type="button"
              onClick={async () => {
                setLoading(true);
                try {
                  await startSignupOtp();
                } catch (error: any) {
                  toast.error(error?.message || 'Failed to resend OTP');
                } finally {
                  setLoading(false);
                }
              }}
              className="w-full text-urim-primary font-bold text-sm"
            >
              Resend OTP
            </button>
          )}
        </form>

        <div className="mt-8 text-center">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setStep('form');
              setGeneratedOtp('');
              setOtpExpiresAt(0);
              setEnteredOtp('');
              setFormData({
                email: formData.email,
                password: '',
                name: '',
                phone: '',
                promoCode: ''
              });
            }}
            className="text-slate-600 text-sm"
          >
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <span className="text-urim-primary font-bold">{isLogin ? 'Sign Up' : 'Sign In'}</span>
          </button>
          <p className="text-[10px] text-slate-400 mt-3">Build: OTP-EMAILJS-2026-02-24</p>
        </div>
      </motion.div>
    </div>
  );
};
