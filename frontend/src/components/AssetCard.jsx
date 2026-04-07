import React from 'react';
import { Heart, Share2 } from 'lucide-react';

const AssetCard = ({ asset, onOpen, showFormat = false }) => {
  return (
    <div
      className="group relative bg-[#111] rounded-xl overflow-hidden cursor-pointer hover:scale-[1.025] hover:shadow-lg hover:shadow-purple-500/10 hover:border-purple-500/30 border border-white/[0.06] transition-all duration-300"
      onClick={() => onOpen && onOpen(asset)}
      id={`asset-card-${asset.id}`}
    >
      {/* Image area — square */}
      <div className="relative aspect-square bg-black overflow-hidden">
        {/* Format badge (Studio only) */}
        {showFormat && (
          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/70 backdrop-blur-sm text-[9px] font-bold tracking-widest text-white uppercase z-10 border border-white/10">
            {asset.type}
          </span>
        )}
        <img
          src={asset.image}
          alt={asset.title || `Sticker by ${asset.creator}`}
          className="w-full h-full object-contain p-2 group-hover:scale-110 transition-transform duration-300"
          loading="lazy"
        />
        {/* Removing the bottom gradient to prevent UI overlap */}
      </div>

      {/* Info row */}
      <div className="flex flex-col gap-1.5 px-2.5 pt-2.5 pb-3">
        <p className="text-white text-[13px] sm:text-sm font-semibold truncate leading-tight tracking-wide">
          {asset.title || 'Untitled'}
        </p>
        <div className="flex items-center justify-between gap-1">
          {/* Avatar + channel name */}
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <img
              src={asset.avatar}
              alt={asset.creator}
              className="w-5 h-5 rounded-full border border-white/10 flex-shrink-0"
            />
            <span className="text-xs text-gray-400 truncate">@{asset.creator}</span>
          </div>
          {/* Likes */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <div className="flex items-center gap-1 text-rose-400">
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span className="text-xs font-semibold tabular-nums">{asset.likes ?? 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssetCard;
