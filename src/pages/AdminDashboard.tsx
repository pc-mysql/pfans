import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Users, Activity, ShieldAlert, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    onlineUsers: 0, // Users active in the last 15 minutes
    totalVideos: 0,
    totalImages: 0
  });

  useEffect(() => {
    checkAdmin();
  }, [user]);

  const checkAdmin = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    // Simple admin check (replace with your logic)
    if (user.email !== 'admin@pfans.com') {
      alert('无权访问');
      navigate('/');
      return;
    }
    fetchStats();
  };

  const fetchStats = async () => {
    try {
      // Total users
      const { count: userCount, error: userError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });
      
      if (userError) throw userError;

      // Online users (active in last 15 mins)
      const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { count: onlineCount, error: onlineError } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true })
        .gt('last_seen_at', fifteenMinsAgo);

      if (onlineError) throw onlineError;

      // Total videos
      const { count: videoCount } = await supabase
        .from('videos')
        .select('*', { count: 'exact', head: true });

      // Total images
      const { count: imageCount } = await supabase
        .from('images')
        .select('*', { count: 'exact', head: true });

      setStats({
        totalUsers: userCount || 0,
        onlineUsers: onlineCount || 0,
        totalVideos: videoCount || 0,
        totalImages: imageCount || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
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
      <h1 className="text-3xl font-bold text-white mb-8 flex items-center">
        <ShieldAlert className="mr-3 h-8 w-8 text-red-500" />
        管理员仪表盘
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Users */}
        <div className="bg-slate-800 rounded-lg p-6 shadow-lg border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">总注册用户</p>
              <h2 className="text-3xl font-bold text-white mt-2">{stats.totalUsers}</h2>
            </div>
            <div className="bg-blue-500/10 p-3 rounded-full">
              <Users className="h-6 w-6 text-blue-500" />
            </div>
          </div>
        </div>

        {/* Online Users */}
        <div className="bg-slate-800 rounded-lg p-6 shadow-lg border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">在线用户 (15分钟内)</p>
              <h2 className="text-3xl font-bold text-white mt-2">{stats.onlineUsers}</h2>
            </div>
            <div className="bg-green-500/10 p-3 rounded-full">
              <Activity className="h-6 w-6 text-green-500" />
            </div>
          </div>
        </div>

         {/* Total Content */}
         <div className="bg-slate-800 rounded-lg p-6 shadow-lg border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">总视频数</p>
              <h2 className="text-3xl font-bold text-white mt-2">{stats.totalVideos}</h2>
            </div>
             <div className="bg-orange-500/10 p-3 rounded-full">
              <Activity className="h-6 w-6 text-orange-500" />
            </div>
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 shadow-lg border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">总图片数</p>
              <h2 className="text-3xl font-bold text-white mt-2">{stats.totalImages}</h2>
            </div>
             <div className="bg-purple-500/10 p-3 rounded-full">
              <Activity className="h-6 w-6 text-purple-500" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
