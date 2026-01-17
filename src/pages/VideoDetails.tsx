import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Loader2, ThumbsUp, Share2, Calendar, Eye, Tag, Trash2 } from 'lucide-react';
import Comments from '../components/Comments';

interface Video {
  id: string;
  title: string;
  description: string;
  file_path: string;
  created_at: string;
  view_count: number;
  user_id: string;
  users: {
    username: string;
    avatar_url: string | null;
  };
  video_p_speeches: {
    p_speeches: {
      id: string;
      content: string;
    };
  }[];
  video_tags: {
    tags: {
      id: string;
      name: string;
    };
  }[];
}

const VideoDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Admin check
  const isAdmin = user?.email === 'admin@pfans.com' || user?.user_metadata?.username === 'pc';

  useEffect(() => {
    // Check for timestamp in URL query param 't'
    const timestamp = searchParams.get('t');
    if (timestamp && videoRef.current) {
      videoRef.current.currentTime = parseInt(timestamp);
      videoRef.current.play();
    }
  }, [searchParams, loading]); // Run when loading finishes and video is ready

  useEffect(() => {
    if (id) {
      fetchVideoDetails();
      fetchLikeStatus();
    }
  }, [id, user]);

  const fetchVideoDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('videos')
        .select(`
          *,
          users (
            username,
            avatar_url
          ),
          video_p_speeches (
            p_speeches (
              id,
              content
            )
          ),
          video_tags (
            tags (
              id,
              name
            )
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      setVideo(data as any);
    } catch (error) {
      console.error('Error fetching video:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLikeStatus = async () => {
    if (!id) return;

    // Get like count
    const { count } = await supabase
      .from('likes')
      .select('id', { count: 'exact', head: true })
      .eq('video_id', id);
    
    setLikeCount(count || 0);

    // Get user like status
    if (user) {
      const { data } = await supabase
        .from('likes')
        .select('id')
        .eq('video_id', id)
        .eq('user_id', user.id)
        .single();
      
      setLiked(!!data);
    }
  };

  const handleLike = async () => {
    if (!user || !id) return;

    try {
      if (liked) {
        await supabase
          .from('likes')
          .delete()
          .eq('video_id', id)
          .eq('user_id', user.id);
        setLikeCount(prev => prev - 1);
      } else {
        await supabase
          .from('likes')
          .insert({
            video_id: id,
            user_id: user.id
          });
        setLikeCount(prev => prev + 1);
      }
      setLiked(!liked);
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    alert('链接已复制到剪贴板！');
  };

  const handleDeleteVideo = async () => {
    if (!video || !user) return;
    if (!confirm('确定要删除这个视频吗？此操作不可撤销。')) return;

    try {
      // First delete related records (if no cascade) - Supabase usually handles this if configured, but to be safe or if storage needs deletion
      const { error } = await supabase.from('videos').delete().eq('id', video.id);

      if (error) throw error;

      alert('视频已删除');
      navigate('/');
    } catch (error) {
      console.error('Error deleting video:', error);
      alert('删除失败');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="animate-spin h-8 w-8 text-orange-500" />
      </div>
    );
  }

  if (!video) {
    return (
      <div className="text-center py-12 text-white">
        视频不存在或已被删除
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {/* Video Player */}
          <div className="aspect-video bg-black rounded-lg overflow-hidden shadow-xl">
            <video 
              ref={videoRef}
              src={video.file_path} 
              className="w-full h-full object-contain"
              controls
              autoPlay
            />
          </div>

          {/* Video Info */}
          <div className="mt-4">
            <h1 className="text-2xl font-bold text-white">{video.title}</h1>
            
            <div className="flex items-center justify-between mt-4 border-b border-slate-700 pb-4">
              <div className="flex items-center space-x-4">
                <Link to={`/profile/${video.user_id}`} className="flex items-center space-x-2 group">
                  <div className="h-10 w-10 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold overflow-hidden">
                    {video.users?.avatar_url ? (
                      <img src={video.users.avatar_url} alt={video.users.username} className="h-full w-full object-cover" />
                    ) : (
                      video.users?.username?.[0]?.toUpperCase() || 'U'
                    )}
                  </div>
                  <div className="text-sm">
                    <p className="text-white font-medium group-hover:text-orange-500 transition-colors">
                      {video.users?.username || 'Unknown User'}
                    </p>
                    <p className="text-gray-400">
                      {new Date(video.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
                {(isAdmin || user?.id === video.user_id) && (
                  <button
                    onClick={handleDeleteVideo}
                    className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                    title="删除视频"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="flex items-center space-x-4">
                <button 
                  onClick={handleLike}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-full transition-colors ${
                    liked 
                      ? 'bg-orange-600 text-white' 
                      : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
                  }`}
                >
                  <ThumbsUp className={`h-5 w-5 ${liked ? 'fill-current' : ''}`} />
                  <span>{likeCount}</span>
                </button>
                <button 
                  onClick={handleShare}
                  className="flex items-center space-x-2 px-4 py-2 rounded-full bg-slate-700 text-gray-300 hover:bg-slate-600 transition-colors"
                >
                  <Share2 className="h-5 w-5" />
                  <span>分享</span>
                </button>
              </div>
            </div>

            <div className="mt-4 bg-slate-800 rounded-lg p-4">
              {video.video_p_speeches && video.video_p_speeches.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4 pb-4 border-b border-slate-700">
                  <div className="flex items-center text-orange-500 mr-2">
                    <Tag className="h-4 w-4 mr-1" />
                    <span className="text-sm font-medium">精彩语录:</span>
                  </div>
                  {video.video_p_speeches.map((item, index) => (
                    <span 
                      key={index}
                      className="px-2 py-1 bg-slate-700 text-orange-400 rounded-full text-xs font-medium border border-slate-600"
                    >
                      {item.p_speeches?.content}
                    </span>
                  ))}
                </div>
              )}

              {video.video_tags && video.video_tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4 pb-4 border-b border-slate-700">
                  <div className="flex items-center text-blue-500 mr-2">
                    <Tag className="h-4 w-4 mr-1" />
                    <span className="text-sm font-medium">标签:</span>
                  </div>
                  {video.video_tags.map((item, index) => (
                    <span 
                      key={index}
                      className="px-2 py-1 bg-slate-700 text-blue-400 rounded-full text-xs font-medium border border-slate-600"
                    >
                      {item.tags?.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center space-x-4 text-sm text-gray-400 mb-2">
                <span className="flex items-center">
                  <Eye className="h-4 w-4 mr-1" />
                  {video.view_count} 次观看
                </span>
                <span className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  {new Date(video.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-gray-300 whitespace-pre-wrap">
                {video.description || '暂无描述'}
              </p>
            </div>
          </div>

          {/* Comments Section */}
          <div className="mt-8">
            <Comments videoId={id || ''} />
          </div>
        </div>

        {/* Sidebar - Related Videos (Placeholder for now) */}
        <div className="lg:col-span-1">
          <h2 className="text-xl font-bold text-white mb-4">相关推荐</h2>
          <div className="space-y-4">
            <div className="bg-slate-800 rounded-lg p-4 text-center text-gray-400">
              更多推荐功能开发中...
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoDetails;
