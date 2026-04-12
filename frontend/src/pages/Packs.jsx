import React, { useState, useEffect } from 'react';
import { Package, Search, Filter, Loader2 } from 'lucide-react';
import PackCard from '../components/PackCard';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Packs = ({ activeCategory }) => {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const backendUrl = api.defaults.baseURL?.replace('/api', '') || '';

  useEffect(() => {
    const fetchPacks = async () => {
      setLoading(true);
      try {
        // The backend now supports ?category=...
        const { data } = await api.get('/packs', {
          params: { category: activeCategory }
        });
        setPacks(data || []);
      } catch (error) {
        console.error('Failed to load packs:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPacks();
  }, [activeCategory]);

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
    <div className="space-y-8 pb-12 animate-in fade-in duration-500">
      {/* Grid Section */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array(8).fill(0).map((_, i) => (
            <div key={i} className="bg-card w-full aspect-[4/3] rounded-3xl animate-pulse border border-white/5" />
          ))}
        </div>
      ) : packs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center bg-white/[0.02] rounded-[40px] border border-dashed border-white/10">
          <div className="w-20 h-20 bg-white/[0.05] rounded-full flex items-center justify-center mb-6">
            <Search className="w-10 h-10 text-gray-600" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">No packs found</h2>
          <p className="text-gray-500 max-w-sm">
            We couldn't find any sticker packs in the <strong>"{activeCategory}"</strong> category. Try exploring a different category!
          </p>
          <button 
            onClick={() => navigate('/')}
            className="mt-8 px-8 py-3 bg-white text-black font-bold rounded-2xl hover:bg-gray-200 transition-all active:scale-95"
          >
            Go Back Home
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {packs.map((pack) => (
            <div key={pack.pack_id} className="transform transition-all duration-300 hover:-translate-y-1">
              <PackCard
                pack={mapPack(pack)}
                onClick={() => navigate(`/pack/${pack.pack_id}`)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Pagination or "End of list" marker can go here */}
      {!loading && packs.length > 0 && (
         <div className="flex justify-center pt-8">
            <div className="px-6 py-3 bg-white/[0.04] border border-white/[0.1] rounded-full text-xs font-bold text-gray-500 uppercase tracking-[0.2em]">
               You've reached the end
            </div>
         </div>
      )}
    </div>
  );
};

export default Packs;
