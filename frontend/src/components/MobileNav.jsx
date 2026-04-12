import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, TrendingUp, Plus, Package, Bookmark } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MobileNav = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Home', icon: Home, path: '/' },
    { name: 'Trending', icon: TrendingUp, path: '/trending' },
    { name: 'Create', icon: Plus, path: isAuthenticated ? '/studio' : '/login', isCreate: true },
    { name: 'Packs', icon: Package, path: '/packs' },
    { name: 'Saved', icon: Bookmark, path: '/saved' },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-black/90 backdrop-blur-lg border-t border-white/[0.06] px-6 py-2 flex items-center justify-between pb-safe">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.path;
        
        if (item.isCreate) {
          return (
            <Link
              key={item.name}
              to={item.path}
              className="flex flex-col items-center justify-center -mt-5 relative z-10"
            >
              <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg shadow-purple-500/30 border-[4px] border-[#0a0a0a] hover:scale-105 transition-transform">
                <Icon className="w-6 h-6 text-white" />
              </div>
              <span className="text-[10px] font-medium text-gray-400 mt-1">{item.name}</span>
            </Link>
          );
        }

        return (
          <Link
            key={item.name}
            to={item.path}
            className={`flex flex-col items-center gap-1 transition-colors w-12 ${
              active ? 'text-white' : 'text-gray-500 hover:text-white'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileNav;
