import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { UploadCloud, Image as ImageIcon, CheckCircle, Tag } from 'lucide-react';
import api from '../services/api';

const Upload = () => {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');

  const [channelId, setChannelId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const checkChannel = async () => {
      try {
        const { data } = await api.get('/channels/me');
        if (data && data.channel_id) {
          setChannelId(data.channel_id);
        }
      } catch (err) {
        if (err.response && err.response.status === 404) {
          // No channel found - wait for user to create it
          setChannelId(null);
        } else {
          setErrorMsg('Failed to check creator channel status.');
        }
      }
    };
    if (user) {
      checkChannel();
    }
  }, [user]);

  // Channel creation moved to dedicated page `/create-channel`

  // If drag and drop or manual selection
  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    if (!channelId) {
      setErrorMsg('No channel found to upload asset.');
      return;
    }

    setLoading(true);
    setSuccess(false);
    setErrorMsg('');

    try {
      // 1. Upload File
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const { file_url, thumbnail_url, format, size } = uploadRes.data;

      // 2. Extract dimensions from preview logic
      const img = new Image();
      img.src = preview;
      await new Promise(resolve => {
        img.onload = resolve;
      });
      const width = img.width || 500;
      const height = img.height || 500;

      await api.post('/assets', {
        channel_id: channelId,
        category_id: '2BB91C6C-D3CE-492D-80F3-6FDC8BB63D05', // Natively bound SQL GUID
        title: title || 'Untitled Asset',
        file_url,
        thumbnail_url,
        format,
        width_px: width,
        height_px: height,
        duration_ms: 0,
        file_size_bytes: size || file.size
      });

      setSuccess(true);
      setFile(null);
      setPreview('');
      setTitle('');
      setDescription('');
      setTags('');
    } catch (error) {
      console.error('Upload failed:', error);
      setErrorMsg(error.response?.data?.error || 'Upload failed. Ensure format is GIF/WEBP/PNG/MP4');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex h-[80vh] items-center justify-center text-gray-400">
        Please login to upload stickers.
      </div>
    );
  }

  if (!channelId) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="bg-card border border-border rounded-3xl p-8 shadow-xl text-center">
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="p-3 bg-purple-500/10 rounded-2xl">
              <ImageIcon className="text-purple-500 w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Create Your Channel</h1>
          </div>
          <p className="text-gray-400 mb-6">You need a creator channel before uploading. Create one now to continue.</p>
          <div className="flex gap-3 justify-center">
            <Link to="/create-channel" className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-medium">Create Channel</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="flex items-center gap-3 mb-8">
        <UploadCloud className="text-purple-500 w-8 h-8" />
        <h1 className="text-3xl font-bold tracking-tight text-white">Upload Asset</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Upload Area */}
        <div className="bg-card border border-border rounded-3xl p-6 flex flex-col items-center justify-center min-h-[400px] border-dashed text-center">
          {preview ? (
            <div className="w-full relative rounded-2xl overflow-hidden bg-black/40">
              <img src={preview} alt="Preview" className="w-full h-auto max-h-[400px] object-contain mx-auto" />
              <button
                type="button"
                onClick={() => { setFile(null); setPreview(''); }}
                className="absolute top-4 right-4 bg-red-500/80 hover:bg-red-500 text-white text-xs px-3 py-1.5 rounded-full transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mb-4">
                <ImageIcon className="text-purple-500 w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-2">Drag & Drop Image</h3>
              <p className="text-gray-400 text-sm max-w-sm mb-6">
                Support for GIF, WEBP, PNG, MP4 files max 10MB.
              </p>

              <label className="bg-card border border-border hover:bg-border px-6 py-3 rounded-xl cursor-pointer transition-colors shadow-sm font-medium text-white inline-flex items-center gap-2">
                <UploadCloud className="w-5 h-5 pointer-events-none" />
                Browse Files
                <input
                  type="file"
                  className="hidden"
                  accept="image/gif, image/webp, image/png, video/mp4"
                  onChange={handleFileChange}
                />
              </label>
            </>
          )}
        </div>

        {/* Right: Form Details */}
        <form onSubmit={handleUpload} className="bg-card border border-border rounded-3xl p-6 flex flex-col gap-6">
          {success && (
            <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-xl">
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              <span className="font-medium">Upload successful! Asset lives in your profile.</span>
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-500 px-4 py-3 rounded-xl text-sm font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="E.g., Surprised Pikachu Reaction"
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your sticker..."
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-1">
              <Tag className="w-4 h-4 text-purple-400" />
              Tags (Comma separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="meme, funny, reaction"
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={!file || loading}
            className="mt-2 w-full py-3.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl font-medium shadow-lg shadow-purple-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Publishing...' : 'Publish Asset'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Upload;
