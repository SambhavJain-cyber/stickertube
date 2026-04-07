import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, ImageIcon, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MobileNav = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Home', icon: Home, path: '/' },
    { name: 'Explore', icon: Compass, path: '/explore' },
    { name: 'Studio', icon: ImageIcon, path: isAuthenticated ? '/studio' : '/login' },
    { name: 'Profile', icon: User, path: isAuthenticated ? '/wallet' : '/login' },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-black/90 backdrop-blur-lg border-t border-white/[0.06] px-6 py-3 flex items-center justify-between pb-safe">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.path;
        return (
          <Link
            key={item.name}
            to={item.path}
            className={`flex flex-col items-center gap-1 transition-colors ${
              active ? 'text-white' : 'text-gray-500 hover:text-white'
            }`}
          >
            <Icon className="w-6 h-6" />
            <span className="text-[10px] font-medium">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileNav;
