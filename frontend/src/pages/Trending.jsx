import React, { useState, useEffect } from 'react';
import api from '../services/api';
import AssetCard from '../components/AssetCard';
import AssetModal from '../components/AssetModal';
import { Loader2, TrendingUp } from 'lucide-react';

const Trending = () => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAsset, setSelectedAsset] = useState(null);

  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const { data } = await api.get('/feed?sort=trending&limit=50');
        setAssets(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTrending();
  }, []);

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
        <div className="p-3 bg-red-500/10 rounded-2xl">
          <TrendingUp className="w-6 h-6 text-red-500" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Trending</h1>
          <p className="text-gray-400 mt-1">The hottest stickers right now across StickerCircle</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 text-purple-500 animate-spin" /></div>
      ) : assets.length === 0 ? (
        <div className="text-center py-20 text-gray-400">No trending stickers found.</div>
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

export default Trending;
