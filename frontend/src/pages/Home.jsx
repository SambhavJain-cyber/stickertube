import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AssetCard from '../components/AssetCard';
import AssetModal from '../components/AssetModal';
import PackCard from '../components/PackCard';
import api from '../services/api';

// Mobile-only category list (mirrors Navbar.jsx)
const CATEGORY_ICONS = {
  'All': '',
  'Funny': '😂',
  'Reactions': '😮',
  'Gaming': '🎮',
  'Animals': '🐱',
  'Memes': '🔥',
  'Anime': '🌸',
  'Cute': '💖',
  'Movies': '🎬',
  'Sports': '⚽',
  'Festivals': '🎉',
  'Bollywood': '🎥',
  'Other': '✨'
};

const PAGE_SIZE = 20;

const Home = ({ activeCategory, setActiveCategory, categories = [] }) => {
  const [feed, setFeed] = useState([]);
  const [packs, setPacks] = useState([]);
  const [columns, setColumns] = useState(4);
  const [packColumns, setPackColumns] = useState(3);
  const [loading, setLoading] = useState(true);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef(null);
  const navigate = useNavigate();

  const backendUrl = api.defaults.baseURL?.replace('/api', '') || '';

  // Initial load + category change: reset and fetch page 1
  useEffect(() => {
    const fetchFeed = async () => {
      setLoading(true);
      setFeed([]);
      setPage(1);
      setHasMore(true);
      try {
        const [{ data: feedData }, { data: packsData }] = await Promise.all([
          api.get('/feed', { params: { limit: PAGE_SIZE, offset: 0, category: activeCategory !== 'All' ? activeCategory : undefined } }),
          api.get('/packs', { params: { category: activeCategory } })
        ]);
        const items = feedData || [];
        setFeed(items);
        setHasMore(items.length === PAGE_SIZE);
        setPacks(packsData || []);
      } catch (error) {
        console.error('Failed to load feed or packs:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchFeed();
  }, [activeCategory]);

  // Load next page
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    try {
      const { data: feedData } = await api.get('/feed', {
        params: { limit: PAGE_SIZE, offset: (nextPage - 1) * PAGE_SIZE, category: activeCategory !== 'All' ? activeCategory : undefined }
      });
      const items = feedData || [];
      setFeed(prev => [...prev, ...items]);
      setPage(nextPage);
      setHasMore(items.length === PAGE_SIZE);
    } catch (error) {
      console.error('Failed to load more feed:', error);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, page, activeCategory]);

  // Intersection observer to trigger loadMore when sentinel is visible
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  const renderSkeleton = () => (
    Array(8).fill(0).map((_, i) => (
      <div key={i} className="bg-card w-full aspect-square rounded-2xl animate-pulse flex flex-col justify-between p-3">
        <div className="w-full flex-1 bg-white/[0.04] rounded-xl mb-3" />
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-white/[0.06]" />
          <div className="h-2.5 bg-white/[0.06] w-16 rounded-full" />
        </div>
      </div>
    ))
  );

  // Client-side filter (API already filters but apply as a safety net)
  const filteredFeed = activeCategory && activeCategory !== 'All'
    ? feed.filter(item => item.category_name === activeCategory || (activeCategory === 'Funny' && item.tags?.includes('funny')))
    : feed;

  // Calculate responsive column counts
  useEffect(() => {
    const calc = () => {
      const w = window.innerWidth;
      let c = 2;
      if (w >= 1280) c = 7;
      else if (w >= 1024) c = 6;
      else if (w >= 768) c = 4;
      else if (w >= 640) c = 3;
      else c = 2;
      setColumns(c);

      let pc = 1;
      if (w >= 1280) pc = 4;
      else if (w >= 1024) pc = 3;
      else if (w >= 768) pc = 2;
      else pc = 1;
      setPackColumns(pc);
    };

    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // Split feed: top two rows above packs, rest below
  const topCount = Math.max(0, columns * 2);
  const topAssets = filteredFeed.slice(0, topCount);
  const remainingAssets = filteredFeed.slice(topCount);

  const mapAsset = (asset) => {
    const imageUrl = asset.file_url?.startsWith('http')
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
      type: asset.format?.toUpperCase() || 'GIF',
      channel_id: asset.channel_id,
      tags: asset.tags || [],
      description: asset.description,
    };
  };

  const mapPack = (pack) => {
    const coverUrl = pack.cover_url
      ? (pack.cover_url.startsWith('http') ? pack.cover_url : `${backendUrl}${pack.cover_url}`)
      : null;
    return {
      id: pack.pack_id,
      title: pack.title || 'Untitled Pack',
      creator: pack.channel_name || pack.channel_handle || 'Unknown',
      count: pack.sticker_count || 0,
      cover_url: coverUrl,
      pack_type: pack.pack_type || 'free',
      images: [coverUrl, coverUrl, coverUrl],
    };
  };

  return (
    <div className="space-y-6 pb-8">
      {/* ── Mobile-only category pills (hidden on sm+) ── */}
      {setActiveCategory && (
        <div className="sm:hidden -mx-4 px-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 pb-1">
            <button
              onClick={() => setActiveCategory('All')}
              className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition-all duration-200 active:scale-95 ${
                activeCategory === 'All'
                  ? 'bg-white text-black'
                  : 'bg-white/[0.07] text-gray-300 hover:bg-white/[0.12] border border-white/[0.08]'
              }`}
            >
              <span className="whitespace-nowrap">All</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.name}
                onClick={() => setActiveCategory(cat.name)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold transition-all duration-200 active:scale-95 ${
                  activeCategory === cat.name
                    ? 'bg-white text-black'
                    : 'bg-white/[0.07] text-gray-300 hover:bg-white/[0.12] border border-white/[0.08]'
                }`}
              >
                {CATEGORY_ICONS[cat.name] && <span className="text-sm leading-none">{CATEGORY_ICONS[cat.name]}</span>}
                <span className="whitespace-nowrap">{cat.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Top stickers (2 rows) */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-2.5">
          {loading ? (
            renderSkeleton()
          ) : filteredFeed.length === 0 ? (
            <div className="col-span-full h-40 flex items-center justify-center text-gray-500 bg-white/[0.03] rounded-3xl border border-dashed border-white/10">
              No stickers found for "{activeCategory}".
            </div>
          ) : (
            topAssets.map((asset) => (
              <AssetCard
                key={asset.asset_id}
                asset={mapAsset(asset)}
                onOpen={(a) => setSelectedAsset(a)}
              />
            ))
          )}
        </div>
      </section>

      {/* Featured Packs */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold flex items-center gap-2 tracking-tight">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-purple-500">
              <path d="M21 16V8C20.9996 7.64927 20.9071 7.30699 20.7315 7.00551C20.556 6.70402 20.3033 6.45331 20 6.276L12.9999 2.228C12.6953 2.05263 12.3503 1.96041 11.9999 1.96041C11.6496 1.96041 11.3045 2.05263 10.9999 2.228L3.99994 6.276C3.69661 6.45331 3.44391 6.70402 3.26839 7.00551C3.09287 7.30699 3.00034 7.64927 2.99994 8V16C3.00034 16.3507 3.09287 16.693 3.26839 16.9945C3.44391 17.296 3.69661 17.5467 3.99994 17.724L10.9999 21.772C11.3045 21.9474 11.6496 22.0396 11.9999 22.0396C12.3503 22.0396 12.6953 21.9474 12.9999 21.772L19.9999 17.724C20.3033 17.5467 20.556 17.296 20.7315 16.9945C20.9071 16.693 20.9996 16.3507 21 16Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12 22V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3.27 6.96002L12 12.0001L20.73 6.96002" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Featured Packs
          </h2>
          <button
            onClick={() => navigate('/packs')}
            className="text-purple-400 hover:text-purple-300 text-sm font-semibold hover:underline transition-colors flex items-center gap-1"
          >
            Explore Packs
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {loading ? (
            renderSkeleton()
          ) : packs.length === 0 ? (
            <div className="col-span-full h-40 flex items-center justify-center text-gray-500 bg-white/[0.03] rounded-3xl border border-dashed border-white/10">
              No featured packs found in the database.
            </div>
          ) : (
            packs
              .slice(0, Math.max(0, packColumns))
              .map((pack) => (
                <PackCard
                  key={pack.pack_id}
                  pack={mapPack(pack)}
                  onClick={() => navigate(`/pack/${pack.pack_id}`)}
                />
              ))
          )}
        </div>
      </section>

      {/* Remaining stickers (after packs) */}
      {remainingAssets.length > 0 && (
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 mt-4">
            {remainingAssets.map((asset) => (
              <AssetCard
                key={asset.asset_id}
                asset={mapAsset(asset)}
                onOpen={(a) => setSelectedAsset(a)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Infinite scroll sentinel — triggers next page load */}
      <div ref={sentinelRef} className="w-full h-1" />

      {/* Loading more spinner */}
      {loadingMore && (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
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

export default Home;
