import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Loader2, Image as ImageIcon, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Image {
  id: string;
  title: string;
  file_path: string;
  created_at: string;
  user_id: string;
  users: {
    username: string;
    avatar_url: string | null;
  };
}

const Gallery = () => {
  const { user } = useAuth();
  const [images, setImages] = useState<Image[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin check
  const isAdmin = user?.email === 'admin@pfans.com' || user?.user_metadata?.username === 'pc';

  useEffect(() => {
    fetchImages();
  }, []);

  const fetchImages = async () => {
    try {
      const { data, error } = await supabase
        .from('images')
        .select(`
          id,
          title,
          file_path,
          created_at,
          user_id,
          users (
            username,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setImages((data as any) || []);
    } catch (error) {
      console.error('Error fetching images:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteImage = async (id: string) => {
    if (!confirm('确定要删除这张图片吗？')) return;
    try {
      const { error } = await supabase.from('images').delete().eq('id', id);
      if (error) throw error;
      setImages(images.filter(img => img.id !== id));
    } catch (error) {
      console.error('Error deleting image:', error);
      alert('删除失败');
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return '刚刚';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}分钟前`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}天前`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}个月前`;
    return `${Math.floor(months / 12)}年前`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="animate-spin h-8 w-8 text-orange-500" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-white mb-6 flex items-center">
        <ImageIcon className="mr-3 h-8 w-8 text-orange-500" />
        图片画廊
      </h1>
      
      {images.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400 text-lg">暂无图片</p>
          <Link to="/upload" className="text-orange-500 hover:text-orange-400 mt-2 inline-block">
            去上传第一张图片
          </Link>
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {images.map((image) => (
            <div key={image.id} className="bg-slate-800 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all break-inside-avoid group">
              <div className="relative">
                <img 
                  src={image.file_path} 
                  alt={image.title}
                  className="w-full h-auto object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                {(isAdmin || user?.id === image.user_id) && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleDeleteImage(image.id);
                    }}
                    className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-red-600 rounded-full text-white opacity-0 group-hover:opacity-100 transition-all"
                    title="删除"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="h-8 w-8 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold overflow-hidden text-xs">
                      {image.users?.avatar_url ? (
                        <img src={image.users.avatar_url} alt={image.users.username} className="h-full w-full object-cover" />
                      ) : (
                        image.users?.username?.[0]?.toUpperCase() || 'U'
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-medium text-white truncate group-hover:text-orange-500 transition-colors">
                      {image.title}
                    </h3>
                    <div className="flex items-center text-xs text-gray-500 mt-1 space-x-2">
                      <span>{image.users?.username || 'Unknown User'}</span>
                      <span>•</span>
                      <span>{formatTimeAgo(image.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Gallery;
