import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  UploadCloud, Image as ImageIcon, CheckCircle, Tag, X,
  BarChart3, Settings, Trash2, Archive, Send, Loader2, Filter, Package, Eye, Users, DollarSign, ExternalLink, Sticker
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Area, AreaChart
} from 'recharts';
import api from '../services/api';

const STATUS_BADGES = {
  processing: { icon: '🔄', label: 'Processing', color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
  draft: { icon: '📝', label: 'Draft', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  pending_review: { icon: '⏳', label: 'Pending Review', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
  published: { icon: '🟢', label: 'Live', color: 'bg-green-500/10 text-green-400 border-green-500/20' },
  rejected: { icon: '❌', label: 'Rejected', color: 'bg-red-500/10 text-red-400 border-red-500/20' },
  flagged: { icon: '🚩', label: 'Flagged', color: 'bg-red-500/10 text-red-400 border-red-500/20' },
  archived: { icon: '📦', label: 'Archived', color: 'bg-gray-500/10 text-gray-400 border-gray-500/20' },
};

const StickerStudio = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState(location.pathname.includes('/upload') ? 'upload' : location.pathname.includes('/packs') ? 'packs' : 'stickers');
  const [channelId, setChannelId] = useState(null);
  const [channel, setChannel] = useState(null);
  const [hasChannel, setHasChannel] = useState(null);

  // Upload state
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [tagChips, setTagChips] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // My Stickers state
  const [myAssets, setMyAssets] = useState([]);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [sortBy, setSortBy] = useState('newest');

  // Pack Upload state
  const [packName, setPackName] = useState('');
  const [packDescription, setPackDescription] = useState('');
  const [packType, setPackType] = useState('free');
  const [packPrice, setPackPrice] = useState('');
  const [packThumbnailFile, setPackThumbnailFile] = useState(null);
  const [packThumbnailPreview, setPackThumbnailPreview] = useState('');
  const [packFiles, setPackFiles] = useState([]);
  const [packUploading, setPackUploading] = useState(false);
  const [packUploadProgress, setPackUploadProgress] = useState('');
  const [packUploadSuccess, setPackUploadSuccess] = useState(false);
  const packThumbInputRef = useRef(null);
  const packFilesInputRef = useRef(null);

  // My Packs state
  const [myPacks, setMyPacks] = useState([]);
  const [packsLoading, setPacksLoading] = useState(false);

  // Channel Settings state
  const [settingsName, setSettingsName] = useState('');
  const [settingsHandle, setSettingsHandle] = useState('');
  const [handleAvailable, setHandleAvailable] = useState(true);
  const [isCheckingHandle, setIsCheckingHandle] = useState(false);
  const [settingsBio, setSettingsBio] = useState('');
  const [settingsDisplayName, setSettingsDisplayName] = useState('');
  const [settingsPhone, setSettingsPhone] = useState('');
  const [settingsBanner, setSettingsBanner] = useState(null);
  const [settingsBannerPreview, setSettingsBannerPreview] = useState('');
  const [settingsAvatar, setSettingsAvatar] = useState(null);
  const [settingsAvatarPreview, setSettingsAvatarPreview] = useState('');
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const settingsBannerRef = useRef(null);
  const settingsAvatarRef = useRef(null);

  // Mobile dropdown state
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState(false);
  const mobileDropdownRef = useRef(null);

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [timeRange, setTimeRange] = useState('30');

  const backendUrl = api.defaults.baseURL?.replace('/api', '') || '';

  useEffect(() => {
    const checkChannel = async () => {
      try {
        const { data } = await api.get('/channels/me');
        if (data && data.channel_id) {
          setChannelId(data.channel_id);
          setChannel(data);
          setHasChannel(true);
          setSettingsName(data.channel_name || '');
          setSettingsHandle(data.handle || '');
          setSettingsBio(data.bio || '');
          setSettingsBannerPreview(data.banner_url ? (data.banner_url.startsWith('http') ? data.banner_url : `${backendUrl}${data.banner_url}`) : '');
          setSettingsAvatarPreview(data.avatar_url ? (data.avatar_url.startsWith('http') ? data.avatar_url : `${backendUrl}${data.avatar_url}`) : '');
        } else {
          setHasChannel(false);
        }
      } catch (err) {
        if (err.response?.status === 404) setHasChannel(false);
      }
    };
    const fetchUserProfile = async () => {
      try {
        const { data } = await api.get('/users/profile');
        setSettingsDisplayName(data.display_name || '');
        setSettingsPhone(data.phone_number || '');
      } catch (err) {
        console.error('Failed to load profile', err);
      }
    };
    const fetchCategories = async () => {
      try {
        const { data } = await api.get('/categories');
        setCategories(data || []);
        if (data?.length > 0) setCategoryId(data[0].category_id);
      } catch (err) {
        console.error('Failed to load categories', err);
      }
    };
    if (user) {
      checkChannel();
      fetchUserProfile();
      fetchCategories();
    }
  }, [user, backendUrl]);

  // Handle click outside for mobile dropdown
  useEffect(() => {
    const handleClick = (e) => {
      if (mobileDropdownRef.current && !mobileDropdownRef.current.contains(e.target)) {
        setMobileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    if (hasChannel) {
      if (activeTab === 'stickers') fetchMyAssets();
      if (activeTab === 'packs') fetchMyPacks();
      if (activeTab === 'analytics') fetchAnalytics();
    }
  }, [activeTab, hasChannel, timeRange]);

  const fetchMyAssets = async () => {
    setAssetsLoading(true);
    try {
      const { data } = await api.get('/assets/my');
      setMyAssets(data || []);
    } catch { } finally { setAssetsLoading(false); }
  };

  const fetchMyPacks = async () => {
    setPacksLoading(true);
    try {
      const { data } = await api.get('/packs/my');
      setMyPacks(data || []);
    } catch { } finally { setPacksLoading(false); }
  };

  const handleArchivePack = async (packId) => {
    try { await api.patch(`/packs/${packId}`, { status: 'archived' }); fetchMyPacks(); } catch (err) { console.error(err); }
  };

  const handleUnarchivePack = async (packId) => {
    try { await api.patch(`/packs/${packId}`, { status: 'published' }); fetchMyPacks(); } catch (err) { console.error(err); }
  };

  const handleDeletePack = async (packId) => {
    if (!window.confirm('Delete this pack? This cannot be undone.')) return;
    try { await api.delete(`/packs/${packId}`); fetchMyPacks(); } catch (err) { console.error(err); }
  };

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const { data } = await api.get(`/analytics/channel?days=${timeRange}`);
      setAnalytics(data);
    } catch { setAnalytics(null); } finally { setAnalyticsLoading(false); }
  };

  // Tag Handling
  const handleTagInput = (e) => {
    const val = e.target.value;
    if (val.endsWith(',') || val.endsWith(' ')) {
      const tag = val.slice(0, -1).trim();
      if (tag && !tagChips.includes(tag)) setTagChips([...tagChips, tag]);
      setTags('');
    } else {
      setTags(val);
    }
  };
  const removeTag = (tag) => setTagChips(tagChips.filter(t => t !== tag));

  // Sticker Upload
  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e) => {
    e.preventDefault(); setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) { setFile(f); setPreview(URL.createObjectURL(f)); }
  };
  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (f) { setFile(f); setPreview(URL.createObjectURL(f)); }
  };

  const handleUpload = async () => {
    if (!file || !title || !channelId) return;
    setUploading(true); setUploadSuccess(false); setUploadError(''); setUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => { if (e.total) setUploadProgress(Math.round((e.loaded / e.total) * 100)); }
      });
      const { file_url, thumbnail_url, format, size } = uploadRes.data;
      const img = new Image(); img.src = preview;
      await new Promise(resolve => { img.onload = resolve; });

      await api.post('/assets', {
        channel_id: channelId, category_id: categoryId || '1', title, description,
        file_url, thumbnail_url, format, width_px: img.width || 500, height_px: img.height || 500,
        duration_ms: 0, file_size_bytes: size || file.size, tags: tagChips.join(',')
      });

      setUploadSuccess(true);
      setFile(null); setPreview(''); setTitle(''); setDescription(''); setTags(''); setTagChips([]); setUploadProgress(100);
      setTimeout(() => { setActiveTab('stickers'); fetchMyAssets(); }, 1500);
    } catch (err) {
      setUploadError(err.response?.data?.error || 'Upload failed');
    } finally { setUploading(false); }
  };

  // Asset Actions
  const handlePublish = async (assetId) => {
    try { await api.patch(`/assets/${assetId}`, { status: 'pending_review' }); fetchMyAssets(); } catch { }
  };
  const handleArchive = async (assetId) => {
    try { await api.patch(`/assets/${assetId}`, { status: 'archived' }); fetchMyAssets(); } catch { }
  };
  const handleUnarchive = async (assetId) => {
    try { await api.patch(`/assets/${assetId}`, { status: 'published' }); fetchMyAssets(); } catch { }
  };
  const handleDelete = async (assetId) => {
    try { await api.delete(`/assets/${assetId}`); fetchMyAssets(); } catch { }
  };

  // Pack Upload Logic
  const generateTitle = (packName, index) => `${packName || 'Pack'} - Sticker ${index + 1}`;

  useEffect(() => {
    if (!packName) return;
    setPackFiles(prev => prev.map((item, i) => ({
      ...item,
      title: item.customTitle ? item.title : generateTitle(packName, i)
    })));
  }, [packName]);

  const handlePackThumbnailChange = (e) => {
    const f = e.target.files[0];
    if (f) { setPackThumbnailFile(f); setPackThumbnailPreview(URL.createObjectURL(f)); }
  };

  const handlePackFilesDrop = (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/') || f.type.startsWith('video/'));
    addPackFiles(files);
  };

  const handlePackFilesSelect = (e) => {
    const files = Array.from(e.target.files);
    addPackFiles(files);
  };

  const addPackFiles = (files) => {
    const newFiles = files.map((f, i) => ({
      file: f,
      preview: URL.createObjectURL(f),
      title: generateTitle(packName, packFiles.length + i),
      customTitle: false
    }));
    setPackFiles(prev => [...prev, ...newFiles]);
  };

  const updatePackFileTitle = (index, newTitle) => {
    setPackFiles(prev => {
      const a = [...prev];
      a[index] = { ...a[index], title: newTitle, customTitle: true };
      return a;
    });
  };

  const removePackFile = (index) => {
    setPackFiles(prev => {
      const a = [...prev]; a.splice(index, 1);
      // Re-generate auto titles for non-custom subsequent items
      return a.map((item, i) => ({
        ...item,
        title: item.customTitle ? item.title : generateTitle(packName, i)
      }));
    });
  };

  const handlePackUpload = async () => {
    if (!packName || packFiles.length === 0 || !channelId) return;
    setPackUploading(true);
    setPackUploadSuccess(false);

    try {
      let cover_url = null;
      if (packThumbnailFile) {
        setPackUploadProgress('Uploading cover...');
        const fd = new FormData(); fd.append('file', packThumbnailFile);
        const { data } = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        cover_url = data.file_url;
      }

      setPackUploadProgress('Creating pack...');
      const { data: packData } = await api.post('/packs', {
        channel_id: channelId, pack_type: packType, title: packName,
        description: packDescription, price_paise: packPrice ? parseInt(packPrice) * 100 : 0, cover_url,
        category_id: categoryId
      });
      const packId = packData.pack_id;

      for (let i = 0; i < packFiles.length; i++) {
        setPackUploadProgress(`Uploading sticker ${i + 1} of ${packFiles.length}...`);
        const item = packFiles[i];
        const fd = new FormData(); fd.append('file', item.file);
        const res = await api.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });

        const img = new Image(); img.src = item.preview;
        await new Promise(r => { img.onload = r; });

        const { data: assetData } = await api.post('/assets', {
          channel_id: channelId, category_id: categoryId || '1', title: item.title, file_url: res.data.file_url,
          thumbnail_url: res.data.thumbnail_url, format: res.data.format,
          width_px: img.width || 500, height_px: img.height || 500, file_size_bytes: res.data.size || item.file.size
        });

        await api.post(`/packs/${packId}/assets`, { asset_id: assetData.asset_id, sort_order: i });
      }

      setPackUploadSuccess(true);
      setPackName(''); setPackDescription(''); setPackPrice(''); setPackThumbnailFile(null); setPackThumbnailPreview(''); setPackFiles([]);
      setTimeout(() => { setActiveTab('packs'); fetchMyPacks(); }, 1500);
    } catch (err) {
      console.error(err);
      alert('Pack upload failed');
    } finally {
      setPackUploading(false);
      setPackUploadProgress('');
    }
  };

  // Handle check debounce
  useEffect(() => {
    if (!settingsHandle || settingsHandle === channel?.handle) {
      setHandleAvailable(true);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingHandle(true);
      try {
        console.log('🔍 Checking handle:', settingsHandle);
        const { data } = await api.get(`/channels/check-handle/${settingsHandle}`);
        console.log('   Handle result:', data);
        setHandleAvailable(data.available);
      } catch (err) {
        console.error('❌ Check handle failed', err);
        // If it's a 404, it might mean the route isn't registered yet
        const errMsg = err.response?.status === 404 ? 'API 404' : 'Error';
        setHandleAvailable(false);
        // We can temporarily store the error message in state if we want to show it
      } finally {
        setIsCheckingHandle(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [settingsHandle, channel]);

  // Channel Settings logic
  const handleBannerChange = (e) => {
    const f = e.target.files[0];
    if (f) { setSettingsBanner(f); setSettingsBannerPreview(URL.createObjectURL(f)); }
  };

  const handleAvatarChange = (e) => {
    const f = e.target.files[0];
    if (f) { setSettingsAvatar(f); setSettingsAvatarPreview(URL.createObjectURL(f)); }
  };

  const handleSaveSettings = async () => {
    if (!channelId || !handleAvailable) return;
    setSettingsSaving(true);
    try {
      // 1. Update User Profile (Full sync)
      console.log('📦 Sending user update:', { display_name: settingsDisplayName, phone_number: settingsPhone });
      const { data: userResponse } = await api.put('/users/profile', {
        display_name: settingsDisplayName,
        phone_number: settingsPhone
      });
      console.log('✅ User update response:', userResponse);
      
      if (userResponse.user) {
        setSettingsDisplayName(userResponse.user.display_name || '');
        setSettingsPhone(userResponse.user.phone_number || '');
      }

      // 2. Upload images (organized in 'profiles' folder)
      let banner_url = channel?.banner_url;
      if (settingsBanner) {
        const fd = new FormData(); fd.append('file', settingsBanner);
        const { data } = await api.post('/upload?folder=profiles', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        banner_url = data.file_url;
      }

      let avatar_url = channel?.avatar_url;
      if (settingsAvatar) {
        const fd = new FormData(); fd.append('file', settingsAvatar);
        const { data } = await api.post('/upload?folder=profiles', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        avatar_url = data.file_url;
      }

      // 3. Update Channel
      console.log('📦 Sending channel update:', { settingsName, settingsHandle, settingsBio, banner_url, avatar_url });
      const { data: updatedResponse } = await api.patch(`/channels/${channelId}`, {
        channel_name: settingsName,
        handle: settingsHandle,
        bio: settingsBio,
        banner_url,
        avatar_url
      });
      console.log('✅ Channel update response:', updatedResponse);

      // Re-sync all state from the server response
      const c = updatedResponse?.channel;
      if (c) {
        setChannel(c);
        setChannelId(c.channel_id);
        setSettingsName(c.channel_name || '');
        setSettingsHandle(c.handle || '');
        setSettingsBio(c.bio || '');
        setSettingsBannerPreview(c.banner_url ? (c.banner_url.startsWith('http') ? c.banner_url : `${backendUrl}${c.banner_url}`) : '');
        setSettingsAvatarPreview(c.avatar_url ? (c.avatar_url.startsWith('http') ? c.avatar_url : `${backendUrl}${c.avatar_url}`) : '');
        // Clear the file objects so they don't get re-uploaded on the next save
        setSettingsAvatar(null);
        setSettingsBanner(null);
      } else {
        console.warn('⚠️ Server returned success but no channel data. Structure:', updatedResponse);
      }

      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 3000);
    } catch (err) {
      console.error('❌ Save Settings Error:', err);
      const msg = err.response?.data?.error || err.message || 'Failed to save settings';
      alert(`Save error: ${msg}`);
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleDeleteChannel = async () => {
    if (deleteConfirmText !== channel?.handle) return;
    try {
      await api.delete(`/channels/${channelId}`);
      navigate('/');
    } catch (err) { console.error(err); }
  };

  // Early returns
  if (!user) return <div className="flex h-[80vh] items-center justify-center text-gray-400">Please login to access Sticker Studio.</div>;
  if (hasChannel === false) return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <div className="bg-card border border-border rounded-3xl p-8 shadow-xl text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-purple-500/10 rounded-2xl flex items-center justify-center"><ImageIcon className="text-purple-500 w-8 h-8" /></div>
        <h1 className="text-2xl font-bold text-white mb-2">Create Your Channel First</h1>
        <p className="text-gray-400 mb-6">You need a creator channel before you can start uploading and managing stickers.</p>
        <Link to="/create-channel" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold hover:from-indigo-600 hover:to-purple-700 transition-all">Create Channel</Link>
      </div>
    </div>
  );
  if (hasChannel === null) return <div className="flex h-[60vh] items-center justify-center"><Loader2 className="w-8 h-8 text-purple-500 animate-spin" /></div>;

  // Sorting
  const sortedAssets = [...myAssets].sort((a, b) => {
    if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
    if (sortBy === 'views') return (b.views_count || 0) - (a.views_count || 0);
    if (sortBy === 'likes') return (b.likes_count || 0) - (a.likes_count || 0);
    return 0;
  });

  const studioNav = [
    { id: 'upload', icon: UploadCloud, label: 'Upload Sticker' },
    { id: 'upload-pack', icon: Package, label: 'Upload Pack' },
    { id: 'stickers', icon: ImageIcon, label: 'My Stickers' },
    { id: 'packs', icon: Package, label: 'My Packs' },
    { id: 'analytics', icon: BarChart3, label: 'Analytics' },
    { id: 'settings', icon: Settings, label: 'Channel Settings' },
  ];

  const currentTabLabel = studioNav.find(n => n.id === activeTab)?.label || 'Studio';

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* ─── DESKTOP SIDEBAR ─── */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-60 bg-[#080808] border-r border-white/[0.06] flex-col z-50">
        <div className="p-6 border-b border-white/[0.05]">
          <Link to="/" className="flex items-center gap-2.5">
            <Sticker className="w-5 h-5 text-purple-500" />
            <div className="flex items-baseline gap-1">
              <span className="text-sm text-gray-400 font-medium tracking-tight">Creator</span>
              <span className="text-sm font-black text-white tracking-tight">Studio</span>
            </div>
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {studioNav.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${activeTab === item.id ? 'bg-white/[0.08] text-white border border-white/[0.08]' : 'text-gray-500 hover:text-gray-200 hover:bg-white/[0.04]'
                }`}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/[0.05] space-y-1">
          {hasChannel && channelId && (
            <Link
              to={`/channel/${channelId}`}
              className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-200 transition-colors px-4 py-2 rounded-lg hover:bg-white/[0.04] w-full"
            >
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
              View My Channel
            </Link>
          )}
          <Link to="/" className="flex items-center gap-2 text-xs text-gray-600 hover:text-gray-400 transition-colors px-4 py-2">
            ← Back to StickerTube
          </Link>
        </div>
      </aside>

      {/* ─── MOBILE BOTTOM BAR ─── */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#080808] border-t border-white/[0.06] flex items-center justify-around px-2 py-3 z-50">
        {studioNav.slice(0, 5).map(item => (
          <button key={item.id} onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-1 ${activeTab === item.id ? 'text-white' : 'text-gray-600'}`}
          >
            <item.icon className="w-5 h-5" />
            <span className="text-[9px] font-medium">{item.label.split(' ')[1] || item.label.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {/* ─── MAIN CONTENT ─── */}
      <div className="md:ml-60 pb-20 md:pb-0">
        <div className="sticky top-0 z-40 h-14 bg-[#0a0a0a]/90 backdrop-blur-sm border-b border-white/[0.05] flex items-center justify-between px-4 md:px-8">
          <h1 className="text-sm font-semibold text-gray-400">{currentTabLabel}</h1>
          <div className="flex items-center gap-3 relative" ref={mobileDropdownRef}>
            <span className="text-xs text-gray-500 hidden sm:block whitespace-nowrap">{user?.display_name}</span>
            <button 
              onClick={() => setMobileDropdownOpen(!mobileDropdownOpen)}
              className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold shrink-0 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
            >
              {user?.display_name?.charAt(0)?.toUpperCase()}
            </button>
            
            {mobileDropdownOpen && (
              <div className="absolute top-10 right-0 w-48 bg-[#121212] border border-white/10 rounded-xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in duration-200">
                {hasChannel && channelId && (
                  <Link 
                    to={`/channel/${channelId}`}
                    onClick={() => setMobileDropdownOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/[0.06] transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" /> View Channel
                  </Link>
                )}
                <button 
                  onClick={() => { setActiveTab('settings'); setMobileDropdownOpen(false); }}
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/[0.06] transition-colors text-left"
                >
                  <Settings className="w-4 h-4" /> Channel Settings
                </button>
                <div className="h-px bg-white/10 my-1 font-bold"></div>
                <Link 
                  to="/" 
                  onClick={() => setMobileDropdownOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                >
                  Go Back
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 md:p-8 w-full max-w-[1600px]">
          {/* UPLOAD STICKER */}
          {activeTab === 'upload' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div
                className={`bg-card border-2 border-dashed rounded-3xl p-6 flex flex-col items-center justify-center min-h-[400px] text-center transition-all duration-300 cursor-pointer ${isDragging ? 'border-purple-500 bg-purple-500/5 scale-[1.02]' : 'border-white/10 hover:border-white/20'
                  }`}
                onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={() => !preview && fileInputRef.current?.click()}
              >
                {preview ? (
                  <div className="w-full relative rounded-2xl overflow-hidden bg-black/40">
                    <img src={preview} alt="Preview" className="w-full h-auto max-h-[400px] object-contain mx-auto" />
                    <button onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(''); }} className="absolute top-3 right-3 bg-red-500/80 hover:bg-red-500 text-white p-1.5 rounded-full transition-colors"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <>
                    <div className="w-20 h-20 rounded-full bg-purple-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"><UploadCloud className="text-purple-500 w-10 h-10" /></div>
                    <h3 className="text-xl font-bold text-white mb-2">Drag & Drop Your Sticker</h3>
                    <p className="text-gray-400 text-sm max-w-xs mb-4">GIF, WEBP, PNG, MP4 · Max 10MB</p>
                    <button onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }} className="px-6 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 rounded-xl text-sm font-medium text-white transition-all">Browse Files</button>
                  </>
                )}
                <input ref={fileInputRef} type="file" className="hidden" accept="image/gif,image/webp,image/png,video/mp4" onChange={handleFileChange} />
              </div>
              <div className="bg-card border border-border rounded-3xl p-6 flex flex-col gap-5">
                {uploadSuccess && <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-xl"><CheckCircle className="w-5 h-5 flex-shrink-0" /><span className="font-medium">Upload successful!</span></div>}
                {uploadError && <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-sm font-medium">{uploadError}</div>}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Title *</label>
                    <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="E.g., Surprised Pikachu" className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Category *</label>
                    <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/50 transition-all">
                      {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                  <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your sticker..." className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all resize-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-1.5"><Tag className="w-4 h-4 text-purple-400" />Tags</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {tagChips.map(tag => (
                      <span key={tag} className="inline-flex items-center gap-1 px-3 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full text-xs text-purple-400 font-medium">
                        {tag} <button onClick={() => removeTag(tag)} className="hover:text-white transition-colors"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                  <input type="text" value={tags} onChange={handleTagInput} placeholder="Type and press comma to add..." className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all" />
                </div>
                {uploading && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm"><span className="text-gray-400">Uploading...</span><span className="text-purple-400 font-medium">{uploadProgress}%</span></div>
                    <div className="h-2 bg-white/[0.06] rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} /></div>
                  </div>
                )}
                <button onClick={handleUpload} disabled={!file || !title || uploading} className="mt-2 w-full py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl font-semibold shadow-lg shadow-purple-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                  {uploading ? <><Loader2 className="w-5 h-5 animate-spin" /> Uploading...</> : <><Send className="w-4 h-4" /> Publish Sticker</>}
                </button>
              </div>
            </div>
          )}

          {/* UPLOAD PACK */}
          {activeTab === 'upload-pack' && (
            <div className="w-full max-w-4xl mx-auto">
              <div className="bg-card border border-border rounded-3xl p-6 md:p-8 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Pack Cover Image *</label>
                  <div onClick={() => packThumbInputRef.current?.click()} className="h-32 bg-white/[0.02] border-2 border-dashed border-white/10 hover:border-purple-500/50 rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden transition-colors group">
                    {packThumbnailPreview ? (
                      <div className="relative w-full h-full">
                        <img src={packThumbnailPreview} alt="Cover" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <span className="text-white text-sm font-medium">Change Cover</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center">
                        <ImageIcon className="w-6 h-6 text-gray-500 mx-auto mb-2" />
                        <span className="text-sm text-gray-400 font-medium">Click to upload pack cover</span>
                      </div>
                    )}
                    <input ref={packThumbInputRef} type="file" accept="image/*" className="hidden" onChange={handlePackThumbnailChange} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Pack Name *</label>
                    <input type="text" value={packName} onChange={(e) => setPackName(e.target.value)} placeholder="E.g., Anime Reactions Vol. 1" className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50" />
                  </div>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-300 mb-2">Type</label>
                      <select value={packType} onChange={(e) => setPackType(e.target.value)} className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/50">
                        <option value="free">Free</option>
                        <option value="premium">Premium</option>
                      </select>
                    </div>
                    {packType === 'premium' && (
                      <div className="w-32">
                        <label className="block text-sm font-medium text-gray-300 mb-2">Price (₹)</label>
                        <input type="number" min="0" value={packPrice} onChange={(e) => setPackPrice(e.target.value)} placeholder="0" className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/50" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                    <textarea rows={2} value={packDescription} onChange={(e) => setPackDescription(e.target.value)} className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 resize-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
                    <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/50 transition-all">
                      {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Stickers in this pack</label>
                  <div onDragOver={(e) => e.preventDefault()} onDrop={handlePackFilesDrop} className="border border-white/10 rounded-2xl bg-white/[0.02]">
                    <div onClick={() => packFilesInputRef.current?.click()} className="p-8 text-center cursor-pointer border-b border-white/10 hover:bg-white/[0.04] transition-colors rounded-t-2xl">
                      <PlusCircleIcon className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                      <p className="text-white font-medium text-sm">Drop multiple stickers here</p>
                      <p className="text-gray-500 text-xs mt-1">or click to browse</p>
                      <input ref={packFilesInputRef} type="file" multiple accept="image/*,video/mp4" className="hidden" onChange={handlePackFilesSelect} />
                    </div>
                    {packFiles.length > 0 && (
                      <div className="max-h-80 overflow-y-auto p-2">
                        {packFiles.map((item, i) => (
                          <div key={i} className="flex items-center gap-4 p-2 hover:bg-white/[0.03] rounded-xl group transition-colors">
                            <img src={item.preview} className="w-12 h-12 rounded-lg object-cover bg-black" alt="" />
                            <input
                              type="text" value={item.title} onChange={(e) => updatePackFileTitle(i, e.target.value)}
                              className="flex-1 bg-transparent border-b border-transparent hover:border-white/20 focus:border-purple-500 text-sm text-white focus:outline-none px-1 py-1"
                            />
                            <button onClick={() => removePackFile(i)} className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {packUploadSuccess && <div className="text-green-400 bg-green-500/10 p-4 rounded-xl text-sm font-medium flex items-center gap-2"><CheckCircle className="w-4 h-4" /> Pack uploaded successfully!</div>}

                <button
                  onClick={handlePackUpload}
                  disabled={packUploading || !packName || packFiles.length === 0}
                  className="w-full py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl font-semibold disabled:opacity-50 flex justify-center items-center gap-2 transition-all"
                >
                  {packUploading ? <><Loader2 className="w-5 h-5 animate-spin" /> {packUploadProgress}</> : 'Create Pack'}
                </button>
              </div>
            </div>
          )}

          {/* MY STICKERS */}
          {activeTab === 'stickers' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <p className="text-gray-400 text-sm">{myAssets.length} sticker{myAssets.length !== 1 ? 's' : ''}</p>
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-purple-500/50">
                    <option value="newest">Newest</option>
                    <option value="views">Most Viewed</option>
                    <option value="likes">Most Liked</option>
                  </select>
                </div>
              </div>

              {assetsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4">
                  {Array(8).fill(0).map((_, i) => <div key={i} className="bg-card rounded-2xl h-60 animate-pulse border border-border" />)}
                </div>
              ) : sortedAssets.length === 0 ? (
                <div className="bg-card border border-dashed border-border rounded-3xl p-16 text-center">
                  <UploadCloud className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-white mb-2">No stickers yet</h3>
                  <button onClick={() => setActiveTab('upload')} className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium text-sm mt-4">Upload Now</button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4">
                  {sortedAssets.map((asset) => {
                    const thumbUrl = (asset.thumbnail_url || '').startsWith('http') ? asset.thumbnail_url : `${backendUrl}${asset.thumbnail_url || asset.file_url}`;
                    const badge = STATUS_BADGES[asset.status] || STATUS_BADGES.processing;
                    return (
                      <div key={asset.asset_id} className="bg-card rounded-2xl overflow-hidden border border-border hover:border-purple-500/30 transition-all group">
                        <div className="relative h-40 bg-black/50 overflow-hidden flex items-center justify-center p-2">
                          {asset.format === 'mp4' ? <video src={thumbUrl} className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform" /> : <img src={thumbUrl} className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform" />}
                          <span className={`absolute top-2 right-2 px-2 py-1 rounded-lg text-[10px] font-bold border ${badge.color}`}>{badge.icon} {badge.label}</span>
                        </div>
                        <div className="p-3">
                          <h3 className="text-sm font-semibold text-white truncate mb-1">{asset.title}</h3>
                          <p className="text-xs text-gray-500 mb-3">{new Date(asset.created_at).toLocaleDateString()}</p>
                          <div className="flex items-center gap-1.5">
                            {asset.status === 'draft' && <button onClick={() => handlePublish(asset.asset_id)} className="flex-1 py-1.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs rounded-lg font-medium">Publish</button>}
                            {asset.status === 'published' && <button onClick={() => handleArchive(asset.asset_id)} className="flex-1 py-1.5 bg-white/[0.05] text-gray-400 text-xs rounded-lg border border-white/[0.08] flex items-center justify-center gap-1"><Archive className="w-3 h-3" /> Archive</button>}
                            {asset.status === 'archived' && <button onClick={() => handleUnarchive(asset.asset_id)} className="flex-1 py-1.5 bg-purple-500/10 text-purple-400 text-xs rounded-lg border border-purple-500/20 flex items-center justify-center gap-1 hover:bg-purple-500/20 transition-colors"><Package className="w-3 h-3" /> Unarchive</button>}
                            <button onClick={() => handleDelete(asset.asset_id)} className="p-1.5 bg-white/[0.05] hover:bg-red-500/10 text-gray-500 hover:text-red-400 rounded-lg border border-white/[0.08]"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MY PACKS */}
          {activeTab === 'packs' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <p className="text-gray-400 text-sm">{myPacks.length} pack{myPacks.length !== 1 ? 's' : ''}</p>
              </div>
              {packsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                  {Array(3).fill(0).map((_, i) => <div key={i} className="bg-card rounded-2xl h-56 animate-pulse border border-border" />)}
                </div>
              ) : myPacks.length === 0 ? (
                <div className="bg-card border border-dashed border-border rounded-3xl p-16 text-center">
                  <Package className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-bold text-white mb-2">No packs yet</h3>
                  <button onClick={() => setActiveTab('upload-pack')} className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium text-sm mt-4">Create Pack</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
                  {myPacks.map(pack => (
                    <div key={pack.pack_id} className="bg-card rounded-2xl border border-border flex overflow-hidden">
                      <div className="w-1/3 bg-black/50 border-r border-border">
                        {pack.cover_url ? <img src={pack.cover_url.startsWith('http') ? pack.cover_url : `${backendUrl}${pack.cover_url}`} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Package className="w-8 h-8 text-white/20" /></div>}
                      </div>
                      <div className="p-4 w-2/3 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between mb-1">
                            <h3 className="text-white font-bold truncate max-w-[120px]">{pack.title}</h3>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${pack.pack_type === 'premium' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>{pack.pack_type}</span>
                          </div>
                          <p className="text-xs text-gray-500">{pack.sticker_count} stickers</p>
                          <p className="text-[10px] text-gray-600 mt-1 uppercase font-semibold">{pack.status}</p>
                        </div>
                        <div className="flex gap-1.5 mt-2">
                          {pack.status === 'draft' && (
                            <button className="flex-1 py-1.5 text-xs font-semibold bg-white/[0.05] border border-white/10 rounded-lg text-white hover:bg-white/10">
                              Edit Draft
                            </button>
                          )}
                          {pack.status === 'published' && (
                            <button
                              onClick={() => handleArchivePack(pack.pack_id)}
                              className="flex-1 py-1.5 text-xs font-semibold bg-orange-500/10 border border-orange-500/20 rounded-lg text-orange-400 hover:bg-orange-500/20 transition-colors"
                            >
                              Archive
                            </button>
                          )}
                          {pack.status === 'archived' && (
                            <button
                              onClick={() => handleUnarchivePack(pack.pack_id)}
                              className="flex-1 py-1.5 text-xs font-semibold bg-purple-500/10 border border-purple-500/20 rounded-lg text-purple-400 hover:bg-purple-500/20 transition-colors"
                            >
                              Unarchive
                            </button>
                          )}
                          <button
                            onClick={() => handleDeletePack(pack.pack_id)}
                            className="py-1.5 px-2 text-xs font-semibold bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                            title="Delete pack"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ANALYTICS */}
          {activeTab === 'analytics' && (
            <div>
              <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
                {[{ value: '7', label: '7D' }, { value: '30', label: '30D' }, { value: '90', label: '90D' }].map(range => (
                  <button key={range.value} onClick={() => setTimeRange(range.value)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all shrink-0 ${timeRange === range.value ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-purple-500/20' : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/[0.08] border border-white/[0.06]'}`}>
                    {range.label}
                  </button>
                ))}
              </div>
              {analyticsLoading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
                  {Array(4).fill(0).map((_, i) => <div key={i} className="bg-card h-28 rounded-2xl animate-pulse border border-border" />)}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
                    {[
                      { label: 'Total Views', value: analytics?.summary?.total_views || 0, icon: Eye, color: 'text-blue-400', bg: 'bg-blue-500/10' },
                      { label: 'Followers', value: analytics?.summary?.followers || 0, icon: Users, color: 'text-purple-400', bg: 'bg-purple-500/10' },
                      { label: 'Assets', value: analytics?.summary?.assets_published || 0, icon: ImageIcon, color: 'text-green-400', bg: 'bg-green-500/10' },
                      { label: 'Est. Revenue', value: `₹${((analytics?.summary?.earnings_paise || 0) / 100).toFixed(2)}`, icon: DollarSign, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
                    ].map((card, i) => (
                      <div key={i} className="bg-card border border-border rounded-2xl p-4 md:p-5 hover:scale-[1.02] transition-transform">
                        <div className={`p-2 rounded-xl ${card.bg} w-fit mb-3`}><card.icon className={`w-4 h-4 md:w-5 md:h-5 ${card.color}`} /></div>
                        <p className="text-gray-500 text-[10px] md:text-xs font-medium mb-1">{card.label}</p>
                        <p className="text-lg md:text-xl font-bold text-white">{card.value}</p>
                      </div>
                    ))}
                  </div>
                  {analytics?.daily?.length > 0 ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-card border border-border rounded-2xl p-6">
                        <h3 className="text-sm font-semibold text-gray-400 mb-4">Views & Earnings</h3>
                        <ResponsiveContainer width="100%" height={250}>
                          <AreaChart data={analytics.daily}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} />
                            <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} />
                            <Tooltip contentStyle={{ background: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
                            <Area type="monotone" dataKey="views" stroke="#818cf8" fill="#818cf8" fillOpacity={0.2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="bg-card border border-border rounded-2xl p-6">
                        <h3 className="text-sm font-semibold text-gray-400 mb-4">Downloads</h3>
                        <ResponsiveContainer width="100%" height={250}>
                          <BarChart data={analytics.daily}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} />
                            <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} />
                            <Tooltip contentStyle={{ background: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
                            <Bar dataKey="downloads" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-card border border-dashed border-border rounded-3xl p-12 text-center text-gray-400">No data available for this range.</div>
                  )}
                </>
              )}
            </div>
          )}

          {/* PROFILE & CHANNEL SETTINGS */}
          {activeTab === 'settings' && (
            <div className="w-full max-w-2xl mx-auto space-y-8">
              <div className="bg-card border border-border rounded-3xl p-6 md:p-8 space-y-8">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row items-center gap-6 pb-6 border-b border-white/[0.05]">
                  <div 
                    onClick={() => settingsAvatarRef.current?.click()}
                    className="relative w-24 h-24 rounded-full border-2 border-dashed border-white/20 hover:border-purple-500/50 flex items-center justify-center cursor-pointer overflow-hidden group shrink-0"
                  >
                    {settingsAvatarPreview ? (
                      <img src={settingsAvatarPreview} className="w-full h-full object-cover" alt="Avatar" />
                    ) : (
                      <div className="text-center">
                        <Users className="w-6 h-6 text-gray-500 mx-auto" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <span className="text-[10px] font-bold text-white uppercase">Upload</span>
                    </div>
                    <input ref={settingsAvatarRef} type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
                  </div>
                  <div className="text-center md:text-left flex-1">
                    <h2 className="text-xl font-bold text-white mb-1">{settingsDisplayName || user?.display_name}</h2>
                    <p className="text-sm text-gray-500">Update your personal and channel information</p>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Display Name</label>
                    <input type="text" value={settingsDisplayName} onChange={(e) => setSettingsDisplayName(e.target.value)} placeholder="Your Name" className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/50 transition-all font-medium" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Phone Number</label>
                    <input type="text" value={settingsPhone} onChange={(e) => setSettingsPhone(e.target.value)} placeholder="+91 XXXX-XXXXXX" className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/50 transition-all font-medium" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Channel Name</label>
                    <input type="text" value={settingsName} onChange={(e) => setSettingsName(e.target.value)} placeholder="Channel Name" className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white focus:outline-none focus:border-purple-500/50 transition-all font-medium" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex justify-between">
                      Channel Handle
                      {isCheckingHandle ? (
                        <span className="text-gray-500 low-case animate-pulse flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> Checking...</span>
                      ) : settingsHandle && settingsHandle !== channel?.handle ? (
                        handleAvailable ? <span className="text-green-500 low-case">✓ Available</span> : <span className="text-red-500 low-case">✗ Taken</span>
                      ) : null}
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">@</span>
                      <input type="text" value={settingsHandle} onChange={(e) => setSettingsHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))} className={`w-full pl-8 pr-4 py-3 bg-white/[0.04] border ${settingsHandle && !handleAvailable && settingsHandle !== channel?.handle ? 'border-red-500/50' : 'border-white/[0.08]'} rounded-xl text-white focus:outline-none focus:border-purple-500/50 transition-all font-bold`} />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Channel Bio</label>
                  <textarea rows={3} value={settingsBio} onChange={(e) => setSettingsBio(e.target.value)} placeholder="Tell the world about your stickers..." className="w-full px-4 py-3 bg-white/[0.04] border border-white/[0.08] rounded-xl text-white resize-none focus:outline-none focus:border-purple-500/50 transition-all" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Channel Banner</label>
                  <div onClick={() => settingsBannerRef.current?.click()} className="relative h-32 bg-white/[0.02] border border-dashed border-white/10 hover:border-purple-500/50 rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden group transition-all">
                    {settingsBannerPreview ? (
                      <img src={settingsBannerPreview} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center">
                        <ImageIcon className="w-6 h-6 text-gray-600 mx-auto mb-2" />
                        <span className="text-xs text-gray-500 font-bold uppercase">Upload Banner</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <span className="text-xs font-bold text-white uppercase tracking-widest">Change Banner</span>
                    </div>
                    <input ref={settingsBannerRef} type="file" className="hidden" accept="image/*" onChange={handleBannerChange} />
                  </div>
                </div>

                {settingsSuccess && (
                  <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-xl animate-in fade-in slide-in-from-top-2">
                    <CheckCircle className="w-5 h-5 flex-shrink-0" />
                    <span className="text-sm font-bold uppercase tracking-tight">Settings saved successfully!</span>
                  </div>
                )}

                <button 
                  onClick={handleSaveSettings} 
                  disabled={settingsSaving || (settingsHandle && !handleAvailable && settingsHandle !== channel?.handle)} 
                  className="w-full py-4 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl font-black uppercase tracking-widest shadow-lg shadow-purple-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.01] active:scale-[0.99]"
                >
                  {settingsSaving ? (
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Saving Changes...</span>
                    </div>
                  ) : 'Save All Settings'}
                </button>
              </div>

              {/* Danger Zone */}
              <div className="mt-12 p-6 border border-red-500/20 rounded-2xl bg-red-500/5">
                <h3 className="text-red-400 font-bold mb-2">Danger Zone</h3>
                <p className="text-gray-500 text-sm mb-4">Deleting your channel removes all assets and data permanently. You can create a new one afterwards.</p>
                {!showDeleteConfirm ? (
                  <button onClick={() => setShowDeleteConfirm(true)} className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl text-sm font-medium border border-red-500/20 transition-all">
                    Delete Channel
                  </button>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-400">Type your channel handle <strong className="text-white">@{channel?.handle}</strong> to confirm:</p>
                    <input value={deleteConfirmText} onChange={e => setDeleteConfirmText(e.target.value)} placeholder={channel?.handle} className="w-full px-4 py-2.5 bg-black border border-red-500/30 rounded-xl text-white text-sm focus:outline-none" />
                    <div className="flex gap-3">
                      <button onClick={handleDeleteChannel} disabled={deleteConfirmText !== channel?.handle} className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm font-bold disabled:opacity-40 transition-all">
                        Confirm Delete
                      </button>
                      <button onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(''); }} className="px-5 py-2.5 bg-white/[0.05] text-gray-400 rounded-xl text-sm hover:bg-white/[0.1]">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
// Quick placeholder for the plus circle icon since it wasn't exported in the lucide import list
const PlusCircleIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

export default StickerStudio;
