import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthScreen } from './components/AuthScreen';
import { LyricsTab } from './components/LyricsTab';
import { MemoriesTab } from './components/MemoriesTab';
import { Profile } from './components/Profile';
import { Logo } from './components/Logo';
import { Toaster } from 'react-hot-toast';
import { Music, Camera, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const MainApp = () => {
  const { user, profile, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<'lyrics' | 'memories' | 'profile'>('lyrics');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-10 h-10 border-4 border-urim-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-w-md mx-auto relative shadow-2xl">
      <header className="bg-white/80 backdrop-blur-md px-6 py-4 flex justify-between items-center border-b border-slate-100 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3">
          <Logo size={40} />
          <div>
            <h1 className="text-sm font-black text-urim-primary tracking-tight uppercase">Urim Choir</h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Hosanna Community</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-slate-900">{profile?.name}</p>
            <p className="text-[10px] text-urim-secondary font-bold uppercase">{profile?.role}</p>
          </div>
          <button
            onClick={() => setActiveTab('profile')}
            className="w-10 h-10 rounded-full overflow-hidden border-2 border-slate-100 hover:border-urim-primary transition-colors"
          >
            {profile?.photoURL || user?.photoURL ? (
              <img
                src={profile?.photoURL || user?.photoURL || ''}
                alt="Profile"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400">
                <UserIcon size={20} />
              </div>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'lyrics' ? (
            <motion.div key="lyrics" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <LyricsTab />
            </motion.div>
          ) : activeTab === 'memories' ? (
            <motion.div key="memories" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <MemoriesTab />
            </motion.div>
          ) : (
            <motion.div key="profile" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <Profile />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <nav className="bg-white border-t border-slate-100 px-6 py-3 flex justify-around items-center sticky bottom-0 z-30 pb-8">
        <button
          onClick={() => setActiveTab('lyrics')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'lyrics' ? 'text-urim-primary' : 'text-slate-400'}`}
        >
          <Music size={24} />
          <span className="text-[10px] font-bold uppercase">Lyrics</span>
          {activeTab === 'lyrics' && <motion.div layoutId="nav-dot" className="w-1.5 h-1.5 bg-urim-primary rounded-full" />}
        </button>
        <button
          onClick={() => setActiveTab('memories')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'memories' ? 'text-urim-primary' : 'text-slate-400'}`}
        >
          <Camera size={24} />
          <span className="text-[10px] font-bold uppercase">Memories</span>
          {activeTab === 'memories' && <motion.div layoutId="nav-dot" className="w-1.5 h-1.5 bg-urim-primary rounded-full" />}
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex flex-col items-center gap-1 transition-colors ${activeTab === 'profile' ? 'text-urim-primary' : 'text-slate-400'}`}
        >
          <UserIcon size={24} />
          <span className="text-[10px] font-bold uppercase">Profile</span>
          {activeTab === 'profile' && <motion.div layoutId="nav-dot" className="w-1.5 h-1.5 bg-urim-primary rounded-full" />}
        </button>
      </nav>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <>
        <MainApp />
        <Toaster
          position="top-center"
          toastOptions={{
            className: 'font-bold text-sm rounded-2xl shadow-2xl border border-slate-100',
            duration: 4000,
            style: {
              padding: '16px 24px',
            }
          }}
        />
      </>
    </AuthProvider>
  );
}
