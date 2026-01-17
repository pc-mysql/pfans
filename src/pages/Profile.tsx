import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Loader2, Play, Trash2, Calendar, Edit2, Save, X } from 'lucide-react';
import AvatarUpload from '../components/AvatarUpload';

interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
}

interface Video {
  id: string;
  title: string;
  file_path: string;
  created_at: string;
  view_count: number;
}

const Profile = () => {
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Edit state
  const [editing, setEditing] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (userId) {
      fetchProfile();
      fetchUserVideos();
    }
  }, [userId]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setProfile(data);
      setNewUsername(data.username || '');
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleUpdateProfile = async () => {
    if (!profile || !newUsername.trim()) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ username: newUsername.trim() })
        .eq('id', profile.id);

      if (error) throw error;

      setProfile({ ...profile, username: newUsername.trim() });
      setEditing(false);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      alert('更新失败: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const updateAvatar = async (event: React.ChangeEvent<HTMLInputElement>, url: string) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({ avatar_url: url })
        .eq('id', userId);

      if (error) throw error;
      
      setProfile(prev => prev ? { ...prev, avatar_url: url } : null);
    } catch (error) {
      console.error('Error updating avatar:', error);
      alert('更新头像失败');
    }
  };

  const fetchUserVideos = async () => {
    try {
      const { data, error } = await supabase
        .from('videos')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVideos(data || []);
    } catch (error) {
      console.error('Error fetching user videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVideo = async (videoId: string, filePath: string) => {
    if (!confirm('确定要删除这个视频吗？此操作无法撤销。')) return;

    try {
      // Delete from storage
      // Extract path from public URL if necessary, but here we stored publicUrl. 
      // We need relative path for delete: userId/filename
      // Assuming public URL format: .../videos/userId/filename
      const url = new URL(filePath);
      const pathParts = url.pathname.split('/videos/');
      if (pathParts.length > 1) {
        const storagePath = pathParts[1]; // Should be userId/filename
        const { error: storageError } = await supabase.storage
          .from('videos')
          .remove([storagePath]);
        
        if (storageError) console.error('Error deleting file:', storageError);
      }

      // Delete from database
      const { error: dbError } = await supabase
        .from('videos')
        .delete()
        .eq('id', videoId);

      if (dbError) throw dbError;

      setVideos(prev => prev.filter(v => v.id !== videoId));
    } catch (error) {
      console.error('Error deleting video:', error);
      alert('删除失败，请稍后重试');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="animate-spin h-8 w-8 text-orange-500" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12 text-white">
        用户不存在
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Profile Header */}
      <div className="bg-slate-800 rounded-lg p-8 mb-8 shadow-lg">
        <div className="flex flex-col md:flex-row items-center">
          <div className="relative">
            {currentUser && currentUser.id === userId ? (
              <AvatarUpload
                url={profile.avatar_url}
                size={128}
                onUpload={updateAvatar}
                userId={userId || ''}
              />
            ) : (
              <div className="h-32 w-32 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold text-4xl overflow-hidden border-4 border-slate-700">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.username} className="h-full w-full object-cover" />
                ) : (
                  profile.username[0]?.toUpperCase() || 'U'
                )}
              </div>
            )}
          </div>
          <div className="mt-4 md:mt-0 md:ml-8 text-center md:text-left flex-1">
            <div className="flex items-center justify-center md:justify-start mb-2">
              {editing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="bg-slate-700 border border-slate-600 rounded px-3 py-1 text-white text-xl font-bold focus:outline-none focus:border-orange-500"
                  />
                  <button
                    onClick={handleUpdateProfile}
                    disabled={saving}
                    className="p-1 bg-green-600 text-white rounded hover:bg-green-700"
                  >
                    <Save className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => {
                      setEditing(false);
                      setNewUsername(profile.username);
                    }}
                    className="p-1 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <h1 className="text-3xl font-bold text-white">{profile.username}</h1>
                  {currentUser && currentUser.id === userId && (
                    <button
                      onClick={() => setEditing(true)}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      <Edit2 className="h-5 w-5" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {currentUser && currentUser.id === userId && (
              <p className="text-gray-400 text-sm mb-2">{profile.email}</p>
            )}
            <p className="text-gray-400 mt-2 flex items-center justify-center md:justify-start">
              <Calendar className="h-4 w-4 mr-2" />
              加入于 {new Date(profile.created_at).toLocaleDateString()}
            </p>
            <div className="mt-4 flex items-center space-x-6 justify-center md:justify-start">
              <div className="text-center md:text-left">
                <span className="block text-2xl font-bold text-white">{videos.length}</span>
                <span className="text-sm text-gray-400">视频</span>
              </div>
              {/* Add more stats like followers/following if implemented */}
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-xl font-bold text-white mb-6">上传的视频</h2>
      
      {videos.length === 0 ? (
        <div className="text-center py-12 bg-slate-800/50 rounded-lg">
          <p className="text-gray-400">暂无上传视频</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <div key={video.id} className="group relative">
              <Link to={`/video/${video.id}`}>
                <div className="bg-slate-800 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                  <div className="aspect-video bg-black relative">
                    <video 
                      src={video.file_path} 
                      className="w-full h-full object-cover"
                      preload="metadata"
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="bg-orange-600 rounded-full p-3">
                        <Play className="h-6 w-6 text-white fill-current" />
                      </div>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-lg font-medium text-white truncate group-hover:text-orange-500 transition-colors">
                      {video.title}
                    </h3>
                    <div className="flex items-center text-xs text-gray-500 mt-2 space-x-2">
                      <span>{video.view_count} 次观看</span>
                      <span>•</span>
                      <span>{new Date(video.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </Link>
              
              {currentUser && currentUser.id === userId && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handleDeleteVideo(video.id, video.file_path);
                  }}
                  className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 shadow-lg z-10"
                  title="删除视频"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Profile;
