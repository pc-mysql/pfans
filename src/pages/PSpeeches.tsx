import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Plus, Tag, MessageSquare, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PSpeech {
  id: string;
  content: string;
  created_at: string;
  usage_count?: number; // Optional, needs to be calculated
  user_id?: string;
  users?: {
    username: string;
    avatar_url: string | null;
  };
}

const PSpeeches = () => {
  const { user } = useAuth();
  const [speeches, setSpeeches] = useState<PSpeech[]>([]);
  const [newSpeech, setNewSpeech] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSpeeches();
  }, []);

  const fetchSpeeches = async () => {
    try {
      // Fetch speeches
      console.log('Fetching speeches...');
      const { data, error } = await supabase
        .from('p_speeches')
        .select(`
          id,
          content,
          created_at,
          user_id
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      // Fetch user details separately to debug relationship
      const userIds = [...new Set(data?.map(s => s.user_id).filter(Boolean))];
      let usersMap: Record<string, any> = {};
      
      if (userIds.length > 0) {
        const { data: users, error: userError } = await supabase
          .from('users')
          .select('id, username, avatar_url')
          .in('id', userIds);
          
        if (!userError && users) {
          usersMap = users.reduce((acc, user) => ({ ...acc, [user.id]: user }), {});
        }
      }
      
      const processed = data?.map(s => ({
        ...s,
        users: s.user_id ? usersMap[s.user_id] : null
      }));

      console.log('Processed data:', processed);
      setSpeeches((processed as any) || []);
    } catch (err) {
      console.error('Error fetching speeches:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSpeech = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('请先登录');
      return;
    }
    if (!newSpeech.trim()) return;

    setAdding(true);
    setError(null);

    try {
      // 1. Insert the speech
      const { data: speechData, error: insertError } = await supabase
        .from('p_speeches')
        .insert({ 
          content: newSpeech.trim(),
          user_id: user.id
        })
        .select()
        .single();

      if (insertError) {
        if (insertError.code === '23505') { // Unique violation
          setError('这个精彩语录已经存在了');
        } else {
          throw insertError;
        }
        return;
      }

      // 2. Fetch user details separately since foreign key might be missing
      if (speechData) {
        const { data: userData } = await supabase
          .from('users')
          .select('username, avatar_url')
          .eq('id', user.id)
          .single();

        const newSpeechWithUser = {
          ...speechData,
          usage_count: 0,
          users: userData || { 
            username: user.user_metadata?.username || 'Unknown', 
            avatar_url: user.user_metadata?.avatar_url || null 
          }
        };

        setSpeeches([newSpeechWithUser, ...speeches]);
        setNewSpeech('');
      }
    } catch (err: any) {
      console.error('Error adding speech:', err);
      setError(err.message || '添加失败');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteSpeech = async (id: string) => {
    if (!user) return;
    if (!window.confirm('确定要删除这个精彩语录吗？删除后所有关联视频的这个标签也会消失。')) return;

    try {
      const { error } = await supabase
        .from('p_speeches')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setSpeeches(speeches.filter(s => s.id !== id));
    } catch (err: any) {
      console.error('Error deleting speech:', err);
      alert('删除失败: ' + err.message);
    }
  };

  const isAdmin = user?.email === 'admin@pfans.com' || user?.user_metadata?.username === 'pc';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center">
            <MessageSquare className="mr-3 h-8 w-8 text-orange-500" />
            精彩语录大赏
          </h1>
          <p className="mt-2 text-gray-400">收录无畏契约中的各种经典语录和黑话</p>
        </div>
      </div>

      {/* Add New Speech Form */}
      <div className="bg-slate-800 rounded-lg p-6 mb-8 shadow-lg border border-slate-700">
        <h2 className="text-xl font-semibold text-white mb-4">贡献新词</h2>
        <form onSubmit={handleAddSpeech} className="flex gap-4">
          <div className="flex-1">
            <input
              type="text"
              value={newSpeech}
              onChange={(e) => setNewSpeech(e.target.value)}
              placeholder="输入你听到的精彩语录..."
              className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all"
            />
            {error && <p className="mt-2 text-red-400 text-sm">{error}</p>}
          </div>
          <button
            type="submit"
            disabled={adding || !newSpeech.trim()}
            className="px-6 py-3 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
          >
            <Plus className="h-5 w-5 mr-2" />
            提交
          </button>
        </form>
      </div>

      {/* Speeches Grid */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">加载中...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {speeches.map((speech) => (
            <div 
              key={speech.id}
              className="bg-slate-800 rounded-lg p-6 hover:bg-slate-750 border border-slate-700 hover:border-orange-500/50 transition-all group relative"
            >
              {isAdmin && (
                <button
                  onClick={() => handleDeleteSpeech(speech.id)}
                  className="absolute top-2 right-2 p-1 text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="删除"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <div className="flex items-start justify-between mb-4">
                <Tag className="h-6 w-6 text-orange-500 opacity-75" />
                <span className="text-xs text-gray-500 bg-slate-900 px-2 py-1 rounded-full">
                  {speech.usage_count} 个视频相关
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2 break-words">
                {speech.content}
              </h3>
              <div className="flex items-center justify-between mt-4 border-t border-slate-700 pt-3">
                <div className="flex items-center">
                  {speech.users ? (
                    <Link to={`/profile/${speech.user_id}`} className="flex items-center group">
                      <div className="h-6 w-6 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold overflow-hidden border border-slate-600 group-hover:border-orange-500 transition-colors mr-2">
                        {speech.users.avatar_url ? (
                          <img src={speech.users.avatar_url} alt={speech.users.username} className="h-full w-full object-cover" />
                        ) : (
                          speech.users.username?.[0]?.toUpperCase() || 'U'
                        )}
                      </div>
                      <span className="text-xs text-gray-400 group-hover:text-orange-500 transition-colors">
                        {speech.users.username}
                      </span>
                    </Link>
                  ) : (
                    <span className="text-xs text-gray-500">匿名用户</span>
                  )}
                </div>
                <span className="text-xs text-gray-500">
                  {new Date(speech.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {!loading && speeches.length === 0 && (
        <div className="text-center py-12 text-gray-500 bg-slate-800/50 rounded-lg border border-dashed border-slate-700">
          <p>还没有精彩语录，快来贡献第一个吧！</p>
        </div>
      )}
    </div>
  );
};

export default PSpeeches;
