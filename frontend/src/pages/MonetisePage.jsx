import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { Sparkles, Users, Share2, CheckCircle, Clock, XCircle, ArrowRight, Loader2, TrendingUp } from 'lucide-react';
import api from '../services/api';

const THRESHOLDS = {
  followers: 500,
  shares: 1000,
};

const EARNING_RULES = [
  { action: 'Per View', rate: '₹0.10 (10 paise)', note: 'Monetized assets only' },
  { action: 'Per Download', rate: '₹0.50 (50 paise)', note: 'Authenticated users' },
  { action: 'Per Share', rate: '₹0.30 (30 paise)', note: 'All platforms' },
  { action: 'Platform Fee', rate: '20%', note: 'Deducted from earnings' },
  { action: 'Minimum Payout', rate: '₹500', note: 'UPI or Bank Transfer' },
];

const MonetisePage = () => {
  const { user } = useAuth();
  const [channelStats, setChannelStats] = useState(null);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Get channel
        const { data: channel } = await api.get('/channels/me');
        if (!channel?.channel_id) {
          setError('no_channel');
          return;
        }

        // Get stats
        const { data: stats } = await api.get(`/channels/${channel.channel_id}/stats`);
        setChannelStats({
          followers: stats.followers_count || 0,
          shares: stats.total_shares || 0,
          views: stats.total_views || 0,
        });

        // Get application status
        const { data: appData } = await api.get('/monetisation/application');
        setApplication(appData);
      } catch (err) {
        if (err.response?.status === 404) {
          setError('no_channel');
        } else {
          console.error('Monetise fetch error:', err);
        }
      } finally {
        setLoading(false);
      }
    };

    if (user) fetchData();
  }, [user]);

  const handleApply = async () => {
    setApplying(true);
    try {
      const { data } = await api.post('/monetisation/apply');
      setApplication(data.application || { status: 'pending' });
    } catch (err) {
      console.error('Apply error:', err);
    } finally {
      setApplying(false);
    }
  };

  if (!user) {
    return <div className="flex h-[80vh] items-center justify-center text-gray-400">Please login to view monetisation.</div>;
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (error === 'no_channel') {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="bg-card border border-border rounded-3xl p-8 shadow-xl text-center">
          <Sparkles className="w-10 h-10 text-purple-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Create a Channel First</h1>
          <p className="text-gray-400 mb-6">You need a creator channel to apply for monetisation.</p>
          <Link to="/create-channel" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold">
            Create Channel
          </Link>
        </div>
      </div>
    );
  }

  const followersProgress = Math.min(100, ((channelStats?.followers || 0) / THRESHOLDS.followers) * 100);
  const sharesProgress = Math.min(100, ((channelStats?.shares || 0) / THRESHOLDS.shares) * 100);
  const isEligible = followersProgress >= 100 || sharesProgress >= 100;
  const hasApplied = application && application.status && application.status !== 'not_applied' && application.status !== 'no_channel';
  const isApproved = application?.status === 'approved';

  const getStatusDisplay = () => {
    if (!hasApplied) return null;
    const statusMap = {
      pending: { icon: Clock, label: 'Application Pending', desc: 'Your application is being reviewed.', color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
      under_review: { icon: Clock, label: 'Under Review', desc: 'An admin is reviewing your application.', color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
      approved: { icon: CheckCircle, label: 'Approved! 🎉', desc: 'You are now earning from your content.', color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
      rejected: { icon: XCircle, label: 'Rejected', desc: 'Your application was not approved. You can re-apply later.', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
    };
    return statusMap[application.status] || statusMap.pending;
  };

  const statusDisplay = getStatusDisplay();

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2.5 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-xl">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Monetisation</h1>
          <p className="text-sm text-gray-500">Earn from your stickers and GIFs</p>
        </div>
      </div>

      {/* Status banner if applied */}
      {statusDisplay && (
        <div className={`flex items-center gap-4 p-5 rounded-2xl border mb-8 ${statusDisplay.bg}`}>
          <statusDisplay.icon className={`w-6 h-6 ${statusDisplay.color} flex-shrink-0`} />
          <div>
            <h3 className={`font-bold ${statusDisplay.color}`}>{statusDisplay.label}</h3>
            <p className="text-sm text-gray-400">{statusDisplay.desc}</p>
          </div>
        </div>
      )}

      {/* Eligibility thresholds */}
      {!isApproved && (
        <div className="bg-card border border-border rounded-3xl p-6 mb-8">
          <h2 className="text-lg font-bold text-white mb-1">Eligibility Requirements</h2>
          <p className="text-sm text-gray-500 mb-6">Meet at least one threshold to apply</p>

          <div className="space-y-6">
            {/* Followers */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-400" />
                  <span className="text-sm font-medium text-gray-300">Followers</span>
                </div>
                <span className="text-sm font-bold text-white">
                  {channelStats?.followers || 0} <span className="text-gray-500 font-normal">/ {THRESHOLDS.followers}</span>
                </span>
              </div>
              <div className="h-3 bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${followersProgress >= 100 ? 'bg-green-500' : 'bg-gradient-to-r from-indigo-500 to-purple-600'}`}
                  style={{ width: `${followersProgress}%` }}
                />
              </div>
            </div>

            {/* Shares */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-pink-400" />
                  <span className="text-sm font-medium text-gray-300">Total Shares</span>
                </div>
                <span className="text-sm font-bold text-white">
                  {channelStats?.shares || 0} <span className="text-gray-500 font-normal">/ {THRESHOLDS.shares}</span>
                </span>
              </div>
              <div className="h-3 bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${sharesProgress >= 100 ? 'bg-green-500' : 'bg-gradient-to-r from-pink-500 to-rose-600'}`}
                  style={{ width: `${sharesProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Apply button */}
          {!hasApplied && (
            <button
              onClick={handleApply}
              disabled={!isEligible || applying}
              className={`mt-6 w-full py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
                isEligible
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg shadow-purple-500/20'
                  : 'bg-white/[0.04] text-gray-500 cursor-not-allowed border border-white/[0.06]'
              }`}
            >
              {applying ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  {isEligible ? 'Apply for Monetisation' : 'Not Eligible Yet'}
                  {isEligible && <ArrowRight className="w-4 h-4" />}
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* If approved, show wallet CTA */}
      {isApproved && (
        <div className="bg-gradient-to-br from-indigo-500/10 to-purple-600/10 border border-purple-500/20 rounded-3xl p-6 mb-8 text-center">
          <h2 className="text-xl font-bold text-white mb-2">You're Monetised! 💰</h2>
          <p className="text-gray-400 text-sm mb-4">Your published content is now earning revenue.</p>
          <Link
            to="/wallet"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-semibold hover:from-indigo-600 hover:to-purple-700 transition-all"
          >
            View Wallet <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Earning rules */}
      <div className="bg-card border border-border rounded-3xl p-6">
        <h2 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-purple-400" />
          How You Earn
        </h2>
        <p className="text-sm text-gray-500 mb-5">Revenue is calculated on monetised assets published after approval.</p>

        <div className="space-y-3">
          {EARNING_RULES.map((rule, i) => (
            <div key={i} className="flex items-center justify-between p-4 bg-white/[0.02] rounded-xl border border-white/[0.04]">
              <div>
                <p className="text-sm font-medium text-white">{rule.action}</p>
                <p className="text-xs text-gray-500">{rule.note}</p>
              </div>
              <span className="text-sm font-bold text-purple-400">{rule.rate}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MonetisePage;
