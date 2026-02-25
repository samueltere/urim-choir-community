import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { MemoryEntry } from '../types';
import { useAuth } from '../context/AuthContext';
import { Image, Video, FileAudio, Plus, Trash2, X, Loader2, PlayCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { uploadMedia } from '../lib/mediaUpload';

export const MemoriesTab: React.FC = () => {
  const { profile } = useAuth();
  const [memories, setMemories] = useState<MemoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [newMemory, setNewMemory] = useState({
    title: '',
    caption: '',
    file: null as File | null,
    type: 'image' as 'image' | 'video' | 'audio'
  });

  useEffect(() => {
    const q = query(collection(db, 'memories'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MemoryEntry));
      setMemories(docs);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newMemory.file) return;
    setUploading(true);

    try {
      const mediaUrl = await uploadMedia(newMemory.file, {
        cloudinaryFolder: `urim-choir/memories/${profile.uid}`,
        firebasePath: `memories/${profile.uid}/${Date.now()}_${newMemory.file.name}`
      });

      await addDoc(collection(db, 'memories'), {
        title: newMemory.title,
        caption: newMemory.caption,
        mediaUrl,
        mediaType: newMemory.type,
        createdAt: serverTimestamp(),
        userId: profile.uid,
        userName: profile.name
      });

      toast.success('Memory shared!');
      setShowAddModal(false);
      setNewMemory({ title: '', caption: '', file: null, type: 'image' });
    } catch (error: any) {
      toast.error('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, userId: string) => {
    if (profile?.uid !== userId) return;
    if (!confirm('Are you sure you want to delete this memory?')) return;

    try {
      await deleteDoc(doc(db, 'memories', id));
      toast.success('Memory deleted');
    } catch (error: any) {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="pb-24 px-4 pt-4">
      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin text-urim-primary" /></div>
        ) : (
          memories.map(memory => (
            <motion.div 
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              key={memory.id} 
              className="android-card border-none shadow-xl shadow-urim-primary/5"
            >
              <div className="relative aspect-square bg-slate-100 flex items-center justify-center overflow-hidden">
                {memory.mediaType === 'image' && (
                  <img src={memory.mediaUrl} alt={memory.title} className="w-full h-full object-cover" />
                )}
                {memory.mediaType === 'video' && (
                  <video src={memory.mediaUrl} controls className="w-full h-full object-cover" />
                )}
                {memory.mediaType === 'audio' && (
                  <div className="flex flex-col items-center gap-2">
                    <FileAudio size={48} className="text-urim-primary" />
                    <audio src={memory.mediaUrl} controls className="w-full px-4" />
                  </div>
                )}
              </div>
              <div className="p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-lg">{memory.title}</h3>
                    <p className="text-xs text-slate-400 mb-2">Shared by {memory.userName}</p>
                  </div>
                  {profile?.uid === memory.userId && (
                    <button 
                      onClick={() => handleDelete(memory.id, memory.userId)}
                      className="text-red-500 p-2 hover:bg-red-50 rounded-full"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
                <p className="text-slate-600 text-sm">{memory.caption}</p>
              </div>
            </motion.div>
          ))
        )}
      </div>

      <button 
        onClick={() => setShowAddModal(true)}
        className="fixed bottom-24 right-6 w-14 h-14 bg-urim-primary text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 transition-transform z-20"
      >
        <Plus size={28} />
      </button>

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
                <h2 className="text-xl font-bold">Share a Memory</h2>
                <button onClick={() => setShowAddModal(false)}><X /></button>
              </div>

              <form onSubmit={handleUpload} className="space-y-4">
                <div className="flex gap-2">
                  {(['image', 'video', 'audio'] as const).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setNewMemory({...newMemory, type})}
                      className={`flex-1 py-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                        newMemory.type === type ? 'bg-urim-primary/10 border-urim-primary text-urim-primary' : 'border-slate-200 text-slate-400'
                      }`}
                    >
                      {type === 'image' && <Image size={20} />}
                      {type === 'video' && <Video size={20} />}
                      {type === 'audio' && <FileAudio size={20} />}
                      <span className="text-[10px] font-bold uppercase">{type}</span>
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Title</label>
                  <input 
                    className="input-field"
                    value={newMemory.title}
                    onChange={e => setNewMemory({...newMemory, title: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Caption</label>
                  <textarea 
                    className="input-field h-24"
                    value={newMemory.caption}
                    onChange={e => setNewMemory({...newMemory, caption: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Media File</label>
                  <input 
                    type="file" 
                    accept={newMemory.type === 'image' ? 'image/*' : newMemory.type === 'video' ? 'video/*' : 'audio/*'}
                    className="hidden"
                    id="media-upload"
                    onChange={e => setNewMemory({...newMemory, file: e.target.files?.[0] || null})}
                  />
                  <label 
                    htmlFor="media-upload"
                    className="flex items-center gap-2 p-4 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50"
                  >
                    <Plus className="text-slate-400" />
                    <span className="text-sm text-slate-600">
                      {newMemory.file ? newMemory.file.name : `Select ${newMemory.type}`}
                    </span>
                  </label>
                </div>

                <button 
                  disabled={uploading}
                  className="w-full btn-primary py-4 rounded-2xl flex items-center justify-center gap-2"
                >
                  {uploading ? <Loader2 className="animate-spin" /> : 'Share Memory'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
