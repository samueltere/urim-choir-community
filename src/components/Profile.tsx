import React, { useEffect, useState, useRef } from 'react';
import { auth, db } from '../lib/firebase';
import { updatePassword, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { User, Phone, Lock, Camera, Save, Loader2, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { uploadMedia } from '../lib/mediaUpload';

export const Profile: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    name: profile?.name || '',
    phone: profile?.phone || '',
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      name: profile?.name || '',
      phone: profile?.phone || ''
    }));
  }, [profile?.name, profile?.phone]);

  const [uploadingImage, setUploadingImage] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploadingImage(true);
    try {
      const photoURL = await uploadMedia(file, {
        cloudinaryFolder: `urim-choir/profiles/${user.uid}`,
        firebasePath: `profiles/${user.uid}`
      });
      
      // Update Auth Profile
      await updateProfile(user, { photoURL });
      
      // Update Firestore Profile
      await setDoc(doc(db, 'users', user.uid), { photoURL }, { merge: true });
      
      toast.success('Profile picture updated!');
    } catch (error: any) {
      toast.error('Failed to upload image: ' + error.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      // Update Firestore
      await setDoc(doc(db, 'users', user.uid), {
        name: formData.name,
        phone: formData.phone
      }, { merge: true });

      // Update Auth Display Name
      await updateProfile(user, { displayName: formData.name });

      // Update Password if provided
      if (formData.password) {
        if (formData.password !== formData.confirmPassword) {
          throw new Error('Passwords do not match');
        }
        await updatePassword(user, formData.password);
        toast.success('Password updated!');
      }

      toast.success('Profile updated successfully!');
      setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-10">
      <div className="flex flex-col items-center">
        <div className="relative">
          <div className="w-36 h-36 rounded-[40px] overflow-hidden bg-slate-100 border-4 border-white shadow-2xl relative urim-gradient p-1">
            <div className="w-full h-full rounded-[36px] overflow-hidden bg-white">
              {profile?.photoURL || user?.photoURL ? (
                <img 
                  src={profile?.photoURL || user?.photoURL || ''} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300">
                  <User size={56} />
                </div>
              )}
            </div>
            {uploadingImage && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-[36px]">
                <Loader2 className="text-white animate-spin" />
              </div>
            )}
          </div>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="absolute -bottom-2 -right-2 p-3 bg-urim-secondary text-white rounded-2xl shadow-xl hover:scale-110 transition-transform"
          >
            <Camera size={20} />
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*"
            onChange={handleImageUpload}
          />
        </div>
        <div className="text-center mt-6">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">{profile?.name}</h2>
          <p className="text-xs text-urim-primary uppercase tracking-[0.2em] font-black mt-1">{profile?.role}</p>
        </div>
      </div>

      <form onSubmit={handleUpdateProfile} className="space-y-6">
        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Personal Information</h3>
          
          <div className="relative">
            <User className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Full Name"
              className="input-field pl-11"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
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
              onChange={e => setFormData({...formData, phone: e.target.value})}
              required
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Security</h3>
          
          <div className="relative">
            <Lock className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
            <input
              type="password"
              placeholder="New Password (leave blank to keep current)"
              className="input-field pl-11"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
            />
          </div>

          {formData.password && (
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 text-slate-400 w-5 h-5" />
              <input
                type="password"
                placeholder="Confirm New Password"
                className="input-field pl-11"
                value={formData.confirmPassword}
                onChange={e => setFormData({...formData, confirmPassword: e.target.value})}
                required
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-urim-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-urim-bg transition-colors disabled:opacity-70"
        >
          {loading ? <Loader2 className="animate-spin" /> : <Save size={20} />}
          Save Changes
        </button>

        <button
          type="button"
          onClick={logout}
          className="w-full bg-slate-100 text-slate-500 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-urim-secondary hover:text-white transition-all"
        >
          <LogOut size={20} />
          Sign Out
        </button>
      </form>
    </div>
  );
};
