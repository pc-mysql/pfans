import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';
import { Users as UsersIcon, Search, Loader2 } from 'lucide-react';

interface UserProfile {
  id: string;
  username: string;
  avatar_url: string | null;
  created_at: string;
}

const Users = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, username, avatar_url, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user => 
    user.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="animate-spin h-8 w-8 text-orange-500" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <h1 className="text-3xl font-bold text-white flex items-center">
          <UsersIcon className="mr-3 h-8 w-8 text-orange-500" />
          用户列表
        </h1>
        
        <div className="relative w-full md:w-64">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-slate-700 rounded-lg leading-5 bg-slate-800 text-gray-300 placeholder-gray-400 focus:outline-none focus:bg-slate-700 focus:text-white sm:text-sm transition duration-150 ease-in-out"
            placeholder="搜索用户..."
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {filteredUsers.map((user) => (
          <Link 
            key={user.id} 
            to={`/profile/${user.id}`}
            className="bg-slate-800 rounded-lg p-6 flex flex-col items-center hover:bg-slate-750 border border-slate-700 hover:border-orange-500/50 transition-all group"
          >
            <div className="h-24 w-24 rounded-full bg-slate-700 flex items-center justify-center text-white font-bold text-3xl overflow-hidden mb-4 border-4 border-slate-700 group-hover:border-orange-500 transition-colors">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt={user.username} className="h-full w-full object-cover" />
              ) : (
                user.username?.[0]?.toUpperCase() || 'U'
              )}
            </div>
            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-orange-500 transition-colors">
              {user.username || 'Unknown User'}
            </h3>
            <p className="text-xs text-gray-500">
              加入于 {new Date(user.created_at).toLocaleDateString()}
            </p>
          </Link>
        ))}

        {filteredUsers.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-500 bg-slate-800/50 rounded-lg border border-dashed border-slate-700">
            {searchTerm ? '没有找到匹配的用户' : '暂无用户'}
          </div>
        )}
      </div>
    </div>
  );
};

export default Users;
