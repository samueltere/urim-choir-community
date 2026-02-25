export type UserRole = 'admin' | 'user';

export interface UserProfile {
  uid: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  photoURL?: string;
}

export interface LyricEntry {
  id: string;
  titleAm: string;
  titleEn: string;
  lyrics: string;
  audioUrl?: string;
  createdAt: any;
  createdBy: string;
}

export interface MemoryEntry {
  id: string;
  title: string;
  caption: string;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'audio';
  createdAt: any;
  userId: string;
  userName: string;
}
