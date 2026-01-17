import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Loader2, Play } from 'lucide-react';

interface Video {
  id: string;
  title: string;
  file_path: string;
  created_at: string;
  view_count: number;
  users: {
    username: string;
    avatar_url: string | null;
  };
}

const Home = () => {
  const { category } = useParams();
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVideos();
  }, [category]);

  const fetchVideos = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('videos')
        .select(`
          id,
          title,
          file_path,
          created_at,
          view_count,
          users (
            username,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false });

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;

      if (error) throw error;
      setVideos((data as any) || []);
    } catch (error) {
      console.error('Error fetching videos:', error);
    } finally {
      setLoading(false);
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
      <h1 className="text-3xl font-bold text-white mb-6">
        {category ? 
          category === 'competitive' ? '排位赛' :
          category === 'unrated' ? '普通模式' :
          category === 'deathmatch' ? '死斗模式' :
          category === 'highlights' ? '精彩集锦' :
          category === 'tutorial' ? '教学视频' : category
          : '推荐录像'
        }
      </h1>
      
      {videos.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400 text-lg">暂无录像</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <Link key={video.id} to={`/video/${video.id}`} className="group">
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
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className="h-10 w-10 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold overflow-hidden">
                        {video.users?.avatar_url ? (
                          <img src={video.users.avatar_url} alt={video.users.username} className="h-full w-full object-cover" />
                        ) : (
                          video.users?.username?.[0]?.toUpperCase() || 'U'
                        )}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-medium text-white truncate group-hover:text-orange-500 transition-colors">
                        {video.title}
                      </h3>
                      <p className="text-sm text-gray-400 mt-1 truncate">
                        {video.users?.username || 'Unknown User'}
                      </p>
                      <div className="flex items-center text-xs text-gray-500 mt-2 space-x-2">
                        <span>{video.view_count} 次观看</span>
                        <span>•</span>
                        <span>{formatTimeAgo(video.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Home;
