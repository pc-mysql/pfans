import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Send, Mic, Square, Play, Pause } from 'lucide-react';

interface LiveMessage {
  id: string;
  user_id: string;
  content: string | null;
  type: 'text' | 'voice';
  file_path: string | null;
  created_at: string;
  username?: string; // Fetched separately
}

const Live = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [recording, setRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [danmakuList, setDanmakuList] = useState<LiveMessage[]>([]);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial fetch (last 50 messages)
    fetchMessages();

    // Subscribe to new messages
    const channel = supabase
      .channel('live_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'live_messages' }, (payload) => {
        const newMsg = payload.new as LiveMessage;
        // Fetch username for the new message
        fetchUsername(newMsg.user_id).then(username => {
            const msgWithUser = { ...newMsg, username };
            setMessages(prev => [...prev, msgWithUser]);
            if (newMsg.type === 'text') {
                handleNewDanmaku(msgWithUser);
            }
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    // Auto scroll to bottom
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchUsername = async (userId: string) => {
      const { data } = await supabase.from('users').select('username').eq('id', userId).single();
      return data?.username || 'Unknown';
  }

  const fetchMessages = async () => {
    const { data } = await supabase
      .from('live_messages')
      .select(`
        *,
        users (username)
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) {
      const formatted = data.reverse().map((m: any) => ({
        ...m,
        username: m.users?.username
      }));
      setMessages(formatted);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    const { error } = await supabase.from('live_messages').insert({
      user_id: user.id,
      content: newMessage.trim(),
      type: 'text'
    });

    if (error) console.error('Error sending message:', error);
    else setNewMessage('');
  };

  const handleNewDanmaku = (msg: LiveMessage) => {
    setDanmakuList(prev => [...prev, msg]);
    // Remove after animation (5s)
    setTimeout(() => {
      setDanmakuList(prev => prev.filter(m => m.id !== msg.id));
    }, 5000);
  };

  // Voice Recording
  const startRecording = async () => {
    if (!user) return alert('请先登录');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const fileName = `${user.id}/${Date.now()}.webm`;
        
        // Upload
        const { error: uploadError } = await supabase.storage
            .from('live_voice')
            .upload(fileName, blob);
        
        if (uploadError) {
            console.error(uploadError);
            return;
        }

        const { data: { publicUrl } } = supabase.storage
            .from('live_voice')
            .getPublicUrl(fileName);

        // Send message
        await supabase.from('live_messages').insert({
            user_id: user.id,
            type: 'voice',
            file_path: publicUrl
        });
      };

      recorder.start();
      setMediaRecorder(recorder);
      setRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('无法访问麦克风');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && recording) {
      mediaRecorder.stop();
      setRecording(false);
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-[calc(100vh-64px)]">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
        {/* Video Area */}
        <div className="lg:col-span-3 flex flex-col h-full">
          <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden shadow-xl">
            <iframe 
                src="https://player.bilibili.com/live/14487814" 
                className="absolute inset-0 w-full h-full"
                frameBorder="0" 
                allowFullScreen={true}
                allow="autoplay; encrypted-media"
            ></iframe>
            
            {/* Danmaku Overlay */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                {danmakuList.map((msg, index) => (
                    <div 
                        key={msg.id}
                        className="absolute whitespace-nowrap text-white font-bold text-shadow animate-danmaku"
                        style={{
                            top: `${(index % 10) * 10}%`,
                            right: '-100%',
                            fontSize: '24px',
                            textShadow: '1px 1px 2px black',
                            animation: `danmaku 5s linear forwards`
                        }}
                    >
                        {msg.content}
                    </div>
                ))}
            </div>
          </div>
          <div className="mt-4">
            <h1 className="text-2xl font-bold text-white">GODKING 瓦乱斗破局</h1>
            <p className="text-gray-400">直播间 ID: 14487814</p>
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-1 bg-slate-800 rounded-lg flex flex-col h-full border border-slate-700">
          <div className="p-4 border-b border-slate-700">
            <h2 className="font-bold text-white">实时聊天</h2>
          </div>
          
          <div 
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-4 space-y-4"
          >
            {messages.map((msg) => (
                <div key={msg.id} className="flex flex-col">
                    <span className="text-xs text-gray-500 mb-1">{msg.username}</span>
                    {msg.type === 'text' ? (
                        <div className="bg-slate-700 text-white p-2 rounded-lg self-start break-words max-w-full">
                            {msg.content}
                        </div>
                    ) : (
                        <audio src={msg.file_path || ''} controls className="w-full h-8" />
                    )}
                </div>
            ))}
          </div>

          <div className="p-4 border-t border-slate-700">
            <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={user ? "发送弹幕..." : "请先登录"}
                    disabled={!user || recording}
                    className="flex-1 bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm focus:outline-none focus:border-orange-500"
                />
                {newMessage.trim() ? (
                    <button 
                        type="submit"
                        disabled={!user}
                        className="bg-orange-600 text-white p-2 rounded hover:bg-orange-700"
                    >
                        <Send className="h-5 w-5" />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={recording ? stopRecording : startRecording}
                        disabled={!user}
                        className={`${recording ? 'bg-red-600 animate-pulse' : 'bg-slate-600'} text-white p-2 rounded hover:opacity-90 transition-colors`}
                    >
                        {recording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                    </button>
                )}
            </form>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes danmaku {
            from { transform: translateX(0); left: 100%; }
            to { transform: translateX(-200%); left: 0; }
        }
      `}</style>
    </div>
  );
};

export default Live;
