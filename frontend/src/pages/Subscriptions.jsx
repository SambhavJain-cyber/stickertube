import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { Loader2, Layers, Users } from 'lucide-react';

const Subscriptions = () => {
  const { isAuthenticated } = useAuth();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFollowing = async () => {
      if (!isAuthenticated) { setLoading(false); return; }
      try {
        const { data } = await api.get('/channels/following');
        setChannels(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchFollowing();
  }, [isAuthenticated]);

  const handleUnfollow = async (channelId) => {
    try {
      await api.delete(`/channels/${channelId}/follow`);
      setChannels(prev => prev.filter(c => c.channel_id !== channelId));
    } catch (err) { }
  };

  if (!isAuthenticated) {
    return (
      <div className="text-center py-32 max-w-md mx-auto">
        <div className="w-20 h-20 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <Layers className="w-10 h-10 text-purple-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Sign in to see subscriptions</h2>
        <p className="text-gray-400 mb-8">Follow creators to stay up to date with their latest sticker drops.</p>
        <a href="/login" className="inline-flex items-center justify-center px-6 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors">
          Sign In
        </a>
      </div>
    );
  }

  const backendUrl = api.defaults.baseURL?.replace('/api', '') || '';

  return (
    <div className="w-full">
      <div className="mb-8 flex items-center gap-3">
        <div className="p-3 bg-pink-500/10 rounded-2xl">
          <Layers className="w-6 h-6 text-pink-500" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Subscriptions</h1>
          <p className="text-gray-400 mt-1">Creators you follow</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 text-purple-500 animate-spin" /></div>
      ) : channels.length === 0 ? (
        <div className="text-center py-20 text-gray-400">You aren't following any creators yet.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {channels.map((channel) => (
            <div key={channel.channel_id} className="bg-card border border-border rounded-2xl p-6 flex flex-col items-center text-center hover:border-purple-500/30 transition-colors relative overflow-hidden">
               {channel.banner_url && (
                <div className="absolute top-0 left-0 right-0 h-16 bg-cover bg-center opacity-30" style={{ backgroundImage: `url(${channel.banner_url.startsWith('http') ? channel.banner_url : `${backendUrl}${channel.banner_url}`})`}} />
              )}
              <Link to={`/channel/${channel.handle || channel.channel_id}`} className="z-10 group flex flex-col items-center">
                <div className="w-20 h-20 rounded-full border-4 border-card bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center -mt-2 shadow-lg group-hover:scale-105 transition-transform">
                  <span className="text-white text-xl font-bold">{channel.channel_name?.substring(0, 2).toUpperCase()}</span>
                </div>
                <h3 className="text-lg font-bold text-white mt-3 mb-0.5 group-hover:text-purple-400 transition-colors">{channel.channel_name}</h3>
                <p className="text-gray-500 text-sm mb-4">@{channel.handle}</p>
              </Link>
              <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-6 z-10">
                <Users className="w-3.5 h-3.5" />
                <span>{channel.subscribers_count || 0} followers</span>
              </div>
              <button onClick={() => handleUnfollow(channel.channel_id)} className="w-full py-2 bg-white/[0.05] hover:bg-red-500/10 text-gray-400 hover:text-red-400 border border-white/10 hover:border-red-500/20 rounded-xl text-sm font-semibold transition-colors z-10">
                Unfollow
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Subscriptions;
