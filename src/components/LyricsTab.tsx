import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { LyricEntry } from '../types';
import { useAuth } from '../context/AuthContext';
import { Music, Plus, Play, Pause, FileAudio, X, Loader2, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { uploadMedia } from '../lib/mediaUpload';

export const LyricsTab: React.FC = () => {
  const { profile } = useAuth();
  const [lyrics, setLyrics] = useState<LyricEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioRef] = useState(new Audio());

  const [newLyric, setNewLyric] = useState({
    titleAm: '',
    titleEn: '',
    lyrics: '',
    audioFile: null as File | null
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'lyrics'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LyricEntry));
      setLyrics(docs);
      setLoading(false);
    });
    return () => {
      unsubscribe();
      audioRef.pause();
    };
  }, []);

  const handlePlay = (url: string, id: string) => {
    if (playingId === id) {
      audioRef.pause();
      setPlayingId(null);
    } else {
      audioRef.src = url;
      audioRef.play();
      setPlayingId(id);
      audioRef.onended = () => setPlayingId(null);
    }
  };

  const handleAddLyric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || profile.role !== 'admin') return;
    setUploading(true);

    try {
      let audioUrl = '';
      if (newLyric.audioFile) {
        audioUrl = await uploadMedia(newLyric.audioFile, {
          cloudinaryFolder: 'urim-choir/lyrics-audio',
          firebasePath: `lyrics_audio/${Date.now()}_${newLyric.audioFile.name}`
        });
      }

      await addDoc(collection(db, 'lyrics'), {
        titleAm: newLyric.titleAm,
        titleEn: newLyric.titleEn,
        lyrics: newLyric.lyrics,
        audioUrl,
        createdAt: serverTimestamp(),
        createdBy: profile.uid
      });

      toast.success('Lyric added successfully');
      setShowAddModal(false);
      setNewLyric({ titleAm: '', titleEn: '', lyrics: '', audioFile: null });
    } catch (error: any) {
      toast.error('Failed to add lyric: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const filteredLyrics = lyrics.filter(l => 
    l.titleAm.toLowerCase().includes(searchQuery.toLowerCase()) || 
    l.titleEn.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="pb-24">
      <div className="sticky top-0 bg-slate-50/80 backdrop-blur-md p-4 z-10">
        <div className="relative group">
          <Search className="absolute left-4 top-4 text-slate-400 w-5 h-5 group-focus-within:text-urim-primary transition-colors" />
          <input
            type="text"
            placeholder="Search lyrics..."
            className="input-field pl-12 bg-white/50 backdrop-blur-sm border-none shadow-lg shadow-urim-primary/5"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="px-4 space-y-4">
        {profile?.role !== 'admin' && (
          <div className="bg-slate-100 text-slate-600 text-xs p-3 rounded-xl">
            Only admins can add lyrics. Admin is assigned during registration with promo code: URIM_ADMIN_2024.
          </div>
        )}
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin text-urim-primary" /></div>
        ) : (
          filteredLyrics.map(lyric => (
            <motion.div 
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={lyric.id} 
              className="android-card p-6 border-l-4 border-l-urim-primary"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-black text-slate-900 font-ethiopic tracking-tight">{lyric.titleAm}</h3>
                  <p className="text-xs font-bold text-urim-secondary uppercase tracking-widest mt-1">{lyric.titleEn}</p>
                </div>
                {lyric.audioUrl && (
                  <button 
                    onClick={() => handlePlay(lyric.audioUrl!, lyric.id)}
                    className="w-10 h-10 bg-urim-primary/10 rounded-full flex items-center justify-center text-urim-primary"
                  >
                    {playingId === lyric.id ? <Pause size={20} /> : <Play size={20} />}
                  </button>
                )}
              </div>
              <div className="mt-4 text-slate-700 whitespace-pre-wrap font-ethiopic text-sm leading-relaxed">
                {lyric.lyrics}
              </div>
            </motion.div>
          ))
        )}
      </div>

      {profile?.role === 'admin' && (
        <button 
          onClick={() => setShowAddModal(true)}
          className="fixed bottom-24 right-6 w-14 h-14 bg-urim-primary text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 transition-transform z-20"
        >
          <Plus size={28} />
        </button>
      )}

      <AnimatePresence>
        {showAddModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4"
          >
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Add New Lyric</h2>
                <button onClick={() => setShowAddModal(false)}><X /></button>
              </div>

              <form onSubmit={handleAddLyric} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Amharic Title</label>
                  <input 
                    className="input-field font-ethiopic"
                    value={newLyric.titleAm}
                    onChange={e => setNewLyric({...newLyric, titleAm: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">English Title</label>
                  <input 
                    className="input-field"
                    value={newLyric.titleEn}
                    onChange={e => setNewLyric({...newLyric, titleEn: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Lyrics (Amharic)</label>
                  <textarea 
                    className="input-field font-ethiopic h-32"
                    value={newLyric.lyrics}
                    onChange={e => setNewLyric({...newLyric, lyrics: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Audio File (MP3)</label>
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="audio/mp3"
                      className="hidden"
                      id="audio-upload"
                      onChange={e => setNewLyric({...newLyric, audioFile: e.target.files?.[0] || null})}
                    />
                    <label 
                      htmlFor="audio-upload"
                      className="flex items-center gap-2 p-4 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50"
                    >
                      <FileAudio className="text-slate-400" />
                      <span className="text-sm text-slate-600">
                        {newLyric.audioFile ? newLyric.audioFile.name : 'Select MP3 file'}
                      </span>
                    </label>
                  </div>
                </div>

                <button 
                  disabled={uploading}
                  className="w-full btn-primary py-4 rounded-2xl flex items-center justify-center gap-2"
                >
                  {uploading ? <Loader2 className="animate-spin" /> : 'Upload Lyric'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
