import React, { useState, useEffect } from 'react';
import api from '../services/api';
import AssetCard from '../components/AssetCard';
import AssetModal from '../components/AssetModal';
import AuthPromptModal from '../components/AuthPromptModal';
import { useAuth } from '../context/AuthContext';
import { Loader2, Bookmark } from 'lucide-react';

const Saved = () => {
  const { isAuthenticated } = useAuth();
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAsset, setSelectedAsset] = useState(null);

  useEffect(() => {
    const fetchSaved = async () => {
      if (!isAuthenticated) { setLoading(false); return; }
      try {
        const { data } = await api.get('/saves');
        setAssets(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSaved();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="text-center py-32 max-w-md mx-auto">
        <div className="w-20 h-20 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <Bookmark className="w-10 h-10 text-purple-400" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Sign in to see saved stickers</h2>
        <p className="text-gray-400 mb-8">Save your favorite stickers and packs to find them easily later.</p>
        <a href="/login" className="inline-flex items-center justify-center px-6 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors">
          Sign In
        </a>
      </div>
    );
  }

  const backendUrl = api.defaults.baseURL?.replace('/api', '') || '';
  const mapAsset = (asset) => ({
    id: asset.asset_id,
    title: asset.title || 'Untitled',
    image: (asset.thumbnail_url || asset.file_url || '').startsWith('http')
      ? (asset.thumbnail_url || asset.file_url)
      : `${backendUrl}${asset.thumbnail_url || asset.file_url}`,
    creator: asset.channel_handle || asset.channel_name || 'Creator',
    avatar: asset.channel_avatar_url 
      ? (asset.channel_avatar_url.startsWith('http') ? asset.channel_avatar_url : `${backendUrl}${asset.channel_avatar_url}`)
      : `https://avatar.iran.liara.run/username?username=${asset.channel_name?.charAt(0) || 'C'}`,
    likes: asset.likes_count || 0,
    views_count: asset.views_count || 0,
    downloads_count: asset.downloads_count || 0,
    type: asset.format?.toUpperCase() || 'STICKER',
    channel_id: asset.channel_id,
    tags: asset.tags || [],
    description: asset.description,
  });

  return (
    <div className="w-full">
      <div className="mb-8 flex items-center gap-3">
        <div className="p-3 bg-indigo-500/10 rounded-2xl">
          <Bookmark className="w-6 h-6 text-indigo-500" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Saved</h1>
          <p className="text-gray-400 mt-1">Your personal collection of favorite stickers</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 text-purple-500 animate-spin" /></div>
      ) : assets.length === 0 ? (
        <div className="text-center py-20 text-gray-400">You haven't saved any stickers yet.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
          {assets.map((asset) => (
            <AssetCard key={asset.asset_id} asset={mapAsset(asset)} onOpen={(a) => setSelectedAsset(a)} />
          ))}
        </div>
      )}

      {selectedAsset && (
        <AssetModal asset={selectedAsset} isOpen={!!selectedAsset} onClose={() => setSelectedAsset(null)} />
      )}
    </div>
  );
};

export default Saved;
