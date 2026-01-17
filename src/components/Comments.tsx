import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Trash2, Send, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  users: {
    username: string;
    avatar_url: string | null;
  };
}

interface CommentsProps {
  videoId: string;
}

const Comments: React.FC<CommentsProps> = ({ videoId }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchComments();
  }, [videoId]);

  const fetchComments = async () => {
    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          id,
          content,
          created_at,
          user_id,
          users (
            username,
            avatar_url
          )
        `)
        .eq('video_id', videoId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setComments((data as any) || []);
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('comments')
        .insert({
          video_id: videoId,
          user_id: user.id,
          content: newComment.trim(),
        });

      if (error) throw error;
      
      setNewComment('');
      fetchComments(); // Refresh list
    } catch (error) {
      console.error('Error posting comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  // Admin check
  const isAdmin = user?.email === 'admin@pfans.com' || user?.user_metadata?.username === 'pc';

  const handleDelete = async (commentId: string) => {
    if (!confirm('确定要删除这条评论吗？')) return;

    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;
      
      setComments(prev => prev.filter(c => c.id !== commentId));
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-white">
        评论 ({comments.length})
      </h2>

      {user ? (
        <form onSubmit={handleSubmit} className="flex space-x-4">
          <div className="flex-shrink-0">
            <div className="h-10 w-10 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold overflow-hidden">
              {user.user_metadata.avatar_url ? (
                <img src={user.user_metadata.avatar_url} alt={user.user_metadata.username} className="h-full w-full object-cover" />
              ) : (
                user.user_metadata.username?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'
              )}
            </div>
          </div>
          <div className="flex-grow">
            <div className="relative">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="添加评论..."
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 min-h-[100px]"
              />
              <button
                type="submit"
                disabled={submitting || !newComment.trim()}
                className="absolute bottom-3 right-3 p-2 bg-orange-600 text-white rounded-full hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="bg-slate-800 p-4 rounded-lg text-center">
          <p className="text-gray-400">
            请 <Link to="/login" className="text-orange-500 hover:text-orange-400">登录</Link> 后发表评论
          </p>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 text-orange-500 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {comments.map((comment) => (
            <div key={comment.id} className="flex space-x-4 group">
              <Link to={`/profile/${comment.user_id}`} className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold overflow-hidden">
                  {comment.users?.avatar_url ? (
                    <img src={comment.users.avatar_url} alt={comment.users.username} className="h-full w-full object-cover" />
                  ) : (
                    comment.users?.username?.[0]?.toUpperCase() || 'U'
                  )}
                </div>
              </Link>
              <div className="flex-grow">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium text-white">
                      {comment.users?.username || 'Unknown User'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {user && (user.id === comment.user_id || isAdmin) && (
                    <button
                      onClick={() => handleDelete(comment.id)}
                      className="text-gray-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-1 text-gray-300 text-sm whitespace-pre-wrap">
                  {comment.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Comments;
