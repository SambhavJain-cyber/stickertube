import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Heart, Bookmark, Download, Share2, Eye, Copy, ExternalLink, MessageCircle, Send, Camera, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthPromptModal from './AuthPromptModal';
import api, { backendUrl } from '../services/api';



const AssetModal = ({ asset, isOpen, onClose }) => {
  const { user, isAuthenticated } = useAuth();
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [viewCount, setViewCount] = useState(0);
  const [showShare, setShowShare] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [authAction, setAuthAction] = useState('');
  const [moreAssets, setMoreAssets] = useState([]);
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (asset) {
      setLikeCount(Number(asset.likes || asset.likes_count || 0));
      setViewCount(Number(asset.views || asset.views_count || 0));
      setLiked(false);
      setSaved(false);
      setShowShare(false);
      setCopied(false);

      // Record the view on backend (Deduplicated by IP in backend)
      api.post(`/views/${asset.id}`)
        .then((res) => {
          if (res.data && res.data.counted) {
            setViewCount(prev => Number(prev) + 1);
          }
        })
        .catch(() => { });

      // Fetch more from this creator
      if (asset.channel_id) {
        api.get(`/channels/${asset.channel_id}/assets`)
          .then(({ data }) => {
            setMoreAssets((data || []).filter(a => a.asset_id !== asset.id).slice(0, 8));
          })
          .catch(() => setMoreAssets([]));
      }
    }
  }, [asset]);

  if (!isOpen || !asset) return null;

  const requireAuth = (action, callback) => {
    if (!isAuthenticated) {
      setAuthAction(action);
      setShowAuthPrompt(true);
      return;
    }
    callback();
  };

  const handleLike = () => {
    requireAuth('like this sticker', async () => {
      try {
        if (liked) {
          await api.delete(`/likes/${asset.id}`);
          setLiked(false);
          setLikeCount(prev => Math.max(0, prev - 1));
        } else {
          await api.post(`/likes/${asset.id}`);
          setLiked(true);
          setLikeCount(prev => prev + 1);
        }
      } catch (err) {
        console.error('Like error:', err);
      }
    });
  };

  const handleSave = () => {
    requireAuth('save this sticker', async () => {
      try {
        await api.post(`/saves/${asset.id}`);
        setSaved(true);
      } catch (err) {
        if (err.response?.status === 400) setSaved(true); // already saved
        console.error('Save error:', err);
      }
    });
  };

  const imageUrl = asset.image?.startsWith('http') ? asset.image : `${backendUrl}${asset.image}`;
  const isVideo = asset.type?.toLowerCase() === 'mp4';

  const handleDownload = () => {
    requireAuth('download this sticker', async () => {
      if (isDownloading) return;
      setIsDownloading(true);
      try {
        await api.post(`/downloads/${asset.id}`).catch(() => { });

        const response = await fetch(imageUrl);
        if (!response.ok) throw new Error('Network response was not ok');
        const blob = await response.blob();

        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;

        let ext = asset.type?.toLowerCase() || 'png';
        if (asset.image?.toLowerCase().includes('.gif')) ext = 'gif';
        if (asset.image?.toLowerCase().includes('.mp4')) ext = 'mp4';
        if (asset.image?.toLowerCase().includes('.webp')) ext = 'webp';

        const safeTitle = (asset.title || 'sticker').replace(/[^a-z0-9]/gi, '_').toLowerCase();
        link.download = `${safeTitle}.${ext}`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100);
      } catch (err) {
        console.error('Download error:', err);
        // Fallback for CORS: trigger direct link download with 'download' attribute
        const link = document.createElement('a');
        link.href = imageUrl;
        link.target = '_blank';
        link.setAttribute('download', `${asset.title || 'sticker'}`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } finally {
        setIsDownloading(false);
      }
    });
  };

  const handleShare = async () => {
    try {
      const shareUrl = `https://stickertube.com/sticker/${asset.id}`;
      // Use the conversion route for GIFs to share them as MP4 videos (best for WhatsApp)
      const isGif = asset.format?.toLowerCase() === 'gif' || asset.image?.toLowerCase().includes('.gif');
      const shareFileUrl = isGif ? `${backendUrl}/api/assets/share-file/${asset.id}` : imageUrl;

      const title = "Save the sticker image in Gallery → Open keyboard → Tap Sticker icon → Click ‘Create’ → Select the saved image → Save ✔️";

      let shareData = {
        title: 'StickerTube',
        text: `${title}`,
        url: shareUrl,
      };

      if (navigator.canShare) {
        try {
          const response = await fetch(shareFileUrl);
          const blob = await response.blob();

          let ext = isGif ? 'mp4' : (asset.type?.toLowerCase() || 'png');
          const urlPath = (asset.image || '').split('?')[0].toLowerCase();
          if (urlPath.endsWith('.mp4')) ext = 'mp4';
          else if (urlPath.endsWith('.webp')) ext = 'webp';
          
          const mimeType = isGif ? 'video/mp4' : (ext === 'mp4' ? 'video/mp4' : (ext === 'webp' ? 'image/webp' : blob.type));

          const file = new File([blob], `sticker.${ext}`, { type: mimeType });

          const dataWithFile = { ...shareData, files: [file] };

          if (navigator.canShare(dataWithFile)) {
            // Include link in text and remove 'url' field for better WhatsApp/iOS support
            shareData = {
              title: 'StickerTube',
              text: `${title}\n\n${shareUrl}`,
              files: [file]
            };
          }
        } catch (e) {
          console.error("Share fetch error:", e);
          // If fetch fails, it's likely a CORS issue on the storage bucket
          if (e.name === 'TypeError' && e.message === 'Failed to fetch') {
             console.warn("CORS/Fetch error: Ensure your storage bucket allows cross-origin requests from your frontend domain.");
          }
        }
      }

      if (navigator.share) {
        await navigator.share(shareData);
        await api.post(`/shares/${asset.id}`, { platform: 'other' }).catch(() => { });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Share error:', err);
      }
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-8" onClick={onClose}>
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

        <div
          className="relative bg-[#0a0a0a] border border-white/[0.08] rounded-3xl w-full max-w-3xl max-h-[75vh] md:max-h-[85vh] overflow-y-auto shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/60 hover:bg-white/10 text-gray-400 hover:text-white transition-colors backdrop-blur-sm"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="md:flex">
            {/* Preview */}
            <div className="md:w-1/2 bg-black/40 flex items-center justify-center p-4 md:p-8 min-h-[150px] md:min-h-[300px]">
              {isVideo ? (
                <video src={imageUrl} className="max-w-full max-h-[150px] md:max-h-[400px] rounded-xl" autoPlay muted loop playsInline />
              ) : (
                <img src={imageUrl} alt={asset.title} className="max-w-full max-h-[150px] md:max-h-[400px] object-contain" />
              )}
            </div>

            {/* Details */}
            <div className="md:w-1/2 p-4 md:p-6 flex flex-col">
              {/* Title */}
              <h2 className="text-lg md:text-xl font-bold text-white mb-1.5">{asset.title || 'Untitled'}</h2>

              {/* Creator chip */}
              <Link
                to={asset.channel_id ? `/channel/${asset.channel_id}` : '#'}
                className="inline-flex items-center gap-2 mb-3 group w-fit"
                onClick={onClose}
              >
                <img
                  src={asset.avatar || `https://avatar.iran.liara.run/username?username=${asset.creator}`}
                  alt={asset.creator}
                  className="w-7 h-7 rounded-full border border-white/10"
                />
                <span className="text-sm text-gray-400 group-hover:text-purple-400 transition-colors font-medium">
                  @{asset.creator}
                </span>
              </Link>

              {/* Stats row */}
              <div className="flex items-center gap-4 mb-4 text-xs md:text-sm text-gray-400">
                <span className="flex items-center gap-1.5">
                  <Heart className="w-4 h-4 text-red-400" />
                  {likeCount}
                </span>
                <span className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-blue-400" />
                  {viewCount}
                </span>
                <span className="flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-green-400" />
                  {asset.downloads || asset.downloads_count || 0}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  onClick={handleLike}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl font-medium text-sm transition-all duration-200 ${liked
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : 'bg-white/[0.05] hover:bg-white/[0.08] text-gray-300 border border-white/[0.08]'
                    }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                  {liked ? 'Liked' : 'Like'}
                </button>

                <button
                  onClick={handleSave}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl font-medium text-sm transition-all duration-200 ${saved
                      ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                      : 'bg-white/[0.05] hover:bg-white/[0.08] text-gray-300 border border-white/[0.08]'
                    }`}
                >
                  <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                  {saved ? 'Saved' : 'Save'}
                </button>

                <button
                  onClick={handleDownload}
                  disabled={isDownloading}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl font-medium text-sm bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 disabled:from-indigo-500/50 disabled:to-purple-600/50 text-white transition-all duration-200 shadow-lg shadow-purple-500/20 disabled:shadow-none"
                >
                  {isDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {isDownloading ? '...' : 'Download'}
                </button>

                <button
                  onClick={handleShare}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl font-medium text-sm bg-white/[0.05] hover:bg-white/[0.08] text-gray-300 border border-white/[0.08] transition-all duration-200"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
              </div>

              {/* Tags */}
              {asset.tags && asset.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {(typeof asset.tags === 'string' ? asset.tags.split(',') : asset.tags).map((tag, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-white/[0.05] border border-white/[0.08] rounded-full text-[10px] sm:text-xs text-gray-400 font-medium"
                    >
                      #{typeof tag === 'string' ? tag.trim() : tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Description */}
              {asset.description && (
                <p className="text-xs md:text-sm text-gray-400 leading-relaxed mb-2">{asset.description}</p>
              )}
            </div>
          </div>

          {/* More from this creator */}
          {moreAssets.length > 0 && (
            <div className="hidden md:block border-t border-white/[0.06] p-6">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">More from this creator</h3>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {moreAssets.map((item) => {
                  const thumbUrl = (item.thumbnail_url || item.file_url || '');
                  const fullThumb = thumbUrl.startsWith('http') ? thumbUrl : `${backendUrl}${thumbUrl}`;
                  return (
                    <div key={item.asset_id} className="flex-shrink-0 w-24 h-24 rounded-xl overflow-hidden bg-black/40 border border-white/5 hover:border-purple-500/30 transition-colors cursor-pointer">
                      <img src={fullThumb} alt={item.title} className="w-full h-full object-contain p-2" loading="lazy" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <AuthPromptModal
        isOpen={showAuthPrompt}
        onClose={() => setShowAuthPrompt(false)}
        action={authAction}
      />
    </>
  );
};

export default AssetModal;
