import React from 'react';

const PackCard = ({ pack, onClick }) => {
  const hasCover = !!pack.cover_url;
  const isPremium = pack.pack_type === 'premium';

  return (
    <div
      className="group bg-card border border-border rounded-3xl p-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:shadow-purple-500/10 cursor-pointer overflow-hidden relative w-full h-auto"
      onClick={onClick}
    >
      {/* Image area */}
      <div className="flex gap-2 mb-4 h-40 md:h-48 rounded-2xl overflow-hidden">
        {hasCover ? (
          /* Single cover thumbnail */
          <div className="w-full h-full rounded-2xl overflow-hidden relative shadow-inner bg-black/40">
            <img
              src={pack.cover_url}
              alt={pack.title}
              className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        ) : (
          /* 3-image sticker collage fallback */
          <>
            <div className="flex-1 rounded-2xl overflow-hidden relative shadow-inner bg-black/40">
              <img
                src={pack.images?.[0] || ''}
                alt={pack.title}
                className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="flex flex-col gap-2 w-1/3">
              <div className="flex-1 rounded-2xl overflow-hidden relative shadow-inner bg-black/40">
                <img
                  src={pack.images?.[1] || ''}
                  alt={pack.title}
                  className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500 delay-75"
                />
              </div>
              <div className="flex-1 rounded-2xl overflow-hidden relative shadow-inner bg-black/40">
                <img
                  src={pack.images?.[2] || ''}
                  alt={pack.title}
                  className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500 delay-150"
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Info row */}
      <div className="flex items-center justify-between px-1">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-white mb-0.5 tracking-tight group-hover:text-purple-400 transition-colors truncate">
            {pack.title}
          </h3>
          <p className="text-xs text-gray-400 truncate">
            {pack.count} Stickers <span className="text-gray-600 mx-1">•</span> @{pack.creator}
          </p>
        </div>
        {/* FREE / PREMIUM badge */}
        <span
          className={`ml-3 flex-shrink-0 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide border ${
            isPremium
              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              : 'bg-green-500/10 text-green-400 border-green-500/20'
          }`}
        >
          {isPremium ? 'Premium' : 'Free'}
        </span>
      </div>
    </div>
  );
};

export default PackCard;
