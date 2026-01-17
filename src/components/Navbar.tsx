import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Search, Upload, User, LogOut, Image as ImageIcon, ShieldAlert, ClipboardList, Film, Users, Tv } from 'lucide-react';

const Navbar = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  // Admin check: email is admin@pfans.com OR username is 'pc' (we need to check user_metadata for this)
  // Since user object structure depends on Supabase, usually user_metadata is inside user.
  const isAdmin = user?.email === 'admin@pfans.com' || user?.user_metadata?.username === 'pc';

  return (
    <nav className="bg-slate-900 border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 font-bold text-xl text-orange-500">
              Pilipili
            </Link>
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-4">
                <Link to="/" className="hover:bg-slate-800 px-3 py-2 rounded-md text-sm font-medium">
                  首页
                </Link>
                <Link to="/videos" className="hover:bg-slate-800 px-3 py-2 rounded-md text-sm font-medium flex items-center">
                  <Film className="w-4 h-4 mr-1" />
                  视频
                </Link>
                <Link to="/match-review" className="hover:bg-slate-800 px-3 py-2 rounded-md text-sm font-medium flex items-center text-blue-400">
                  <ClipboardList className="w-4 h-4 mr-1" />
                  复盘
                </Link>
                <Link to="/category/highlights" className="hover:bg-slate-800 px-3 py-2 rounded-md text-sm font-medium">
                  集锦
                </Link>
                <Link to="/gallery" className="hover:bg-slate-800 px-3 py-2 rounded-md text-sm font-medium flex items-center">
                  <ImageIcon className="w-4 h-4 mr-1" />
                  图片
                </Link>
                <Link to="/p-speeches" className="hover:bg-slate-800 px-3 py-2 rounded-md text-sm font-medium text-orange-400">
                  精彩语录
                </Link>
                <Link to="/users" className="hover:bg-slate-800 px-3 py-2 rounded-md text-sm font-medium flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  用户列表
                </Link>
                <Link to="/bili-live" className="hover:bg-slate-800 px-3 py-2 rounded-md text-sm font-medium flex items-center">
                  <Tv className="w-4 h-4 mr-1 text-pink-500" />
                  直播间
                </Link>
              </div>
            </div>
          </div>
          
          <div className="flex-1 flex justify-center px-2 lg:ml-6 lg:justify-end">
            <div className="max-w-lg w-full lg:max-w-xs">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  className="block w-full pl-10 pr-3 py-2 border border-transparent rounded-md leading-5 bg-slate-800 text-gray-300 placeholder-gray-400 focus:outline-none focus:bg-white focus:text-gray-900 sm:text-sm transition duration-150 ease-in-out"
                  placeholder="搜索录像..."
                  type="search"
                />
              </div>
            </div>
          </div>

          <div className="hidden md:block">
            <div className="ml-4 flex items-center md:ml-6">
              {user ? (
                <>
                  <Link
                    to="/upload"
                    className="p-1 rounded-full text-gray-400 hover:text-white focus:outline-none"
                    title="上传录像"
                  >
                    <Upload className="h-6 w-6" />
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="ml-3 p-1 rounded-full text-red-500 hover:text-red-400 focus:outline-none"
                      title="管理员"
                    >
                      <ShieldAlert className="h-6 w-6" />
                    </Link>
                  )}
                  <Link
                    to={`/profile/${user.id}`}
                    className="ml-3 p-1 rounded-full text-gray-400 hover:text-white focus:outline-none"
                    title="个人主页"
                  >
                    <User className="h-6 w-6" />
                  </Link>
                  <button
                    onClick={handleSignOut}
                    className="ml-3 p-1 rounded-full text-gray-400 hover:text-white focus:outline-none"
                    title="退出登录"
                  >
                    <LogOut className="h-6 w-6" />
                  </button>
                </>
              ) : (
                <div className="flex space-x-2">
                  <Link to="/login" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium">
                    登录
                  </Link>
                  <Link to="/register" className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded-md text-sm font-medium">
                    注册
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
