import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Search, Users, Package, ChevronRight, ChevronLeft,
  CheckCircle, Loader2, Sticker, Image as ImageIcon, X
} from 'lucide-react';
import AssetModal from '../components/AssetModal';
import api from '../services/api';

// ─── Helpers ───────────────────────────────────────────────────────────────

const backendBase = (api.defaults.baseURL || '').replace('/api', '');

const toAbsUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return `${backendBase}${url}`;
};

const fmtCount = (n = 0) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
};

// ─── Channel Card ───────────────────────────────────────────────────────────

const ChannelResultCard = ({ channel, navigate }) => {
  const letters = (channel.channel_name || 'CH').substring(0, 2).toUpperCase();
  const avatarSrc = toAbsUrl(channel.avatar_url);

  return (
    <div
      className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-5 sm:p-7 bg-white/[0.03] border border-white/[0.07] rounded-2xl hover:bg-white/[0.055] transition-all duration-300 cursor-pointer group"
      onClick={() => navigate(`/channel/${channel.channel_id}`)}
      id={`channel-card-${channel.channel_id}`}
    >
      {/* Avatar */}
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-white/10 flex-shrink-0 bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center shadow-xl">
        {avatarSrc ? (
          <img src={avatarSrc} alt={channel.channel_name} className="w-full h-full object-cover" />
        ) : (
          <span className="text-white text-3xl font-bold">{letters}</span>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
          <h2 className="text-white text-lg sm:text-xl font-bold group-hover:text-purple-300 transition-colors">
            {channel.channel_name}
          </h2>
          <CheckCircle className="w-4 h-4 text-purple-400 fill-purple-400/20 flex-shrink-0 hidden sm:block" />
        </div>
        <p className="text-gray-400 text-sm mb-2">@{channel.handle}</p>
        <div className="flex items-center justify-center sm:justify-start gap-3 text-xs text-gray-500 mb-3">
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {fmtCount(channel.subscribers_count || 0)} subscribers
          </span>
          <span className="w-1 h-1 rounded-full bg-gray-700" />
          <span className="flex items-center gap-1">
            <Package className="w-3.5 h-3.5" />
            {channel.packs?.length || 0} packs
          </span>
          <span className="w-1 h-1 rounded-full bg-gray-700" />
          <span className="flex items-center gap-1">
            <ImageIcon className="w-3.5 h-3.5" />
            {channel.stickers?.length || 0} stickers
          </span>
        </div>
        {channel.bio && (
          <p className="text-gray-400 text-sm line-clamp-2 max-w-xl leading-relaxed">{channel.bio}</p>
        )}
      </div>

      {/* Subscribe button */}
      <div className="flex-shrink-0" onClick={e => { e.stopPropagation(); navigate(`/channel/${channel.channel_id}`); }}>
        <button className="px-6 py-2.5 rounded-full bg-white text-black text-sm font-bold hover:bg-gray-100 transition-all duration-200 active:scale-95 whitespace-nowrap">
          View Channel
        </button>
      </div>
    </div>
  );
};

// ─── Pack Horizontal Scroll ─────────────────────────────────────────────────

const PackScrollRow = ({ packs, navigate }) => {
  const rowRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const checkScroll = () => {
    const el = rowRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    return () => { el.removeEventListener('scroll', checkScroll); window.removeEventListener('resize', checkScroll); };
  }, [packs]);

  const scroll = (dir) => rowRef.current?.scrollBy({ left: dir === 'left' ? -280 : 280, behavior: 'smooth' });

  if (!packs?.length) return null;

  return (
    <div className="relative">
      {/* Scroll arrows */}
      {canLeft && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-9 h-9 rounded-full bg-[#1a1a1a] border border-white/10 flex items-center justify-center text-gray-300 hover:text-white hover:bg-[#2a2a2a] transition-all shadow-xl"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}
      {canRight && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-9 h-9 rounded-full bg-[#1a1a1a] border border-white/10 flex items-center justify-center text-gray-300 hover:text-white hover:bg-[#2a2a2a] transition-all shadow-xl"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}

      <div
        ref={rowRef}
        className="flex gap-4 overflow-x-auto no-scrollbar pb-2 scroll-smooth"
        style={{ scrollSnapType: 'x mandatory' }}
      >
        {packs.map(pack => {
          const coverSrc = toAbsUrl(pack.cover_url);
          const isPremium = pack.pack_type === 'premium';
          return (
            <div
              key={pack.pack_id}
              id={`pack-card-${pack.pack_id}`}
              className="flex-shrink-0 w-44 sm:w-52 group cursor-pointer"
              style={{ scrollSnapAlign: 'start' }}
              onClick={() => navigate(`/pack/${pack.pack_id}`)}
            >
              {/* Cover */}
              <div className="w-full aspect-square rounded-xl overflow-hidden bg-white/[0.04] border border-white/[0.06] mb-2.5 relative">
                {coverSrc ? (
                  <img
                    src={coverSrc}
                    alt={pack.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-8 h-8 text-gray-600" />
                  </div>
                )}
                {/* type badge */}
                <span className={`absolute top-2 right-2 text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase border ${isPremium ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' : 'bg-green-500/20 text-green-400 border-green-500/30'}`}>
                  {isPremium ? 'Premium' : 'Free'}
                </span>
              </div>
              <p className="text-white text-sm font-semibold truncate group-hover:text-purple-300 transition-colors">{pack.title}</p>
              <p className="text-gray-500 text-xs mt-0.5">{pack.sticker_count || 0} stickers</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Sticker Mini-Card ────────────────────────────────────────────────────────

const StickerMiniCard = ({ asset, onOpen }) => {
  const imgSrc = toAbsUrl(asset.thumbnail_url || asset.file_url);
  return (
    <div
      id={`sticker-${asset.asset_id}`}
      className="group relative bg-[#111] rounded-xl overflow-hidden cursor-pointer hover:scale-[1.04] hover:shadow-lg hover:shadow-purple-500/10 border border-white/[0.06] hover:border-purple-500/30 transition-all duration-300 aspect-square"
      onClick={() => onOpen && onOpen(asset)}
    >
      <img
        src={imgSrc}
        alt={asset.title}
        className="w-full h-full object-contain p-2 group-hover:scale-110 transition-transform duration-300"
        loading="lazy"
      />
      {/* Overlay on hover */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-end p-2 opacity-0 group-hover:opacity-100">
        <p className="text-white text-[11px] font-semibold truncate w-full text-center drop-shadow">{asset.title}</p>
      </div>
    </div>
  );
};

// ─── Channel Result Block ───────────────────────────────────────────────────

const ChannelBlock = ({ channel, navigate, onStickerOpen }) => {
  return (
    <section className="mb-10" id={`result-channel-${channel.channel_id}`}>
      {/* Channel header card */}
      <ChannelResultCard channel={channel} navigate={navigate} />

      {/* Packs section */}
      {channel.packs?.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-4">
            <Package className="w-4 h-4 text-purple-400" />
            <h3 className="text-white font-semibold text-sm tracking-wide">Packs</h3>
            <span className="text-gray-600 text-xs">({channel.packs.length})</span>
          </div>
          <PackScrollRow packs={channel.packs} navigate={navigate} />
        </div>
      )}

      {/* Stickers grid */}
      {channel.stickers?.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center gap-2 mb-4">
            <Sticker className="w-4 h-4 text-indigo-400" />
            <h3 className="text-white font-semibold text-sm tracking-wide">Stickers</h3>
            <span className="text-gray-600 text-xs">({channel.stickers.length})</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
            {channel.stickers.map(s => (
              <StickerMiniCard
                key={s.asset_id}
                asset={{ ...s, channel_id: channel.channel_id }}
                onOpen={(a) => onStickerOpen({ ...a, creator: channel.handle || channel.channel_name, channel_id: channel.channel_id })}
              />
            ))}
          </div>
        </div>
      )}

      {/* Separator */}
      <div className="mt-10 border-b border-white/[0.05]" />
    </section>
  );
};

// ─── Main Page ──────────────────────────────────────────────────────────────

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';

  const [inputVal, setInputVal] = useState(query);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);

  const inputRef = useRef(null);

  // Run search whenever query changes in URL
  useEffect(() => {
    if (!query) { setResults([]); setSearched(false); return; }
    setInputVal(query);
    (async () => {
      setLoading(true);
      setSearched(false);
      try {
        const { data } = await api.get(`/search/channels?q=${encodeURIComponent(query)}`);
        setResults(data || []);
      } catch (err) {
        console.error('Search error:', err);
        setResults([]);
      } finally {
        setLoading(false);
        setSearched(true);
      }
    })();
  }, [query]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = inputVal.trim();
    if (!q) return;
    setSearchParams({ q });
  };

  // Build mapped asset for modal
  const handleStickerOpen = (asset) => {
    const backendUrl = backendBase;
    setSelectedAsset({
      id: asset.asset_id,
      title: asset.title || 'Untitled',
      image: toAbsUrl(asset.thumbnail_url || asset.file_url),
      creator: asset.creator || '',
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(asset.creator || 'U')}&background=6d28d9&color=fff`,
      likes: asset.likes_count || 0,
      views_count: asset.views_count || 0,
      downloads_count: asset.downloads_count || 0,
      type: (asset.format || '').toLowerCase() === 'gif' ? 'GIF' : 'STICKER',
      channel_id: asset.channel_id,
      format: (asset.format || '').toLowerCase(),
    });
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* ── Search bar (mobile inline, desktop: reflected in Navbar) */}
      <div className="sm:hidden px-4 py-3 border-b border-white/[0.06] bg-[#0a0a0a] sticky top-0 z-20">
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              id="search-results-input"
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              type="text"
              placeholder="Search StickerCircle…"
              className="w-full h-10 pl-4 pr-10 bg-white/[0.06] border border-white/[0.09] rounded-full text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-purple-500/40 transition-all"
            />
            {inputVal && (
              <button type="button" onClick={() => { setInputVal(''); inputRef.current?.focus(); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button type="submit" className="w-10 h-10 rounded-full bg-purple-600 hover:bg-purple-500 flex items-center justify-center transition-colors flex-shrink-0">
            <Search className="w-4 h-4 text-white" />
          </button>
        </form>
      </div>

      {/* ── Page content ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-full border-2 border-purple-500/30 border-t-purple-500 animate-spin" />
              <Search className="w-5 h-5 text-purple-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <p className="text-gray-400 text-sm">Searching for <span className="text-white font-medium">"{query}"</span>…</p>
          </div>
        )}

        {/* Results */}
        {!loading && searched && (
          <>
            {/* Result count header */}
            <div className="mb-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/[0.06]" />
              <p className="text-gray-500 text-xs whitespace-nowrap">
                {results.length === 0
                  ? 'No results'
                  : `${results.length} channel${results.length !== 1 ? 's' : ''}`} for&nbsp;
                <span className="text-gray-300 font-medium">"{query}"</span>
              </p>
              <div className="h-px flex-1 bg-white/[0.06]" />
            </div>

            {results.length === 0 ? (
              /* Empty state */
              <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
                <div className="w-20 h-20 rounded-full bg-white/[0.04] border border-white/[0.07] flex items-center justify-center mb-2">
                  <Search className="w-8 h-8 text-gray-600" />
                </div>
                <h2 className="text-white text-xl font-bold">No results found</h2>
                <p className="text-gray-500 max-w-sm text-sm leading-relaxed">
                  We couldn't find any channels matching <span className="text-gray-300 font-medium">"{query}"</span>.
                  Try a different search term.
                </p>
                <Link to="/" className="mt-4 px-6 py-2.5 rounded-full bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors">
                  Go Home
                </Link>
              </div>
            ) : (
              /* Channel blocks */
              <div>
                {results.map(channel => (
                  <ChannelBlock
                    key={channel.channel_id}
                    channel={channel}
                    navigate={navigate}
                    onStickerOpen={handleStickerOpen}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Initial (no query) */}
        {!loading && !searched && !query && (
          <div className="flex flex-col items-center justify-center py-32 text-center gap-4">
            <div className="w-20 h-20 rounded-full bg-white/[0.04] border border-white/[0.07] flex items-center justify-center mb-2 animate-pulse">
              <Search className="w-8 h-8 text-gray-600" />
            </div>
            <h2 className="text-white text-xl font-bold">Search StickerCircle</h2>
            <p className="text-gray-500 text-sm max-w-sm">Search for a channel name or handle to find sticker packs and stickers.</p>
          </div>
        )}
      </div>

      {/* Asset Modal */}
      <AssetModal
        asset={selectedAsset}
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
      />
    </div>
  );
};

export default SearchResults;
