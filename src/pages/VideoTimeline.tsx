import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';
import { Play, Calendar, Clock, User } from 'lucide-react';

interface Video {
  id: string;
  title: string;
  thumbnail_url?: string; // We might not have this yet, using placeholder or video element
  created_at: string;
  user_id: string;
  users: {
    username: string;
    avatar_url: string | null;
  };
  duration?: string; // Optional
}

interface GroupedVideos {
  date: string;
  videos: Video[];
}

const VideoTimeline = () => {
  const [groupedVideos, setGroupedVideos] = useState<GroupedVideos[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      const { data, error } = await supabase
        .from('videos')
        .select(`
          id,
          title,
          created_at,
          user_id,
          users (
            username,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group by date
      const grouped: { [key: string]: Video[] } = {};
      data?.forEach((video: any) => {
        const date = new Date(video.created_at).toLocaleDateString();
        if (!grouped[date]) {
          grouped[date] = [];
        }
        grouped[date].push(video);
      });

      const result = Object.keys(grouped).map(date => ({
        date,
        videos: grouped[date]
      }));

      setGroupedVideos(result);
    } catch (error) {
      console.error('Error fetching videos:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-white mb-8 flex items-center">
        <Clock className="mr-3 h-8 w-8 text-orange-500" />
        时光回溯
      </h1>

      <div className="space-y-8">
        {groupedVideos.map((group) => (
          <div key={group.date} className="relative pl-8 border-l-2 border-slate-700">
            {/* Timeline Dot */}
            <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-orange-500 border-4 border-[#1a1a2e]"></div>
            
            <h2 className="text-xl font-bold text-gray-300 mb-4 flex items-center">
              <Calendar className="h-5 w-5 mr-2 text-slate-500" />
              {group.date}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {group.videos.map((video) => (
                <Link 
                  key={video.id} 
                  to={`/video/${video.id}`}
                  className="bg-slate-800 rounded-lg overflow-hidden hover:transform hover:scale-105 transition-all duration-300 shadow-lg group"
                >
                  <div className="aspect-video bg-black relative flex items-center justify-center">
                    {/* Placeholder for thumbnail since we don't strictly have one yet, or use video tag */}
                    <div className="text-gray-600">
                      <Play className="h-12 w-12 opacity-50 group-hover:opacity-100 transition-opacity text-orange-500" />
                    </div>
                    {/* Overlay Info */}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                      <p className="text-white font-medium truncate">{video.title}</p>
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <div className="flex items-center">
                        <User className="h-3 w-3 mr-1" />
                        {video.users?.username || 'Unknown'}
                      </div>
                      <span>{new Date(video.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}

        {groupedVideos.length === 0 && (
          <div className="text-center text-gray-500 py-12">
            暂无视频记录
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoTimeline;
