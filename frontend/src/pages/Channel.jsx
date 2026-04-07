import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Share2, Users, Image as ImageIcon, Loader2, Check, Package } from 'lucide-react';
import AssetCard from '../components/AssetCard';
import AssetModal from '../components/AssetModal';
import AuthPromptModal from '../components/AuthPromptModal';
import PackCard from '../components/PackCard';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Channel = () => {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [channel, setChannel] = useState(null);
  const [assets, setAssets] = useState([]);
  const [packs, setPacks] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  // Tabs
  const [activeTab, setActiveTab] = useState('stickers');

  // Follow state
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  // Share state
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    const fetchChannelData = async () => {
      try {
        setLoading(true);

        // Try by ID first, fall back to handle
        let channelData;
        try {
          const { data } = await api.get(`/channels/${id}`);
          channelData = data;
        } catch {
          const { data } = await api.get(`/channels/by-handle/${id}`);
          channelData = data;
        }
        setChannel(channelData);

        const channelId = channelData.channel_id;

        // Fetch stats
        try {
          const { data: statsData } = await api.get(`/channels/${channelId}/stats`);
          setStats(statsData);
        } catch { /* ignore */ }

        // Fetch assets
        try {
          const { data: assetsData } = await api.get(`/channels/${channelId}/assets`);
          setAssets(assetsData || []);
        } catch { /* ignore */ }

        // Fetch packs
        try {
          const { data: packsData } = await api.get(`/channels/${channelId}/packs`);
          setPacks(packsData || []);
        } catch { /* ignore */ }

        // Check follow status
        if (isAuthenticated) {
          try {
            const { data: followStatus } = await api.get(`/channels/${channelId}/follow-status`);
            setIsFollowing(followStatus.is_following);
          } catch { /* ignore */ }
        }
      } catch (err) {
        console.error(err);
        setError('Channel not found or an error occurred loading the profile.');
      } finally {
        setLoading(false);
      }
    };

    fetchChannelData();
  }, [id, isAuthenticated]);

  const handleFollow = async () => {
    if (!isAuthenticated) { setShowAuthPrompt(true); return; }
    if (!channel) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await api.delete(`/channels/${channel.channel_id}/follow`);
        setIsFollowing(false);
        setStats(prev => ({ ...prev, followers_count: Math.max(0, (prev?.followers_count || 1) - 1) }));
      } else {
        await api.post(`/channels/${channel.channel_id}/follow`);
        setIsFollowing(true);
        setStats(prev => ({ ...prev, followers_count: (prev?.followers_count || 0) + 1 }));
      }
    } catch (err) { console.error(err); }
    finally { setFollowLoading(false); }
  };

  const handleChannelShare = async () => {
    const url = `${window.location.origin}/channel/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch { /* ignore */ }
  };

  if (loading) {
    return (
      <div className="w-full flex-grow flex flex-col items-center p-8 space-y-8 animate-pulse">
        <div className="w-full h-48 bg-card/60 rounded-3xl" />
        <div className="flex w-full items-start max-w-6xl space-x-6 px-4">
          <div className="w-24 h-24 rounded-full bg-card/80 -mt-12 border-4 border-background" />
          <div className="space-y-3">
            <div className="h-6 w-48 bg-card/80 rounded" />
            <div className="h-4 w-24 bg-card/80 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !channel) {
    return (
      <div className="flex-grow flex items-center justify-center p-8 text-center text-gray-400">
        <div className="bg-card border border-red-500/20 px-8 py-6 rounded-3xl flex flex-col items-center">
          <h2 className="text-xl font-bold text-white mb-2">Error Loading Channel</h2>
          <p>{error || 'Channel does not exist.'}</p>
        </div>
      </div>
    );
  }

  const profileLetters = channel.channel_name ? channel.channel_name.substring(0, 2).toUpperCase() : 'CH';
  const backendUrl = api.defaults.baseURL?.replace('/api', '') || '';

  const mapAsset = (asset) => ({
    id: asset.asset_id,
    title: asset.title || 'Untitled',
    image: (asset.thumbnail_url || asset.file_url || '').startsWith('http')
      ? (asset.thumbnail_url || asset.file_url)
      : `${backendUrl}${asset.thumbnail_url || asset.file_url}`,
    creator: channel.handle || channel.channel_name,
    avatar: channel.avatar_url
      ? (channel.avatar_url.startsWith('http') ? channel.avatar_url : `${backendUrl}${channel.avatar_url}`)
      : `https://avatar.iran.liara.run/username?username=${channel.channel_name?.charAt(0) || 'C'}`,
    likes: asset.likes_count || 0,
    views_count: asset.views_count || 0,
    downloads_count: asset.downloads_count || 0,
    type: asset.format?.toLowerCase() === 'gif' ? 'GIF' : (asset.format?.toUpperCase() || 'STICKER'),
    channel_id: channel.channel_id,
    tags: asset.tags || [],
    description: asset.description,
    format: asset.format?.toLowerCase() || '',
  });

  const stickerAssets = assets.filter(a => {
    const fmt = (a.format || '').toLowerCase();
    return fmt !== 'gif' && fmt !== 'image/gif';
  });
  const gifAssets = assets.filter(a => {
    const fmt = (a.format || '').toLowerCase();
    return fmt === 'gif' || fmt === 'image/gif';
  });

  const TABS = [
    { key: 'stickers', label: 'Stickers', count: stickerAssets.length },
    { key: 'gifs', label: 'GIFs', count: gifAssets.length },
    { key: 'packs', label: 'Packs', count: packs.length },
    { key: 'about', label: 'About' },
  ];

  const tabAssets = activeTab === 'stickers' ? stickerAssets : gifAssets;

  return (
    <div className="flex flex-col w-full pb-12">
      {/* Banner Area */}
      <div className="w-full h-40 md:h-64 lg:h-72 bg-gradient-to-r relative from-indigo-500/20 via-purple-500/20 to-pink-500/20">
        {channel.banner_url && (
          <img
            src={channel.banner_url.startsWith('http') ? channel.banner_url : `${backendUrl}${channel.banner_url}`}
            alt="Channel banner"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
            loading="lazy"
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </div>

      {/* Profile Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full -mt-10 lg:-mt-16 relative z-10 mb-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="flex items-end gap-4 md:gap-6">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-background bg-gradient-to-br from-indigo-500/10 to-purple-600/10 flex items-center justify-center shadow-2xl flex-shrink-0 relative group">
              {channel.avatar_url ? (
                <img 
                  src={channel.avatar_url.startsWith('http') ? channel.avatar_url : `${backendUrl}${channel.avatar_url}`} 
                  alt={channel.channel_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center">
                  <span className="text-white text-3xl md:text-4xl font-bold tracking-widest">{profileLetters}</span>
                </div>
              )}
            </div>
            <div className="pb-1 max-w-lg">
              <h1 className="text-2xl md:text-4xl font-black text-white flex items-center gap-2 tracking-tight">
                {channel.channel_name}
                <CheckCircle className="w-6 h-6 text-purple-400 fill-purple-400/20" />
              </h1>
              <p className="text-gray-400 font-bold text-base md:text-lg mb-2">@{channel.handle}</p>
              
              {channel.bio && (
                <p className="text-gray-300 text-sm md:text-base line-clamp-2 max-w-xl leading-relaxed mb-3">
                  {channel.bio}
                </p>
              )}
              <div className="flex flex-wrap gap-3 md:gap-4 mt-2 text-sm text-gray-400">
                <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {stats?.followers_count || 0} Followers</span>
                <span className="flex items-center gap-1"><ImageIcon className="w-4 h-4" /> {assets.length} Stickers</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-2 md:mt-0">
            <button
              onClick={handleFollow}
              disabled={followLoading}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold tracking-wide transition-colors ${isFollowing
                  ? 'bg-white/10 text-white border border-white/20 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20'
                  : 'bg-white text-black hover:bg-gray-200'
                }`}
            >
              {followLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isFollowing ? 'Following' : 'Follow'}
            </button>
            <button
              onClick={handleChannelShare}
              className="flex items-center justify-center p-2.5 rounded-full bg-card hover:bg-card/80 border border-border transition-colors"
              title="Copy channel link"
            >
              {shareCopied ? <Check className="w-5 h-5 text-green-400" /> : <Share2 className="w-5 h-5 text-gray-300" />}
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full mt-2">
        {/* Tabs */}
        <div className="flex border-b border-border/60 mb-8 overflow-x-auto no-scrollbar">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-4 border-b-2 font-medium whitespace-nowrap transition-colors text-sm flex items-center gap-2 ${activeTab === tab.key
                  ? 'border-white text-white'
                  : 'border-transparent text-gray-400 hover:text-white'
                }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === tab.key ? 'bg-white/20' : 'bg-white/5'}`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Stickers / GIFs grid */}
        {(activeTab === 'stickers' || activeTab === 'gifs') && (
          tabAssets.length === 0 ? (
            <div className="w-full bg-card/50 border border-dashed border-border/80 rounded-3xl p-16 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-border flex items-center justify-center mb-4">
                <ImageIcon className="text-gray-400 w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">No {activeTab === 'gifs' ? 'GIFs' : 'Stickers'} Yet</h3>
              <p className="text-gray-400 max-w-sm">This creator hasn't published any {activeTab === 'gifs' ? 'GIFs' : 'stickers'} yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
              {tabAssets.map((asset) => (
                <AssetCard
                  key={asset.asset_id}
                  asset={mapAsset(asset)}
                  onOpen={(a) => setSelectedAsset(a)}
                />
              ))}
            </div>
          )
        )}

        {/* Packs tab */}
        {activeTab === 'packs' && (
          packs.length === 0 ? (
            <div className="w-full bg-card/50 border border-dashed border-border/80 rounded-3xl p-16 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-border flex items-center justify-center mb-4">
                <Package className="text-gray-400 w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">No Packs Yet</h3>
              <p className="text-gray-400 max-w-sm">This creator hasn't published any sticker packs yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {packs.map((pack) => {
                const packCoverUrl = pack.cover_url
                  ? (pack.cover_url.startsWith('http') ? pack.cover_url : `${backendUrl}${pack.cover_url}`)
                  : null;
                const mappedPack = {
                  id: pack.pack_id,
                  title: pack.title || 'Untitled Pack',
                  creator: pack.channel_handle || pack.channel_name || 'Unknown',
                  count: pack.sticker_count || 0,
                  cover_url: packCoverUrl,
                  pack_type: pack.pack_type || 'free',
                  images: [packCoverUrl, packCoverUrl, packCoverUrl],
                };
                return (
                  <PackCard
                    key={pack.pack_id}
                    pack={mappedPack}
                    onClick={() => navigate(`/pack/${pack.pack_id}`)}
                  />
                );
              })}
            </div>
          )
        )}

        {/* About tab */}
        {activeTab === 'about' && (
          <div className="max-w-2xl">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-1">Channel Name</h3>
                <p className="text-white font-semibold">{channel.channel_name}</p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-1">Handle</h3>
                <p className="text-white">@{channel.handle}</p>
              </div>
              {channel.bio && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-1">About</h3>
                  <p className="text-gray-300 leading-relaxed">{channel.bio}</p>
                </div>
              )}
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-1">Stats</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/[0.03] rounded-xl p-3">
                    <p className="text-xl font-bold text-white">{stats?.followers_count || 0}</p>
                    <p className="text-xs text-gray-500">Followers</p>
                  </div>
                  <div className="bg-white/[0.03] rounded-xl p-3">
                    <p className="text-xl font-bold text-white">{assets.length}</p>
                    <p className="text-xs text-gray-500">Stickers</p>
                  </div>
                </div>
              </div>
              {channel.created_at && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-1">Joined</h3>
                  <p className="text-gray-300">{new Date(channel.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Asset Modal */}
      <AssetModal
        asset={selectedAsset}
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
      />

      {/* Auth Prompt Modal */}
      <AuthPromptModal
        isOpen={showAuthPrompt}
        onClose={() => setShowAuthPrompt(false)}
        message="Sign in to follow this channel"
      />
    </div>
  );
};

export default Channel;
