import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Menu, ChevronLeft, ChevronRight, Plus, Bell, LogIn, Check, Sticker } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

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

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const notifTypeLabel = (type) => {
  const map = {
    like: '❤️ Someone liked your sticker',
    follow: '👤 You have a new follower',
    download: '⬇️ Someone downloaded your sticker',
    comment: '💬 New comment on your sticker',
    sale: '💰 You made a sale',
  };
  return map[type] || '🔔 New notification';
};

const Navbar = ({ setSidebarOpen, sidebarOpen, activeCategory, setActiveCategory, categories = [] }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const categoriesRef = useRef(null);
  const dropdownRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  // Notifications state
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  // Check scroll state for arrow visibility
  const checkScroll = () => {
    const el = categoriesRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  useEffect(() => {
    const el = categoriesRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    return () => {
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close notification panel on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Fetch notifications when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    api.get('/notifications').then(({ data }) => {
      setNotifications(data || []);
      setUnreadCount((data || []).filter(n => !n.is_read).length);
    }).catch(() => { });
  }, [isAuthenticated]);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) { console.error(err); }
  };

  const scroll = (dir) => {
    const el = categoriesRef.current;
    if (!el) return;
    const amount = dir === 'left' ? -200 : 200;
    el.scrollBy({ left: amount, behavior: 'smooth' });
  };

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <>
      {/* ─── PANEL 1: Top Header (Full Width Fixed) ─── */}
      <nav className="fixed top-0 left-0 right-0 z-[100] h-16 header-glass pl-4 sm:pl-0 pr-4 md:pr-8 flex items-center justify-between gap-2 md:gap-4">
        {/* Left: Menu + Logo */}
        <div className="flex items-center shrink-0 w-auto md:w-[240px]">
          <div className="hidden sm:flex w-[80px] items-center justify-center">
            <button
              className="p-1.5 md:p-2.5 rounded-full hover:bg-white/10 text-gray-300 hover:text-white transition-all duration-200 active:scale-90 flex items-center justify-center"
              onClick={() => setSidebarOpen(prev => !prev)}
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5 md:w-6 md:h-6" />
            </button>
          </div>
          <Link to="/" className="flex items-center gap-2 md:gap-2.5 select-none group" id="logo-link">
            <Sticker className="w-6 h-6 md:w-7 md:h-7 text-purple-500 group-hover:scale-110 transition-transform" />
            <span className="hidden sm:block text-[16px] md:text-[19px] font-extrabold tracking-tight text-white group-hover:text-purple-300 transition-colors duration-200 whitespace-nowrap">
              Sticker<span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">Tube</span>
            </span>
          </Link>
        </div>

        {/* Center: Search Bar */}
        <div className="flex-1 flex justify-center px-2 md:px-4">
          <div className={`w-full max-w-[620px] relative transition-all duration-400 ${searchFocused ? 'max-w-[700px]' : ''}`}>
            <form onSubmit={handleSearch} className="flex items-center">
              <div className="relative flex-1">
                <input
                  id="search-input"
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full h-9 md:h-11 pl-4 md:pl-6 pr-10 md:pr-14 bg-white/[0.05] border border-white/[0.08] rounded-l-full text-[13px] md:text-[15px] text-gray-100 placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:bg-white/[0.08] transition-all duration-300 shadow-inner"
                  placeholder="Search channels, packs…"
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                />
              </div>
              <button
                id="search-button"
                type="submit"
                className="h-9 md:h-11 px-4 md:px-8 bg-white/[0.08] border border-l-0 border-white/[0.08] rounded-r-full hover:bg-white/[0.14] transition-colors duration-200 flex items-center justify-center group shrink-0"
                aria-label="Search"
              >
                <Search className="w-4 h-4 md:w-5 md:h-5 text-gray-400 group-hover:text-white transition-colors" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1 md:gap-4 shrink-0">
          {isAuthenticated ? (
            <>
              {/* Create button → Studio */}
              <Link
                to="/studio"
                className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white transition-all duration-200 active:scale-95 border border-white/[0.1]"
              >
                <Plus className="w-5 h-5 text-gray-300" />
                <span className="text-sm font-bold">Create</span>
              </Link>

              {/* Notifications */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setNotifOpen(p => !p)}
                  className="p-2.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-all duration-200 active:scale-95 relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center leading-none">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-3 w-80 bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl z-[150] overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
                      <span className="text-sm font-semibold text-white">Notifications</span>
                      {unreadCount > 0 && (
                        <button onClick={markAllRead} className="text-xs text-purple-400 hover:text-purple-300 transition-colors">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center">
                          <Bell className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                          <p className="text-gray-500 text-sm">No notifications yet</p>
                        </div>
                      ) : notifications.map(n => (
                        <div
                          key={n.notification_id}
                          className={`flex items-start gap-3 px-4 py-3 border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors ${!n.is_read ? 'bg-purple-500/5' : ''}`}
                        >
                          <div className="w-2 h-2 rounded-full mt-2 flex-shrink-0" style={{ background: n.is_read ? 'transparent' : '#8b5cf6' }} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-300 leading-snug">{n.message || notifTypeLabel(n.type)}</p>
                            <p className="text-xs text-gray-600 mt-0.5">{timeAgo(n.created_at)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Avatar Dropdown */}
              <div className="relative ml-1" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen(prev => !prev)}
                  className="w-10 h-10 rounded-full overflow-hidden border-2 border-transparent hover:border-purple-500 transition-all duration-200 ring-0 hover:ring-2 hover:ring-purple-500/30 flex items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600"
                  aria-label="User menu"
                >
                  {user?.display_name ? (
                    <span className="text-white font-bold text-sm">{user.display_name.charAt(0).toUpperCase()}</span>
                  ) : (
                    <span className="text-white font-bold text-sm">U</span>
                  )}
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-3 w-52 bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden py-2">
                    {/* User info */}
                    <div className="px-4 py-3 border-b border-white/[0.06]">
                      <p className="text-sm font-semibold text-white truncate">{user?.display_name || 'User'}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                    </div>
                    <Link to="/studio" onClick={() => setDropdownOpen(false)} className="flex items-center gap-3 px-4 py-3 text-sm text-gray-300 hover:bg-white/[0.05] hover:text-white transition-colors">
                      🎨 Studio
                    </Link>
                    <Link to="/wallet" onClick={() => setDropdownOpen(false)} className="flex items-center gap-3 px-4 py-3 text-sm text-gray-300 hover:bg-white/[0.05] hover:text-white transition-colors">
                      💰 Wallet
                    </Link>
                    <div className="border-t border-white/[0.06] mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        🚪 Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Guest: Sign In button */
            <Link
              to="/login"
              className="flex items-center justify-center px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-sm transition-all duration-200 shadow-lg shadow-purple-500/20 active:scale-95 gap-2"
              aria-label="Sign In"
            >
              <LogIn className="hidden sm:block w-4 h-4" />
              <span className="whitespace-nowrap">Sign In</span>
            </Link>
          )}
        </div>
      </nav>

      {/* ─── PANEL 2: Category Button Header (desktop only) ─── */}
      <div
        className={`hidden sm:flex fixed top-16 right-0 z-[90] h-14 header-glass items-center px-6 transition-all duration-300 ${sidebarOpen ? 'left-[220px]' : 'left-20'}`}
      >
        {canScrollLeft && (
          <div className="category-fade-left">
            <button
              onClick={() => scroll('left')}
              className="w-8 h-8 rounded-full bg-background/80 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all duration-200 border border-white/5"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        )}

        <div
          ref={categoriesRef}
          className="flex items-center gap-3 overflow-x-auto no-scrollbar scroll-smooth px-1 py-1"
        >
          <button
            onClick={() => setActiveCategory('All')}
            className={`category-pill ${activeCategory === 'All' ? 'category-pill-active' : 'category-pill-inactive'} transition-transform active:scale-95`}
          >
            <span className="whitespace-nowrap">All</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => setActiveCategory(cat.name)}
              className={`category-pill ${activeCategory === cat.name ? 'category-pill-active' : 'category-pill-inactive'} transition-transform active:scale-95`}
            >
              {CATEGORY_ICONS[cat.name] && <span className="text-sm leading-none">{CATEGORY_ICONS[cat.name]}</span>}
              <span className="whitespace-nowrap">{cat.name}</span>
            </button>
          ))}
        </div>

        {canScrollRight && (
          <div className="category-fade-right">
            <button
              onClick={() => scroll('right')}
              className="w-8 h-8 rounded-full bg-background/80 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all duration-200 border border-white/5"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default Navbar;
