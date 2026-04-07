import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { BarChart3, Users, Image as ImageIcon, TrendingUp, DollarSign } from 'lucide-react';
import api, { backendUrl } from '../services/api';

const CreatorDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [myAssets, setMyAssets] = useState([]);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setLoading(true);
        // Step 1: get My Channel
        const { data: channel } = await api.get('/channels/me');
        if (!channel || !channel.channel_id) {
          throw { response: { status: 404 } }; // Fake a 404 if weirdly empty
        }

        // Step 2: Grab full stats from that channel id
        const { data: statsData } = await api.get(`/channels/${channel.channel_id}/stats`);

        // Step 3: Fetch uploaded assets
        const { data: assetsData } = await api.get('/assets/my');
        setMyAssets(assetsData || []);

        setStats({
          followers: statsData.followers_count || 0,
          totalViews: statsData.total_views || 0,
          totalRevenue: 0, 
          assetCount: assetsData?.length || 0,
        });
      } catch (err) {
        if (err.response && err.response.status === 404) {
          // No channel, so no stats yet.
          setStats({
            followers: 0,
            totalViews: 0,
            totalRevenue: 0,
            assetCount: 0,
          });
        } else {
          setError('Failed to load dashboard statistics.');
        }
      } finally {
        setLoading(false);
      }
    };
    if (user) {
      fetchDashboardStats();
    }
  }, [user]);

  if (!user) {
    return (
      <div className="flex h-[80vh] items-center justify-center text-gray-400">
        Please login to view dashboard.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-8">
        <h1 className="text-3xl font-bold mb-8">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-card h-32 rounded-3xl border border-border"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="p-8 text-red-500 bg-red-500/10 rounded-2xl border border-red-500/20 max-w-2xl mx-auto mt-10 text-center">{error}</div>;
  }

  const statCards = [
    { label: 'Total Views', value: stats.totalViews.toLocaleString(), icon: TrendingUp, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Followers', value: stats.followers.toLocaleString(), icon: Users, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { label: 'Total Assets', value: stats.assetCount.toLocaleString(), icon: ImageIcon, color: 'text-green-500', bg: 'bg-green-500/10' },
    { label: 'Estimated Revenue', value: `$${stats.totalRevenue.toFixed(2)}`, icon: DollarSign, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  ];

  return (
    <div className="max-w-6xl mx-auto py-8">
      <div className="flex items-center gap-3 mb-8">
        <BarChart3 className="text-purple-500 w-8 h-8" />
        <h1 className="text-3xl font-bold tracking-tight">Creator Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {statCards.map((stat, idx) => (
          <div key={idx} className="bg-card border border-border rounded-3xl p-6 transition-transform hover:scale-105 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-2xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
            <h3 className="text-gray-400 font-medium text-sm mb-1">{stat.label}</h3>
            <p className="text-2xl font-bold text-white tracking-tight">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-3xl p-8 mb-8 text-center min-h-[100px] flex flex-col items-center justify-center">
        <h2 className="text-xl font-bold mb-2">Performance Charts</h2>
        <p className="text-gray-400 text-sm">Integrate Chart.js or Recharts here for visualization of data.</p>
      </div>

      <div>
        <h2 className="text-2xl font-bold tracking-tight mb-6">Manage Your Uploads</h2>
        {myAssets.length === 0 ? (
          <div className="bg-card border border-border border-dashed rounded-3xl p-12 text-center text-gray-500 min-h-[200px] flex items-center justify-center">
            You haven't uploaded any stickers yet. Get creating!
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {myAssets.map((asset) => {
              const fileUrl = asset.file_url?.startsWith('http') ? asset.file_url : `${backendUrl}${asset.file_url}`;
              const thumbUrl = asset.thumbnail_url?.startsWith('http') ? asset.thumbnail_url : `${backendUrl}${asset.thumbnail_url}`;

              return (
                <div key={asset.asset_id} className="bg-card rounded-2xl overflow-hidden border border-border flex flex-col hover:border-purple-500/50 transition-colors group relative">
                  <div className="h-40 bg-black/50 overflow-hidden relative">
                    {(asset.format === 'mp4' || asset.format === 'video') ? (
                      <video src={fileUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" muted loop autoPlay playsInline />
                    ) : (
                      <img src={thumbUrl || fileUrl} alt={asset.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    )}
                    <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-sm text-xs font-semibold px-2 py-1 rounded-md text-white/90">
                      {asset.status === 'published' ? '🟢 Live' : '🟠 Processing'}
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-white mb-1 truncate">{asset.title}</h3>
                    <p className="text-xs text-gray-400">{new Date(asset.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default CreatorDashboard;
