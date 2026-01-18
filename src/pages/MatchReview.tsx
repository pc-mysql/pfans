import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { Calendar, Plus, Save, Tag, X, ChevronDown, ChevronUp, Edit2, Trash2, Video, ChevronLeft, ChevronRight } from 'lucide-react';

// Data Constants
const MAPS = [
  '亚海悬城 (Ascent)', '源工重镇 (Bind)', '微风岛屿 (Breeze)', '裂变峡谷 (Fracture)', '隐世修所 (Haven)', 
  '森寒冬港 (Icebox)', '莲华古城 (Lotus)', '深海明珠 (Pearl)', '分裂 (Split)', '日落之城 (Sunset)', '幽邃地窟 (Abyss)'
];

const GAME_MODES = [
  '排位赛', '普通模式', '极速模式', '乱斗模式', 
  '死斗模式', '团队死斗', 'Premier', '升级模式'
];

const AGENTS = [
  '捷风 (Jett)', '不死鸟 (Phoenix)', '蕾娜 (Reyna)', '雷兹 (Raze)', '夜露 (Yoru)', '霓虹 (Neon)', '壹决 (Iso)', // Duelists
  '索瓦 (Sova)', '铁臂 (Breach)', '斯凯 (Skye)', 'K/O (KAY/O)', '黑梦 (Fade)', '盖柯 (Gekko)', // Initiators
  '炼狱 (Brimstone)', '薇毒 (Viper)', '幽影 (Omen)', '星礈 (Astra)', '哈泊 (Harbor)', '柯乐芙 (Clove)', // Controllers
  '贤者 (Sage)', '零 (Cypher)', '奇乐 (Killjoy)', '尚勃勒 (Chamber)', '戴德洛克 (Deadlock)', '韦斯 (Vyse)' // Sentinels
];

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

const MatchReview = () => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<MatchReview[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userVideos, setUserVideos] = useState<UserVideo[]>([]);
  
  // Round Form State
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [editingRoundId, setEditingRoundId] = useState<string | null>(null);
  const [roundForm, setRoundForm] = useState({
    my_score: '',
    enemy_score: '',
    description: '',
    newTag: '',
    tags: [] as string[],
    video_id: '',
    timestamp_str: '' // MM:SS format
  });

  // Form State
  const [formData, setFormData] = useState({
    map_name: '亚海悬城 (Ascent)',
    game_mode: '排位赛',
    agent_played: '捷风 (Jett)',
    result: 'Win',
    kda: '',
    rank_score_change: 0,
    tags: [] as string[],
    notes: '',
    newTag: ''
  });
  
  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);

  // Admin check
  const isAdmin = user?.email === 'admin@pfans.com' || user?.user_metadata?.username === 'pc' || user?.email === '909306449@qq.com';

  useEffect(() => {
    fetchReviews();
    if (user) {
      fetchUserVideos();
    }
  }, [user, selectedDate]);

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

  const fetchReviews = async () => {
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
        .eq('match_date', selectedDate)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReviews(data || []);
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!confirm('确定要删除这场对局记录吗？')) return;

    try {
      const { error } = await supabase
        .from('match_reviews')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setReviews(reviews.filter(r => r.id !== id));
    } catch (error) {
      console.error('Error deleting review:', error);
      alert('删除失败');
    }
  };

  const handleEditReview = (review: MatchReview) => {
    setEditingId(review.id);
    setFormData({
      map_name: review.map_name,
      game_mode: review.game_mode,
      agent_played: review.agent_played,
      result: review.result,
      kda: review.kda,
      rank_score_change: review.rank_score_change,
      tags: review.tags || [],
      notes: review.notes || '',
      newTag: ''
    });
    setShowForm(true);
  };

  const handleDeleteRound = async (roundId: string, matchId: string) => {
    if (!confirm('确定要删除这条回合记录吗？')) return;

    try {
      const { error } = await supabase
        .from('match_rounds')
        .delete()
        .eq('id', roundId);

      if (error) throw error;
      
      // Update local state
      setReviews(reviews.map(r => {
        if (r.id === matchId) {
          return {
            ...r,
            match_rounds: r.match_rounds?.filter(round => round.id !== roundId)
          };
        }
        return r;
      }));
    } catch (error) {
      console.error('Error deleting round:', error);
      alert('删除回合记录失败');
    }
  };

  const handleAddRound = async (matchId: string) => {
    if (!roundForm.my_score || !roundForm.enemy_score) return;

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
          match_review_id: matchId,
          round_score,
          description: roundForm.description,
          tags: roundForm.tags,
          video_id: roundForm.video_id || null,
          video_timestamp
        });

        if (error) throw error;
      }

      // Refresh
      fetchReviews();
      setRoundForm({
        my_score: '',
        enemy_score: '',
        description: '',
        newTag: '',
        tags: [],
        video_id: '',
        timestamp_str: ''
      });
      setSelectedMatchId(null);
      setEditingRoundId(null);
    } catch (error) {
      console.error('Error saving round:', error);
      alert('保存回合记录失败');
    }
  };

  const handleEditRound = (round: MatchRound, matchId: string) => {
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
    setSelectedMatchId(matchId);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      if (editingId) {
        // Update existing review
        const { error } = await supabase
          .from('match_reviews')
          .update({
            map_name: formData.map_name,
            game_mode: formData.game_mode,
            agent_played: formData.agent_played,
            result: formData.result,
            kda: formData.kda,
            rank_score_change: formData.rank_score_change,
            tags: formData.tags,
            notes: formData.notes
          })
          .eq('id', editingId);

        if (error) throw error;
      } else {
        // Insert new review
        const { error } = await supabase.from('match_reviews').insert({
          user_id: user.id,
          match_date: selectedDate,
          map_name: formData.map_name,
          game_mode: formData.game_mode,
          agent_played: formData.agent_played,
          result: formData.result,
          kda: formData.kda,
          rank_score_change: formData.rank_score_change,
          tags: formData.tags,
          notes: formData.notes
        });

        if (error) throw error;
      }

      // Reset form and refresh list
      setFormData({
        map_name: '亚海悬城 (Ascent)',
        game_mode: '排位赛',
        agent_played: '捷风 (Jett)',
        result: 'Win',
        kda: '',
        rank_score_change: 0,
        tags: [],
        notes: '',
        newTag: ''
      });
      setShowForm(false);
      setEditingId(null);
      fetchReviews();
    } catch (error) {
      console.error('Error saving review:', error);
      alert('保存失败');
    }
  };

  const toggleTag = (tag: string) => {
    if (formData.tags.includes(tag)) {
      setFormData({ ...formData, tags: formData.tags.filter(t => t !== tag) });
    } else {
      setFormData({ ...formData, tags: [...formData.tags, tag] });
    }
  };

  const handleAddCustomTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && formData.newTag.trim()) {
      e.preventDefault();
      if (!formData.tags.includes(formData.newTag.trim())) {
        setFormData({ 
          ...formData, 
          tags: [...formData.tags, formData.newTag.trim()],
          newTag: ''
        });
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8 bg-slate-800 p-4 rounded-lg shadow-lg border border-slate-700">
        <h1 className="text-2xl font-bold text-white flex items-center">
          <Calendar className="mr-3 h-6 w-6 text-orange-500" />
          对局复盘
        </h1>
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => {
              const date = new Date(selectedDate);
              date.setDate(date.getDate() - 1);
              setSelectedDate(date.toISOString().split('T')[0]);
            }}
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="relative">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-slate-700 text-white border-none rounded-lg px-4 py-2 focus:ring-2 focus:ring-orange-500 font-medium cursor-pointer"
            />
          </div>
          <button 
            onClick={() => {
              const date = new Date(selectedDate);
              date.setDate(date.getDate() + 1);
              setSelectedDate(date.toISOString().split('T')[0]);
            }}
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Add Review Button */}
      {user && !showForm && (
        <button
          onClick={() => {
            setEditingId(null);
            setFormData({
              map_name: '亚海悬城 (Ascent)',
              game_mode: '排位赛',
              agent_played: '捷风 (Jett)',
              result: 'Win',
              kda: '',
              rank_score_change: 0,
              tags: [],
              notes: '',
              newTag: ''
            });
            setShowForm(true);
          }}
          className="w-full bg-slate-800 hover:bg-slate-700 border-2 border-dashed border-slate-700 hover:border-orange-500 text-gray-400 hover:text-white rounded-lg p-6 flex flex-col items-center justify-center transition-all mb-8"
        >
          <Plus className="h-8 w-8 mb-2" />
          <span className="font-medium">记录一场新对局</span>
        </button>
      )}

      {/* Add Review Form */}
      {showForm && (
        <div className="bg-slate-800 rounded-lg p-6 mb-8 shadow-lg border border-slate-700 animate-fade-in">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-white">{editingId ? '编辑对局记录' : '新对局记录'}</h2>
            <button 
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="text-gray-400 hover:text-white"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">地图</label>
                <select
                  value={formData.map_name}
                  onChange={(e) => setFormData({ ...formData, map_name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                >
                  {MAPS.map(map => <option key={map} value={map}>{map}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">模式</label>
                <select
                  value={formData.game_mode}
                  onChange={(e) => setFormData({ ...formData, game_mode: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                >
                  {GAME_MODES.map(mode => <option key={mode} value={mode}>{mode}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">特工</label>
                <select
                  value={formData.agent_played}
                  onChange={(e) => setFormData({ ...formData, agent_played: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                >
                  {AGENTS.map(agent => <option key={agent} value={agent}>{agent}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">结果</label>
                <div className="flex rounded-lg bg-slate-900 p-1">
                  {['Win', 'Loss', 'Draw'].map(res => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => setFormData({ ...formData, result: res as any })}
                      className={`flex-1 py-1 rounded-md text-sm font-medium transition-colors ${
                        formData.result === res 
                          ? res === 'Win' ? 'bg-green-600 text-white' : res === 'Loss' ? 'bg-red-600 text-white' : 'bg-gray-600 text-white'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {res === 'Win' ? '胜利' : res === 'Loss' ? '失败' : '平局'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">KDA (如 13/12/5)</label>
                <input
                  type="text"
                  value={formData.kda}
                  onChange={(e) => setFormData({ ...formData, kda: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                  placeholder="K/D/A"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">分数变动 (RR)</label>
                <input
                  type="number"
                  value={formData.rank_score_change}
                  onChange={(e) => setFormData({ ...formData, rank_score_change: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                  placeholder="+20 / -15"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">问题标记</label>
              <div className="flex flex-wrap gap-2 mb-3">
                {COMMON_TAGS.map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      formData.tags.includes(tag)
                        ? 'bg-orange-600 border-orange-600 text-white'
                        : 'bg-slate-900 border-slate-700 text-gray-400 hover:border-gray-500'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mb-2">
                {formData.tags.filter(t => !COMMON_TAGS.includes(t)).map(tag => (
                  <span key={tag} className="flex items-center px-3 py-1 bg-orange-600 text-white rounded-full text-xs font-medium">
                    {tag}
                    <button
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className="ml-2 hover:text-red-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                type="text"
                value={formData.newTag}
                onChange={(e) => setFormData({ ...formData, newTag: e.target.value })}
                onKeyDown={handleAddCustomTag}
                placeholder="添加自定义标签 (按回车)..."
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">复盘笔记</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={4}
                className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-orange-500"
                placeholder="记录这局的关键点、失误或高光时刻..."
              />
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-lg font-medium flex items-center"
              >
                <Save className="h-4 w-4 mr-2" />
                保存记录
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-800">
            <p className="text-gray-500">该日期没有复盘记录</p>
          </div>
        ) : (
          reviews.map(review => (
            <div key={review.id} className="bg-slate-800 rounded-lg p-6 shadow-lg border-l-4 border-l-orange-500 hover:bg-slate-750 transition-colors">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <Link to={`/profile/${review.user_id}`}>
                      <div className="h-10 w-10 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold overflow-hidden border-2 border-slate-600 hover:border-orange-500 transition-colors">
                        {review.users?.avatar_url ? (
                          <img src={review.users.avatar_url} alt={review.users.username} className="h-full w-full object-cover" />
                        ) : (
                          review.users?.username?.[0]?.toUpperCase() || 'U'
                        )}
                      </div>
                    </Link>
                  </div>
                  <div>
                    <div className="flex items-center">
                      <Link to={`/profile/${review.user_id}`} className="text-sm font-bold text-white hover:text-orange-500 mr-2">
                        {review.users?.username || 'Unknown User'}
                      </Link>
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        review.result === 'Win' ? 'bg-green-900/50 text-green-400' : 
                        review.result === 'Loss' ? 'bg-red-900/50 text-red-400' : 'bg-gray-700 text-gray-300'
                      }`}>
                        {review.result === 'Win' ? '胜利' : review.result === 'Loss' ? '失败' : '平局'}
                      </span>
                    </div>
                    <div className="text-gray-400 text-xs mt-1">{review.map_name} • {review.game_mode} • {review.agent_played}</div>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end">
                  {(isAdmin || (user && user.id === review.user_id)) && (
                    <div className="flex items-center space-x-2 mb-2">
                      <button
                        onClick={() => handleEditReview(review)}
                        className="text-gray-400 hover:text-blue-400 transition-colors p-1"
                        title="编辑"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteReview(review.id)}
                        className="text-gray-400 hover:text-red-500 transition-colors p-1"
                        title="删除"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  <div className="text-white font-mono">{review.kda}</div>
                  <div className={`text-sm font-medium ${review.rank_score_change > 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {review.rank_score_change > 0 ? '+' : ''}{review.rank_score_change} RR
                  </div>
                </div>
              </div>
              
              {review.tags && review.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {review.tags.map(tag => (
                    <span key={tag} className="px-2 py-0.5 bg-slate-900 text-gray-300 rounded text-xs border border-slate-700">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {review.notes && (
                <div className="bg-slate-900/50 rounded p-3 text-gray-300 text-sm whitespace-pre-wrap mb-4">
                  {review.notes}
                </div>
              )}

              {/* Rounds Section */}
              <div className="mt-4 border-t border-slate-700 pt-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-bold text-gray-300">回合记录</h3>
                  {(isAdmin || (user && user.id === review.user_id)) && (
                    <button 
                      onClick={() => {
                        if (selectedMatchId === review.id) {
                          setSelectedMatchId(null);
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
                        } else {
                          setSelectedMatchId(review.id);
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
                      className="text-orange-500 hover:text-orange-400 text-sm flex items-center"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      添加回合
                    </button>
                  )}
                </div>

                {/* Add Round Form */}
                {selectedMatchId === review.id && (
                  <div className="bg-slate-900 rounded p-4 mb-4 animate-fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">比分 (我方 - 敌方)</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={roundForm.my_score}
                            onChange={(e) => setRoundForm({ ...roundForm, my_score: e.target.value })}
                            className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-sm text-center"
                            placeholder="5"
                          />
                          <span className="text-gray-400">-</span>
                          <input
                            type="number"
                            value={roundForm.enemy_score}
                            onChange={(e) => setRoundForm({ ...roundForm, enemy_score: e.target.value })}
                            className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-sm text-center"
                            placeholder="8"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">描述</label>
                        <input
                          type="text"
                          value={roundForm.description}
                          onChange={(e) => setRoundForm({ ...roundForm, description: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-sm"
                          placeholder="这一分发生了什么..."
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">关联视频</label>
                        <select
                          value={roundForm.video_id}
                          onChange={(e) => setRoundForm({ ...roundForm, video_id: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-sm"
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
                        <label className="block text-xs text-gray-500 mb-1">视频时间点 (MM:SS)</label>
                        <input
                          type="text"
                          value={roundForm.timestamp_str}
                          onChange={(e) => setRoundForm({ ...roundForm, timestamp_str: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-sm"
                          placeholder="例如 12:30"
                          disabled={!roundForm.video_id}
                        />
                      </div>
                    </div>
                    
                    <div className="mb-3">
                      <label className="block text-xs text-gray-500 mb-1">标记</label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {COMMON_TAGS.slice(0, 5).map(tag => (
                          <button
                            key={tag}
                            onClick={() => toggleRoundTag(tag)}
                            className={`px-2 py-0.5 rounded text-xs border ${
                              roundForm.tags.includes(tag)
                                ? 'bg-orange-600 border-orange-600 text-white'
                                : 'bg-slate-800 border-slate-700 text-gray-400'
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
                        placeholder="添加标签..."
                        className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-xs"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setSelectedMatchId(null);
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
                        }}
                        className="px-3 py-1 text-xs text-gray-400 hover:text-white"
                      >
                        取消
                      </button>
                      <button
                        onClick={() => handleAddRound(review.id)}
                        className="px-3 py-1 bg-orange-600 text-white rounded text-xs hover:bg-orange-700"
                      >
                        {editingRoundId ? '更新回合' : '保存回合'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Rounds List */}
                {review.match_rounds && review.match_rounds.length > 0 ? (
                  <div className="space-y-2">
                    {review.match_rounds.map(round => (
                      <div key={round.id} className="bg-slate-900/30 rounded p-2 flex items-start justify-between">
                        <div>
                          <div className="flex items-center">
                            <span className="text-orange-500 font-bold mr-2">{round.round_score}</span>
                            <span className="text-gray-300 text-sm">{round.description}</span>
                            {round.videos && (
                              <Link 
                                to={`/video/${round.video_id}${round.video_timestamp ? `?t=${round.video_timestamp}` : ''}`}
                                className="ml-2 text-blue-400 hover:text-blue-300 flex items-center text-xs"
                                title={`跳转到视频: ${round.videos.title} ${round.video_timestamp ? `(${Math.floor(round.video_timestamp / 60)}:${(round.video_timestamp % 60).toString().padStart(2, '0')})` : ''}`}
                              >
                                <Video className="h-3 w-3 mr-1" />
                                {round.video_timestamp 
                                  ? `观看回放 (${Math.floor(round.video_timestamp / 60)}:${(round.video_timestamp % 60).toString().padStart(2, '0')})`
                                  : '观看回放'
                                }
                              </Link>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-1 items-center">
                          {round.tags && round.tags.map(tag => (
                            <span key={tag} className="px-1.5 py-0.5 bg-slate-800 text-gray-400 rounded text-xs border border-slate-700">
                              {tag}
                            </span>
                          ))}
                          {(isAdmin || (user && user.id === review.user_id)) && (
                            <>
                              <button
                                onClick={() => handleEditRound(round, review.id)}
                                className="ml-2 text-gray-500 hover:text-blue-500 transition-colors"
                                title="编辑回合"
                              >
                                <Edit2 className="h-3 w-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteRound(round.id, review.id)}
                                className="ml-1 text-gray-500 hover:text-red-500 transition-colors"
                                title="删除回合"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 italic">暂无回合记录</p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default MatchReview;
