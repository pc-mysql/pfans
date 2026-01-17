import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Calendar, Plus, Save, Tag, X, ChevronDown, ChevronUp, Edit2, Trash2, Video, ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';

// Reuse constants from MatchReview
const COMMON_TAGS = [
  '枪法失误', '走位问题', '意识模糊', '技能空放', 
  '沟通不畅', '心态爆炸', '经济崩盘', '时机不对', '配合脱节'
];

interface MatchRound {
  id: string;
  round_score: string;
  description: string;
  tags: string[];
  video_id?: string;
  video_timestamp?: number;
  videos?: {
    id: string;
    title: string;
  };
}

interface UserVideo {
  id: string;
  title: string;
  created_at: string;
}

interface MatchReview {
  id: string;
  user_id: string;
  match_date: string;
  map_name: string;
  game_mode: string;
  agent_played: string;
  result: 'Win' | 'Loss' | 'Draw';
  kda: string;
  rank_score_change: number;
  tags: string[];
  notes: string;
  match_rounds?: MatchRound[];
  users?: {
    username: string;
    avatar_url: string | null;
  };
}

const MatchDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [review, setReview] = useState<MatchReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [userVideos, setUserVideos] = useState<UserVideo[]>([]);
  
  // Round Form State
  const [editingRoundId, setEditingRoundId] = useState<string | null>(null);
  const [showRoundForm, setShowRoundForm] = useState(false);
  const [roundForm, setRoundForm] = useState({
    my_score: '',
    enemy_score: '',
    description: '',
    newTag: '',
    tags: [] as string[],
    video_id: '',
    timestamp_str: '' // MM:SS format
  });

  // Admin check
  const isAdmin = user?.email === 'admin@pfans.com' || user?.user_metadata?.username === 'pc';
  const isOwner = user && review && user.id === review.user_id;

  useEffect(() => {
    if (id) {
      fetchReview();
    }
  }, [id]);

  useEffect(() => {
    if (user && review && isOwner) {
      fetchUserVideos();
    }
  }, [user, review]);

  const fetchUserVideos = async () => {
    try {
      const { data, error } = await supabase
        .from('videos')
        .select('id, title, created_at')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUserVideos(data || []);
    } catch (error) {
      console.error('Error fetching videos:', error);
    }
  };

  const fetchReview = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('match_reviews')
        .select(`
          *,
          users (
            username,
            avatar_url
          ),
          match_rounds (
            id,
            round_score,
            description,
            tags,
            video_id,
            video_timestamp,
            videos (
              id,
              title
            )
          )
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      setReview(data);
    } catch (error) {
      console.error('Error fetching review:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRound = async (roundId: string) => {
    if (!confirm('确定要删除这条回合记录吗？')) return;

    try {
      const { error } = await supabase
        .from('match_rounds')
        .delete()
        .eq('id', roundId);

      if (error) throw error;
      
      // Update local state
      if (review) {
        setReview({
          ...review,
          match_rounds: review.match_rounds?.filter(round => round.id !== roundId)
        });
      }
    } catch (error) {
      console.error('Error deleting round:', error);
      alert('删除回合记录失败');
    }
  };

  const handleAddRound = async () => {
    if (!review || !roundForm.my_score || !roundForm.enemy_score) return;

    const round_score = `${roundForm.my_score}-${roundForm.enemy_score}`;
    
    // Parse timestamp (MM:SS) to seconds
    let video_timestamp = null;
    if (roundForm.timestamp_str) {
      const parts = roundForm.timestamp_str.split(':');
      if (parts.length === 2) {
        video_timestamp = parseInt(parts[0]) * 60 + parseInt(parts[1]);
      } else if (parts.length === 1) {
        video_timestamp = parseInt(parts[0]);
      }
    }

    try {
      if (editingRoundId) {
        // Update existing round
        const { error } = await supabase
          .from('match_rounds')
          .update({
            round_score,
            description: roundForm.description,
            tags: roundForm.tags,
            video_id: roundForm.video_id || null,
            video_timestamp
          })
          .eq('id', editingRoundId);

        if (error) throw error;
      } else {
        // Insert new round
        const { error } = await supabase.from('match_rounds').insert({
          match_review_id: review.id,
          round_score,
          description: roundForm.description,
          tags: roundForm.tags,
          video_id: roundForm.video_id || null,
          video_timestamp
        });

        if (error) throw error;
      }

      // Refresh
      fetchReview();
      setRoundForm({
        my_score: '',
        enemy_score: '',
        description: '',
        newTag: '',
        tags: [],
        video_id: '',
        timestamp_str: ''
      });
      setShowRoundForm(false);
      setEditingRoundId(null);
    } catch (error) {
      console.error('Error saving round:', error);
      alert('保存回合记录失败');
    }
  };

  const handleEditRound = (round: MatchRound) => {
    const [my_score, enemy_score] = round.round_score.split('-');
    
    // Format timestamp
    let timestamp_str = '';
    if (round.video_timestamp) {
      const minutes = Math.floor(round.video_timestamp / 60);
      const seconds = round.video_timestamp % 60;
      timestamp_str = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    setRoundForm({
      my_score: my_score || '',
      enemy_score: enemy_score || '',
      description: round.description,
      newTag: '',
      tags: round.tags || [],
      video_id: round.video_id || '',
      timestamp_str
    });
    setEditingRoundId(round.id);
    setShowRoundForm(true);
  };

  const toggleRoundTag = (tag: string) => {
    if (roundForm.tags.includes(tag)) {
      setRoundForm({ ...roundForm, tags: roundForm.tags.filter(t => t !== tag) });
    } else {
      setRoundForm({ ...roundForm, tags: [...roundForm.tags, tag] });
    }
  };

  const handleAddRoundCustomTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && roundForm.newTag.trim()) {
      e.preventDefault();
      if (!roundForm.tags.includes(roundForm.newTag.trim())) {
        setRoundForm({ 
          ...roundForm, 
          tags: [...roundForm.tags, roundForm.newTag.trim()],
          newTag: ''
        });
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-white">加载中...</div>
      </div>
    );
  }

  if (!review) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">找不到对局记录</h1>
        <Link to="/" className="text-orange-500 hover:text-orange-400">返回首页</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center text-gray-400 hover:text-white mb-6 transition-colors"
      >
        <ArrowLeft className="h-5 w-5 mr-1" />
        返回
      </button>

      <div className="bg-slate-800 rounded-lg p-6 shadow-lg border-l-4 border-l-orange-500">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center space-x-4">
            <div className="flex-shrink-0">
              <Link to={`/profile/${review.user_id}`}>
                <div className="h-16 w-16 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold overflow-hidden border-2 border-slate-600 hover:border-orange-500 transition-colors">
                  {review.users?.avatar_url ? (
                    <img src={review.users.avatar_url} alt={review.users.username} className="h-full w-full object-cover" />
                  ) : (
                    review.users?.username?.[0]?.toUpperCase() || 'U'
                  )}
                </div>
              </Link>
            </div>
            <div>
              <div className="flex items-center mb-2">
                <Link to={`/profile/${review.user_id}`} className="text-xl font-bold text-white hover:text-orange-500 mr-3">
                  {review.users?.username || 'Unknown User'}
                </Link>
                <span className={`px-3 py-1 rounded text-sm font-bold ${
                  review.result === 'Win' ? 'bg-green-900/50 text-green-400' : 
                  review.result === 'Loss' ? 'bg-red-900/50 text-red-400' : 'bg-gray-700 text-gray-300'
                }`}>
                  {review.result === 'Win' ? '胜利' : review.result === 'Loss' ? '失败' : '平局'}
                </span>
              </div>
              <div className="text-gray-400 flex items-center space-x-3 text-sm">
                <span>{review.map_name}</span>
                <span>•</span>
                <span>{review.game_mode}</span>
                <span>•</span>
                <span>{review.agent_played}</span>
                <span>•</span>
                <span>{new Date(review.match_date).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-mono font-bold text-white mb-1">{review.kda}</div>
            <div className={`text-lg font-medium ${review.rank_score_change > 0 ? 'text-green-400' : 'text-red-400'}`}>
              {review.rank_score_change > 0 ? '+' : ''}{review.rank_score_change} RR
            </div>
          </div>
        </div>
        
        {review.tags && review.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {review.tags.map(tag => (
              <span key={tag} className="px-3 py-1 bg-slate-900 text-gray-300 rounded-full text-sm border border-slate-700">
                {tag}
              </span>
            ))}
          </div>
        )}

        {review.notes && (
          <div className="bg-slate-900/50 rounded-lg p-4 text-gray-300 whitespace-pre-wrap mb-8 border border-slate-700/50">
            <h3 className="text-sm font-bold text-gray-500 mb-2 uppercase tracking-wider">复盘笔记</h3>
            {review.notes}
          </div>
        )}

        {/* Rounds Section */}
        <div className="border-t border-slate-700 pt-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-white flex items-center">
              <Video className="h-5 w-5 mr-2 text-orange-500" />
              精彩回合 / 关键失误
            </h3>
            {(isAdmin || isOwner) && (
              <button 
                onClick={() => {
                  if (showRoundForm) {
                    setShowRoundForm(false);
                    setEditingRoundId(null);
                  } else {
                    setShowRoundForm(true);
                    setEditingRoundId(null);
                    setRoundForm({
                      my_score: '',
                      enemy_score: '',
                      description: '',
                      newTag: '',
                      tags: [],
                      video_id: '',
                      timestamp_str: ''
                    });
                  }
                }}
                className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors"
              >
                <Plus className="h-4 w-4 mr-1" />
                {showRoundForm ? '取消添加' : '添加回合记录'}
              </button>
            )}
          </div>

          {/* Add Round Form */}
          {showRoundForm && (
            <div className="bg-slate-900 rounded-lg p-6 mb-6 animate-fade-in border border-slate-700">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">比分 (我方 - 敌方)</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      value={roundForm.my_score}
                      onChange={(e) => setRoundForm({ ...roundForm, my_score: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white text-center focus:border-orange-500 focus:outline-none"
                      placeholder="5"
                    />
                    <span className="text-gray-400 font-bold">-</span>
                    <input
                      type="number"
                      value={roundForm.enemy_score}
                      onChange={(e) => setRoundForm({ ...roundForm, enemy_score: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white text-center focus:border-orange-500 focus:outline-none"
                      placeholder="8"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">描述</label>
                  <input
                    type="text"
                    value={roundForm.description}
                    onChange={(e) => setRoundForm({ ...roundForm, description: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white focus:border-orange-500 focus:outline-none"
                    placeholder="这一分发生了什么..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">关联视频</label>
                  <select
                    value={roundForm.video_id}
                    onChange={(e) => setRoundForm({ ...roundForm, video_id: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white focus:border-orange-500 focus:outline-none"
                  >
                    <option value="">选择视频 (可选)</option>
                    {userVideos.map(video => (
                      <option key={video.id} value={video.id}>
                        {video.title} ({new Date(video.created_at).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">视频时间点 (MM:SS)</label>
                  <input
                    type="text"
                    value={roundForm.timestamp_str}
                    onChange={(e) => setRoundForm({ ...roundForm, timestamp_str: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white focus:border-orange-500 focus:outline-none"
                    placeholder="例如 12:30"
                    disabled={!roundForm.video_id}
                  />
                </div>
              </div>
              
              <div className="mb-6">
                <label className="block text-sm text-gray-400 mb-2">标记</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {COMMON_TAGS.slice(0, 5).map(tag => (
                    <button
                      key={tag}
                      onClick={() => toggleRoundTag(tag)}
                      className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                        roundForm.tags.includes(tag)
                          ? 'bg-orange-600 border-orange-600 text-white'
                          : 'bg-slate-800 border-slate-600 text-gray-400 hover:border-gray-500'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={roundForm.newTag}
                  onChange={(e) => setRoundForm({ ...roundForm, newTag: e.target.value })}
                  onKeyDown={handleAddRoundCustomTag}
                  placeholder="添加自定义标签 (按回车)..."
                  className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowRoundForm(false);
                    setEditingRoundId(null);
                  }}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleAddRound}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium"
                >
                  {editingRoundId ? '更新回合' : '保存回合'}
                </button>
              </div>
            </div>
          )}

          {/* Rounds List */}
          {review.match_rounds && review.match_rounds.length > 0 ? (
            <div className="space-y-4">
              {review.match_rounds.map(round => (
                <div key={round.id} className="bg-slate-900/50 rounded-lg p-4 border border-slate-700 hover:border-slate-600 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="bg-slate-800 px-3 py-1 rounded text-orange-500 font-bold font-mono text-lg border border-slate-700 min-w-[80px] text-center">
                        {round.round_score}
                      </div>
                      <div>
                        <p className="text-gray-200 text-lg mb-1">{round.description}</p>
                        <div className="flex flex-wrap gap-2">
                          {round.tags && round.tags.map(tag => (
                            <span key={tag} className="px-2 py-0.5 bg-slate-800 text-gray-400 rounded text-xs border border-slate-700">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      {round.videos && (
                        <Link 
                          to={`/video/${round.video_id}${round.video_timestamp ? `?t=${round.video_timestamp}` : ''}`}
                          className="flex items-center px-3 py-1.5 bg-blue-900/30 text-blue-400 rounded-lg hover:bg-blue-900/50 transition-colors text-sm border border-blue-900/50"
                        >
                          <Video className="h-4 w-4 mr-2" />
                          {round.video_timestamp 
                            ? `观看回放 (${Math.floor(round.video_timestamp / 60)}:${(round.video_timestamp % 60).toString().padStart(2, '0')})`
                            : '观看回放'
                          }
                        </Link>
                      )}
                      
                      {(isAdmin || isOwner) && (
                        <div className="flex items-center gap-1 ml-2 border-l border-slate-700 pl-3">
                          <button
                            onClick={() => handleEditRound(round)}
                            className="p-1.5 text-gray-500 hover:text-blue-500 transition-colors rounded hover:bg-slate-800"
                            title="编辑回合"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteRound(round.id)}
                            className="p-1.5 text-gray-500 hover:text-red-500 transition-colors rounded hover:bg-slate-800"
                            title="删除回合"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-900/30 rounded-lg border border-slate-800 border-dashed">
              <p className="text-gray-500">暂无回合记录</p>
              {(isAdmin || isOwner) && (
                <button 
                  onClick={() => setShowRoundForm(true)}
                  className="mt-2 text-orange-500 hover:text-orange-400 text-sm"
                >
                  添加第一条记录
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MatchDetail;
