import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, TrendingUp, Layers, Bookmark, Package } from 'lucide-react';

const nav = [
  { name: 'Home', icon: Home, path: '/', title: 'Home' },
  { name: 'Trending', icon: TrendingUp, path: '/trending', title: 'Trending' },
  { name: 'Subscriptions', icon: Layers, path: '/subscriptions', title: 'Subscriptions' },
  { name: 'Packs', icon: Package, path: '/packs', title: 'Sticker Packs' },
  { name: 'Saved', icon: Bookmark, path: '/saved', title: 'Saved' },
];

// Sidebar expanded width: 220px (was 288px/w-72)
// Collapsed width: 80px (w-20)
const Sidebar = ({ open }) => {
  const location = useLocation();

  return (
    <aside
      className={`hidden sm:flex flex-col fixed left-0 header-glass pb-4 z-40 overflow-hidden transition-all duration-300 ${
        open ? 'w-[220px] items-start px-3' : 'w-20 items-center px-0'
      }`}
      style={{ top: '4rem', height: 'calc(100vh - 4rem)' }}
    >
      <nav className={`flex-1 flex flex-col ${open ? 'items-start pl-1' : 'items-center'} gap-1.5 w-full pt-3`}>
        {nav.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;

          const wrapperClasses = [
            'w-full flex items-center transition-all duration-200',
            open ? 'px-3 py-2.5 rounded-xl' : 'flex-col gap-1 py-3 px-1 rounded-lg',
            active
              ? 'bg-white/10 text-white border border-white/5'
              : 'text-gray-400 hover:text-white hover:bg-white/5',
            open ? 'justify-start' : 'justify-center mx-auto',
          ].join(' ');

          const iconClasses = active ? 'w-5 h-5 text-indigo-400' : 'w-5 h-5 text-gray-400';

          return (
            <Link key={item.name} to={item.path} className={wrapperClasses} title={item.title}>
              <Icon className={iconClasses} />
              {open ? (
                <span className={`text-[13px] font-semibold ml-3 ${active ? 'text-white' : ''}`}>{item.name}</span>
              ) : (
                <span className="text-[10px] font-bold text-center mt-0.5">{item.name}</span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
