import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import MobileNav from './components/MobileNav';
import api from './services/api';

// Context
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import StickerStudio from './pages/StickerStudio';
import MonetisePage from './pages/MonetisePage';
import Wallet from './pages/Wallet';
import Channel from './pages/Channel';
import CreateChannel from './pages/CreateChannel';
import Trending from './pages/Trending';
import Saved from './pages/Saved';
import Subscriptions from './pages/Subscriptions';
import PackPage from './pages/PackPage';
import Packs from './pages/Packs';
import SearchResults from './pages/SearchResults';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;
  return !isAuthenticated ? children : <Navigate to="/" replace />;
};

function AppContent() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [categories, setCategories] = useState([]);
  const location = useLocation();

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await api.get('/categories');
        setCategories(data || []);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCategories();
  }, []);

  const hideLayout = ['/login', '/signup', '/create-channel'].includes(location.pathname);
  const isStudio = location.pathname.startsWith('/studio');

  // Sidebar widths must match Sidebar.jsx:
  // expanded → 220px, collapsed → 80px (w-20)
  const sidebarPl = sidebarOpen ? 'sm:pl-[220px]' : 'sm:pl-20';

  return (
    <div className="flex h-screen overflow-hidden bg-background text-white font-sans">
      {/* Sidebar - Desktop (hidden on studio and auth pages) */}
      {!hideLayout && !isStudio && <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />}

      {/* Main Content */}
      <div
        className={`${(hideLayout || isStudio)
            ? 'flex flex-col flex-1 overflow-hidden relative'
            : `flex flex-col flex-1 overflow-hidden relative pt-16 sm:pt-[120px] ${sidebarPl}`
          }`}
      >
        {!hideLayout && !isStudio && (
          <Navbar
            setSidebarOpen={setSidebarOpen}
            sidebarOpen={sidebarOpen}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            categories={categories}
          />
        )}

        {/* pb-20 for mobile bottom nav bar; md:pb-0 on desktop */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden w-full pb-20 md:pb-0 relative z-0 bg-black">
          {(hideLayout || isStudio) ? (
            <Routes>
              {/* Auth */}
              <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
              <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />
              <Route path="/create-channel" element={<ProtectedRoute><CreateChannel /></ProtectedRoute>} />
              {/* Studio (full-screen, no navbar/sidebar) */}
              <Route path="/studio" element={<ProtectedRoute><StickerStudio /></ProtectedRoute>} />
              <Route path="/studio/upload" element={<ProtectedRoute><StickerStudio /></ProtectedRoute>} />
              <Route path="/studio/packs" element={<ProtectedRoute><StickerStudio /></ProtectedRoute>} />
              {/* Fallback for studio routes */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          ) : (
            <div className="w-full max-w-full mx-auto px-3 md:px-5 pb-4 md:pb-5 pt-0 md:pt-1">
              <Routes>
                {/* Public */}
                <Route
                  path="/"
                  element={
                    <Home
                      activeCategory={activeCategory}
                      setActiveCategory={setActiveCategory}
                      categories={categories}
                    />
                  }
                />
                <Route path="/channel/:id" element={<Channel />} />
                <Route path="/pack/:id" element={<PackPage />} />
                <Route path="/packs" element={<Packs activeCategory={activeCategory} />} />
                <Route path="/trending" element={<Trending />} />
                <Route path="/saved" element={<Saved />} />
                <Route path="/subscriptions" element={<Subscriptions />} />
                <Route path="/search" element={<SearchResults />} />

                {/* Protected */}
                <Route path="/monetise" element={<ProtectedRoute><MonetisePage /></ProtectedRoute>} />
                <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />

                {/* Fallback */}
                <Route
                  path="*"
                  element={
                    <Home
                      activeCategory={activeCategory}
                      setActiveCategory={setActiveCategory}
                      categories={categories}
                    />
                  }
                />
              </Routes>
            </div>
          )}
        </main>

        {/* Mobile Nav (hidden on studio and auth pages) */}
        {!hideLayout && !isStudio && <MobileNav />}
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
