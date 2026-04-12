import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Heart, Bookmark, Download, Share2, Eye, Copy, ExternalLink, MessageCircle, Send, Camera, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthPromptModal from './AuthPromptModal';
import api, { backendUrl } from '../services/api';

const SHARE_PLATFORMS = [
  { key: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, color: 'hover:bg-white/10' },
  { key: 'telegram', label: 'Telegram', icon: Send, color: 'hover:bg-white/10' },
  { key: 'instagram', label: 'Instagram', icon: Camera, color: 'hover:bg-white/10' },
  { key: 'copy_link', label: 'Copy Link', icon: Copy, color: 'hover:bg-white/10' },
];

const AssetModal = ({ asset, isOpen, onClose }) => {
  const { user, isAuthenticated } = useAuth();
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [showShare, setShowShare] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [authAction, setAuthAction] = useState('');
  const [moreAssets, setMoreAssets] = useState([]);
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (asset) {
      setLikeCount(asset.likes || asset.likes_count || 0);
      setLiked(false);
      setSaved(false);
      setShowShare(false);
      setCopied(false);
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
        await api.post(`/downloads/${asset.id}`).catch(() => {});
        
        const response = await fetch(imageUrl);
        if (!response.ok) throw new Error('Network response was not ok');
        const blob = await response.blob();
        
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        
        let ext = asset.type?.toLowerCase() || 'png';
        if (asset.image?.toLowerCase().endsWith('.gif')) ext = 'gif';
        if (asset.image?.toLowerCase().endsWith('.mp4')) ext = 'mp4';
        if (asset.image?.toLowerCase().endsWith('.webp')) ext = 'webp';
        
        const safeTitle = (asset.title || 'sticker').replace(/[^a-z0-9]/gi, '_').toLowerCase();
        link.download = `${safeTitle}.${ext}`;
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      } catch (err) {
        console.error('Download error:', err);
        const link = document.createElement('a');
        link.href = imageUrl;
        link.target = '_blank';
        link.download = `${asset.title || 'sticker'}.${asset.type?.toLowerCase() || 'png'}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } finally {
        setIsDownloading(false);
      }
    });
  };

  const handleShare = async (platform) => {
    try {
      const shareUrl = `https://stickertube.com/sticker/${asset.id}`;
      const title = asset.title ? `Check out "${asset.title}" on StickerTube!` : 'Check out this awesome sticker on StickerTube!';
      
      if (platform === 'instagram' && navigator.share) {
         try {
           await navigator.share({
             title: 'StickerTube',
             text: title,
             url: shareUrl
           });
           setShowShare(false);
           await api.post(`/shares/${asset.id}`, { platform }).catch(() => {});
           return;
         } catch (e) {
           console.log("Share cancelled or failed", e);
         }
      }

      await api.post(`/shares/${asset.id}`, { platform }).catch(() => {});
      
      if (platform === 'copy_link' || platform === 'instagram') {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        if (platform === 'instagram') {
          setTimeout(() => {
            setCopied(false);
            setShowShare(false);
            alert('Link copied! Open Instagram to share it.');
          }, 500);
        } else {
          setTimeout(() => { setCopied(false); setShowShare(false); }, 2000);
        }
        return;
      }
      
      const encodedUrl = encodeURIComponent(shareUrl);
      const encodedText = encodeURIComponent(`${title} ${shareUrl}`);

      if (platform === 'whatsapp') {
        window.open(`https://api.whatsapp.com/send?text=${encodedText}`, '_blank', 'noopener,noreferrer');
      } else if (platform === 'telegram') {
        window.open(`https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(title)}`, '_blank', 'noopener,noreferrer');
      }
      
      setShowShare(false);
    } catch (err) {
      console.error('Share error:', err);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 md:p-8" onClick={onClose}>
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

        <div
          className="relative bg-[#0a0a0a] border border-white/[0.08] rounded-3xl w-full max-w-3xl max-h-[80vh] overflow-y-auto shadow-2xl"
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
            <div className="md:w-1/2 bg-black/40 flex items-center justify-center p-4 md:p-8 min-h-[200px] md:min-h-[300px]">
              {isVideo ? (
                <video src={imageUrl} className="max-w-full max-h-[200px] md:max-h-[400px] rounded-xl" autoPlay muted loop playsInline />
              ) : (
                <img src={imageUrl} alt={asset.title} className="max-w-full max-h-[200px] md:max-h-[400px] object-contain" />
              )}
            </div>

            {/* Details */}
            <div className="md:w-1/2 p-5 md:p-6 flex flex-col">
              {/* Title */}
              <h2 className="text-lg md:text-xl font-bold text-white mb-2">{asset.title || 'Untitled'}</h2>

              {/* Creator chip */}
              <Link
                to={asset.channel_id ? `/channel/${asset.channel_id}` : '#'}
                className="inline-flex items-center gap-2 mb-4 group w-fit"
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
              <div className="flex items-center gap-4 mb-6 text-sm text-gray-400">
                <span className="flex items-center gap-1.5">
                  <Heart className="w-4 h-4 text-red-400" />
                  {likeCount}
                </span>
                <span className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-blue-400" />
                  {asset.views || asset.views_count || 0}
                </span>
                <span className="flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-green-400" />
                  {asset.downloads || asset.downloads_count || 0}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-6">
                <button
                  onClick={handleLike}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl font-medium text-sm transition-all duration-200 ${
                    liked
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : 'bg-white/[0.05] hover:bg-white/[0.08] text-gray-300 border border-white/[0.08]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                  {liked ? 'Liked' : 'Like'}
                </button>

                <button
                  onClick={handleSave}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl font-medium text-sm transition-all duration-200 ${
                    saved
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

                <div className="relative">
                  <button
                    onClick={() => setShowShare(!showShare)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl font-medium text-sm bg-white/[0.05] hover:bg-white/[0.08] text-gray-300 border border-white/[0.08] transition-all duration-200"
                  >
                    <Share2 className="w-4 h-4" />
                    Share
                  </button>

                  {/* Share dropdown */}
                  {showShare && (
                    <div className="absolute bottom-full right-0 mb-2 w-36 bg-[#151515] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden py-1 animate-in fade-in slide-in-from-bottom-2">
                      {SHARE_PLATFORMS.map((platform) => {
                        const Icon = platform.icon;
                        return (
                          <button
                            key={platform.key}
                            onClick={() => handleShare(platform.key)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-gray-300 hover:text-white transition-colors ${platform.color}`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {platform.key === 'copy_link' && copied ? 'Copied' : platform.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Tags */}
              {asset.tags && asset.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {(typeof asset.tags === 'string' ? asset.tags.split(',') : asset.tags).map((tag, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 bg-white/[0.05] border border-white/[0.08] rounded-full text-xs text-gray-400 font-medium"
                    >
                      #{typeof tag === 'string' ? tag.trim() : tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Description */}
              {asset.description && (
                <p className="text-sm text-gray-400 leading-relaxed mb-4">{asset.description}</p>
              )}
            </div>
          </div>

          {/* More from this creator */}
          {moreAssets.length > 0 && (
            <div className="border-t border-white/[0.06] p-6">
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
