import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Package, Loader2, ExternalLink } from 'lucide-react';
import AssetCard from '../components/AssetCard';
import AssetModal from '../components/AssetModal';
import api from '../services/api';

const PackPage = () => {
  const { id } = useParams();
  const [pack, setPack] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null);

  const backendUrl = api.defaults.baseURL?.replace('/api', '') || '';

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [{ data: packData }, { data: assetsData }] = await Promise.all([
          api.get(`/packs/${id}`),
          api.get(`/packs/${id}/assets`),
        ]);
        setPack(packData);
        setAssets(assetsData || []);
      } catch (err) {
        console.error('Failed to load pack:', err);
        setError('Pack not found or failed to load.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const mapAsset = (asset) => {
    const imageUrl = (asset.file_url || '').startsWith('http')
      ? asset.file_url
      : `${backendUrl}${asset.file_url}`;
    return {
      id: asset.asset_id,
      title: asset.title || 'Untitled',
      image: imageUrl,
      creator: asset.channel_handle || 'Unknown',
      avatar: asset.channel_avatar_url 
        ? (asset.channel_avatar_url.startsWith('http') ? asset.channel_avatar_url : `${backendUrl}${asset.channel_avatar_url}`)
        : `https://avatar.iran.liara.run/username?username=${asset.channel_handle || 'Unknown'}`,
      likes: asset.likes_count || 0,
      views_count: asset.views_count || 0,
      downloads_count: asset.downloads_count || 0,
      type: asset.format?.toUpperCase() || 'STICKER',
      channel_id: asset.channel_id,
      tags: asset.tags || [],
      description: asset.description,
      format: asset.format,
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (error || !pack) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-8 text-center">
        <div className="bg-card border border-red-500/20 px-8 py-6 rounded-3xl max-w-sm">
          <Package className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-white mb-2">Pack Not Found</h2>
          <p className="text-gray-400 text-sm mb-4">{error}</p>
          <Link to="/" className="text-purple-400 hover:text-purple-300 text-sm font-semibold">← Back to Home</Link>
        </div>
      </div>
    );
  }

  const coverSrc = pack.cover_url
    ? (pack.cover_url.startsWith('http') ? pack.cover_url : `${backendUrl}${pack.cover_url}`)
    : null;

  const isPremium = pack.pack_type === 'premium';
  const priceDisplay = isPremium && pack.price_paise ? `₹${(pack.price_paise / 100).toFixed(0)}` : null;

  return (
    <div className="max-w-6xl mx-auto pb-16">
      {/* Back button */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-sm font-medium mb-6 transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        Back to Home
      </Link>

      {/* Pack hero */}
      <div className="flex flex-col md:flex-row gap-8 mb-10">
        {/* Cover */}
        <div className="w-full md:w-64 lg:w-72 flex-shrink-0">
          <div className="aspect-square rounded-3xl overflow-hidden bg-card border border-border shadow-2xl">
            {coverSrc ? (
              <img src={coverSrc} alt={pack.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Package className="w-16 h-16 text-white/10" />
              </div>
            )}
          </div>
        </div>

        {/* Meta */}
        <div className="flex flex-col justify-center gap-4">
          {/* Badge */}
          <span
            className={`self-start text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wide border ${
              isPremium
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                : 'bg-green-500/10 text-green-400 border-green-500/20'
            }`}
          >
            {isPremium ? (priceDisplay ? `Premium · ${priceDisplay}` : 'Premium') : 'Free'}
          </span>

          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight leading-tight">
            {pack.title}
          </h1>

          {pack.description && (
            <p className="text-gray-400 text-base leading-relaxed max-w-xl">{pack.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-400">
            <span className="flex items-center gap-1">
              <Package className="w-4 h-4" />
              {assets.length} sticker{assets.length !== 1 ? 's' : ''}
            </span>
            {pack.channel_handle && (
              <Link
                to={`/channel/${pack.channel_id || pack.channel_handle}`}
                className="flex items-center gap-1.5 text-purple-400 hover:text-purple-300 font-semibold transition-colors"
              >
                @{pack.channel_handle}
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-white/[0.06] mb-8" />

      {/* Stickers grid */}
      <h2 className="text-lg font-bold text-white mb-4 tracking-tight">Stickers in this pack</h2>

      {assets.length === 0 ? (
        <div className="h-40 flex items-center justify-center text-gray-500 bg-white/[0.03] rounded-3xl border border-dashed border-white/10">
          No stickers in this pack yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {assets.map((asset) => (
            <AssetCard
              key={asset.asset_id}
              asset={mapAsset(asset)}
              onOpen={(a) => setSelectedAsset(a)}
            />
          ))}
        </div>
      )}

      {/* Asset Modal */}
      <AssetModal
        asset={selectedAsset}
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
      />
    </div>
  );
};

export default PackPage;
