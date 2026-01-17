import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Calendar, Plus, Save, Tag, X, ChevronDown, ChevronUp } from 'lucide-react';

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

interface MatchReview {
  id: string;
  match_date: string;
  map_name: string;
  game_mode: string;
  agent_played: string;
  result: 'Win' | 'Loss' | 'Draw';
  kda: string;
  rank_score_change: number;
  tags: string[];
  notes: string;
}

const MatchReview = () => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<MatchReview[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    if (user) {
      fetchReviews();
    }
  }, [user, selectedDate]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('match_reviews')
        .select('*')
        .eq('user_id', user?.id)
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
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
      fetchReviews();
    } catch (error) {
      console.error('Error adding review:', error);
      alert('添加复盘失败');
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
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center">
          <Calendar className="mr-3 h-8 w-8 text-orange-500" />
          对局复盘
        </h1>
        <div className="flex items-center space-x-4">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-slate-800 text-white border border-slate-700 rounded-lg px-4 py-2 focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* Add Review Button */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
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
            <h2 className="text-xl font-bold text-white">新对局记录</h2>
            <button 
              onClick={() => setShowForm(false)}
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
                  <span className={`px-3 py-1 rounded-md text-sm font-bold ${
                    review.result === 'Win' ? 'bg-green-900/50 text-green-400' : 
                    review.result === 'Loss' ? 'bg-red-900/50 text-red-400' : 'bg-gray-700 text-gray-300'
                  }`}>
                    {review.result === 'Win' ? '胜利' : review.result === 'Loss' ? '失败' : '平局'}
                  </span>
                  <div className="flex flex-col">
                    <span className="text-white font-bold text-lg">{review.map_name}</span>
                    <span className="text-gray-400 text-xs">{review.game_mode} • {review.agent_played}</span>
                  </div>
                </div>
                <div className="text-right">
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
                <div className="bg-slate-900/50 rounded p-3 text-gray-300 text-sm whitespace-pre-wrap">
                  {review.notes}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default MatchReview;
