import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Image as ImageIcon, Camera, ArrowRight, Loader2, Info, Sparkles, Check } from 'lucide-react';
import api from '../services/api';

const CreateChannel = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [channelForm, setChannelForm] = useState({ name: '', handle: '', bio: '' });
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [creatingChannel, setCreatingChannel] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef(null);

  const handleBannerChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg('Banner image must be under 5MB');
        return;
      }
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
      setErrorMsg('');
    }
  };

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    if (!channelForm.name || !channelForm.handle) {
      setErrorMsg('Name and handle are required');
      return;
    }

    setCreatingChannel(true);
    setErrorMsg('');
    try {
      let banner_url = null;
      if (bannerFile) {
        const formData = new FormData();
        formData.append('file', bannerFile);
        const uploadRes = await api.post('/upload', formData, { 
          headers: { 'Content-Type': 'multipart/form-data' } 
        });
        banner_url = uploadRes.data.file_url;
      }

      await api.post('/channels', {
        channel_name: channelForm.name,
        handle: channelForm.handle,
        bio: channelForm.bio,
        banner_url
      });

      // Navigate to the studio home after success
      navigate('/studio');
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.response?.data?.message || 'Failed to create channel.');
    } finally {
      setCreatingChannel(false);
    }
  };

  if (!user) {
    return (
      <div className="flex h-[80vh] items-center justify-center text-gray-400 p-8 text-center">
        Please login to create your creator channel.
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-12 px-6">
      {/* Hero section */}
      <div className="text-center mb-10 overflow-hidden relative p-8 rounded-[40px] bg-gradient-to-br from-indigo-500/5 to-purple-600/5 border border-white/[0.04]">
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 blur-3xl -mr-16 -mt-16" />
        <div className="p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl w-fit mx-auto mb-6 shadow-xl shadow-purple-500/20">
          <Sparkles className="text-white w-8 h-8" />
        </div>
        <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight mb-3 italic uppercase">Start Your Channel</h1>
        <p className="text-gray-400 max-w-md mx-auto text-sm leading-relaxed">
          Create a public profile to share your stickers, GIFs, and designs with the StickerCircle community.
        </p>
      </div>

      {/* Main Card */}
      <div className="bg-card border border-border rounded-[40px] p-8 md:p-12 shadow-2xl shadow-purple-500/5 relative">
        <form onSubmit={handleCreateChannel} className="space-y-8">
          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-2">
              <Info className="w-4 h-4" />
              {errorMsg}
            </div>
          )}

          {/* Banner Upload Section */}
          <div className="group relative">
            <label className="block text-sm font-bold text-gray-400 mb-3 ml-2 uppercase tracking-widest">Channel Banner</label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`relative h-40 md:h-48 rounded-[32px] overflow-hidden bg-black/40 border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center group-hover:scale-[1.01] ${
                bannerPreview ? 'border-purple-500/50' : 'border-white/10 hover:border-white/20'
              }`}
            >
              {bannerPreview ? (
                <>
                  <img src={bannerPreview} alt="Banner preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="text-white w-8 h-8" />
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center text-gray-500 group-hover:text-gray-400">
                  <div className="p-4 rounded-full bg-white/[0.03] mb-3">
                    <Camera className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-semibold">Upload channel banner</p>
                  <p className="text-xs opacity-60">1500 x 500 recommended</p>
                </div>
              )}
              <input 
                ref={fileInputRef}
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handleBannerChange} 
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Channel Name */}
            <div>
              <label className="block text-sm font-bold text-gray-400 mb-2 ml-2 uppercase tracking-widest">Display Name</label>
              <input
                type="text"
                required
                value={channelForm.name}
                onChange={(e) => setChannelForm({ ...channelForm, name: e.target.value })}
                placeholder="E.g., Meme Station"
                className="w-full px-6 py-4 bg-white/[0.04] border border-white/[0.08] rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all font-medium"
              />
            </div>

            {/* Handle */}
            <div>
              <label className="block text-sm font-bold text-gray-400 mb-2 ml-2 uppercase tracking-widest">Handle (@name)</label>
              <div className="relative">
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-600 font-bold">@</span>
                <input
                  type="text"
                  required
                  value={channelForm.handle}
                  onChange={(e) => setChannelForm({ ...channelForm, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })}
                  placeholder="memes_of_india"
                  className="w-full pl-11 pr-6 py-4 bg-white/[0.04] border border-white/[0.08] rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all font-bold tracking-tight"
                />
              </div>
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm font-bold text-gray-400 mb-2 ml-2 uppercase tracking-widest">Your Bio</label>
            <textarea
              rows={3}
              value={channelForm.bio}
              onChange={(e) => setChannelForm({ ...channelForm, bio: e.target.value })}
              placeholder="Tell the world what you create..."
              className="w-full px-6 py-4 bg-white/[0.04] border border-white/[0.08] rounded-2xl text-white placeholder-gray-600 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all resize-none font-medium leading-relaxed"
            />
          </div>

          <div className="p-4 bg-white/[0.02] border border-white/[0.04] rounded-2xl flex items-start gap-3">
            <div className="p-1.5 bg-green-500/10 rounded-lg shrink-0">
              <Check className="text-green-400 w-4 h-4" />
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              By creating a channel, you agree to our <b>Creator Terms</b>. Your content must follow communal standards. You can earn revenue once you meet the eligibility criteria.
            </p>
          </div>

          <button
            type="submit"
            disabled={creatingChannel}
            className="w-full py-5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-[24px] font-black text-lg tracking-widest uppercase shadow-2xl shadow-purple-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 active:scale-95 group"
          >
            {creatingChannel ? (
              <><Loader2 className="w-6 h-6 animate-spin" /> Creating...</>
            ) : (
              <>Create Channel <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" /></>
            )}
          </button>
        </form>
      </div>
      
      <p className="text-center text-xs text-gray-500 mt-10">
        We respect your privacy. Only your display name and handle will be visible to the public.
      </p>
    </div>
  );
};

export default CreateChannel;
