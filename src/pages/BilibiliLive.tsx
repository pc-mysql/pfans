import React, { useState, useEffect, useRef } from 'react';
import { Search, Play, Copy, ExternalLink, Tv, AlertCircle } from 'lucide-react';
import flvjs from 'flv.js';

interface StreamUrl {
  url: string;
  qn: number;
  desc: string;
}

const BilibiliLive = () => {
  const [roomId, setRoomId] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamUrls, setStreamUrls] = useState<StreamUrl[]>([]);
  const [error, setError] = useState('');
  const [activeUrl, setActiveUrl] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<flvjs.Player | null>(null);

  useEffect(() => {
    if (activeUrl && videoRef.current) {
      // Destroy previous player instance if it exists
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }

      if (flvjs.isSupported()) {
        const player = flvjs.createPlayer({
          type: 'flv',
          url: activeUrl,
          isLive: true,
          cors: true,
          hasAudio: true,
          hasVideo: true,
        });
        
        player.attachMediaElement(videoRef.current);
        player.load();
        player.play().catch(err => {
          console.error('Auto-play failed:', err);
        });
        
        playerRef.current = player;
      }
    }

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [activeUrl]);

  const fetchStreamUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomId) return;

    setLoading(true);
    setError('');
    setStreamUrls([]);
    setActiveUrl('');

    try {
      // Note: Direct call to Bilibili API will fail due to CORS.
      // We use a CORS proxy for demonstration purposes. 
      // In production, this should be handled by a backend service.
      const corsProxy = 'https://api.allorigins.win/get?url=';
      const apiUrl = `https://api.live.bilibili.com/room/v1/Room/playUrl?cid=${roomId}&platform=web&qn=10000`;
      
      const response = await fetch(corsProxy + encodeURIComponent(apiUrl));
      const data = await response.json();
      const biliData = JSON.parse(data.contents);

      if (biliData.code !== 0) {
        throw new Error(biliData.message || '获取直播流失败，请检查房间号是否正确');
      }

      const urls = biliData.data.durl.map((item: any, index: number) => ({
        url: item.url,
        qn: biliData.data.current_qn,
        desc: biliData.data.quality_description.find((q: any) => q.qn === biliData.data.current_qn)?.desc || '默认画质'
      }));

      setStreamUrls(urls);
      if (urls.length > 0) {
        setActiveUrl(urls[0].url);
      }
    } catch (err: any) {
      console.error('Error fetching stream:', err);
      setError(err.message || '获取直播流失败，可能是跨域限制或房间号错误');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('地址已复制到剪贴板');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center mb-8">
        <Tv className="h-8 w-8 text-pink-500 mr-3" />
        <h1 className="text-3xl font-bold text-white">Bilibili 直播抓流</h1>
      </div>

      <div className="bg-slate-800 rounded-xl p-6 shadow-lg border border-slate-700 mb-8">
        <form onSubmit={fetchStreamUrl} className="flex gap-4">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="block w-full pl-10 pr-3 py-3 border border-slate-600 rounded-lg leading-5 bg-slate-700 text-gray-300 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500 sm:text-sm transition duration-150 ease-in-out"
              placeholder="请输入 Bilibili 直播间号 (例如: 21672017)"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-pink-500 hover:bg-pink-600 text-white font-medium rounded-lg transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '获取中...' : '获取直播流'}
          </button>
        </form>

        <div className="mt-4 text-sm text-gray-400 flex items-start">
          <AlertCircle className="h-4 w-4 mr-1.5 mt-0.5 flex-shrink-0 text-yellow-500" />
          <p>
            注意：本工具仅供学习研究使用。部分直播间可能需要鉴权或无法直接获取。
            <br />
            获取到的链接通常为 .flv 或 .m3u8 格式，可以使用 PotPlayer、VLC 或 ffmpeg 播放/录制。
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-500 text-red-200 px-6 py-4 rounded-lg mb-8">
          {error}
        </div>
      )}

      {streamUrls.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-6 shadow-lg border border-slate-700 animate-fade-in">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center">
            <Play className="h-5 w-5 text-green-500 mr-2" />
            直播画面
          </h2>
          
          <div className="aspect-video bg-black rounded-lg overflow-hidden mb-6 relative group">
            <video
              ref={videoRef}
              className="w-full h-full object-contain"
              controls
              autoPlay
            />
            {!activeUrl && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                <p>请选择下方线路进行播放</p>
              </div>
            )}
          </div>

          <h3 className="text-lg font-bold text-white mb-4">线路列表</h3>
          <div className="space-y-4">
            {streamUrls.map((stream, index) => (
              <div 
                key={index} 
                className={`p-4 rounded-lg border transition-all ${
                  activeUrl === stream.url 
                    ? 'bg-slate-700/80 border-pink-500 shadow-md' 
                    : 'bg-slate-900/50 border-slate-700 hover:border-slate-500'
                }`}
              >
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center space-x-3">
                    <span className={`px-2 py-1 text-xs rounded border ${
                      activeUrl === stream.url
                        ? 'bg-pink-600 text-white border-pink-600'
                        : 'bg-slate-800 text-gray-400 border-slate-600'
                    }`}>
                      {stream.desc}
                    </span>
                    <button
                      onClick={() => setActiveUrl(stream.url)}
                      className={`text-sm font-medium hover:underline ${
                        activeUrl === stream.url ? 'text-pink-400' : 'text-blue-400'
                      }`}
                    >
                      点击播放
                    </button>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => copyToClipboard(stream.url)}
                      className="text-gray-400 hover:text-white transition-colors p-1"
                      title="复制链接"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <a
                      href={stream.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-400 hover:text-white transition-colors p-1"
                      title="在新窗口打开"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
                <div className="bg-black/30 p-3 rounded text-gray-300 text-xs font-mono break-all select-all">
                  {stream.url}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-700 pt-4">
            <h3 className="text-lg font-medium text-white mb-2">使用方法</h3>
            <ul className="list-disc list-inside text-gray-400 text-sm space-y-1">
              <li>复制上面的链接</li>
              <li>打开 PotPlayer 或 VLC 播放器</li>
              <li>按 Ctrl+U (PotPlayer) 或 Ctrl+N (VLC)</li>
              <li>粘贴链接并播放</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default BilibiliLive;
