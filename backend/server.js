const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectDB } = require("./config/db");
const fs = require('fs');

const tryRequire = (p) => {
  try {
    if (fs.existsSync(require('path').join(__dirname, p + '.js'))) {
      return require(p);
    }
  } catch (e) {}
  console.warn(`⚠️ Optional module not found: ${p}`);
  return null;
};

const userRoutes = tryRequire("./routes/userRoutes");
const authRoutes = tryRequire("./routes/authRoutes");
const channelRoutes = tryRequire("./routes/channelRoutes");
const assetRoutes = tryRequire("./routes/assetRoutes");
const viewRoutes = tryRequire("./routes/viewRoutes");
const feedRoutes = tryRequire("./routes/feedRoutes");
const followRoutes = tryRequire("./routes/followRoutes");
const saveRoutes = tryRequire("./routes/saveRoutes");
const downloadRoutes = tryRequire("./routes/downloadRoutes");
const searchRoutes = tryRequire("./routes/searchRoutes");
const trendingController = tryRequire("./controllers/trendingController");
const notificationRoutes = tryRequire("./routes/notificationRoutes");
const likeRoutes = tryRequire("./routes/likeRoutes");
const uploadRoutes = tryRequire("./routes/uploadRoutes");
const monetisationRoutes = tryRequire("./routes/monetisationRoutes");
const tagRoutes = tryRequire("./routes/tagRoutes");
const shareRoutes = tryRequire("./routes/shareRoutes");
const adminRoutes = tryRequire("./routes/adminRoutes");
const analyticsRoutes = tryRequire("./routes/analyticsRoutes");
const packRoutes = tryRequire("./routes/packRoutes");
const categoryRoutes = tryRequire("./routes/categoryRoutes");

const app = express();

// 🔍 GLOBAL LOGGER (FIRST)
app.use((req, res, next) => {
  console.log("👉 Incoming:", req.method, req.url);
  next();
});

// ✅ middleware (SECOND)
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// ✅ connect DB (Moved to startServer)
// connectDB();

// ✅ TEST ROUTES
app.get("/", (req, res) => {
  res.send("🚀 Backend running");
});

// simplified categories check
app.get("/api/cat-test", (req, res) => {
  res.json({ message: "cat-test OK", mounted: !!categoryRoutes });
});

app.get("/test", (req, res) => {
  console.log("🔥 TEST ROUTE HIT");
  res.send("TEST OK");
});

// quick test POST
app.post('/test-post', (req, res) => {
  console.log('👉 Received test-post', req.method, req.url);
  res.json({ ok: true });
});

// Log mounted routes after mounting (safe-guarded)
setImmediate(() => {
  console.log('--- Mounted route list ---');
  if (app._router && Array.isArray(app._router.stack)) {
    app._router.stack.forEach((mw) => {
      if (mw.route && mw.route.path) {
        console.log('Route', Object.keys(mw.route.methods).join(','), mw.route.path);
      } else if (mw.name === 'router' && mw.handle && Array.isArray(mw.handle.stack)) {
        mw.handle.stack.forEach(r => {
          if (r.route && r.route.path) console.log('Router', Object.keys(r.route.methods).join(','), r.route.path);
        });
      }
    });
  } else {
    console.log('No router stack available');
  }
  console.log('--- end routes ---');
});

// ✅ API ROUTES (MOUNT FIRST)
if (authRoutes) { app.use("/api/auth", authRoutes); console.log("✅ Mounted /api/auth"); }
if (userRoutes) { app.use("/api/users", userRoutes); console.log("✅ Mounted /api/users"); }
if (channelRoutes) { app.use("/api/channels", channelRoutes); console.log("✅ Mounted /api/channels"); }
if (assetRoutes) { app.use("/api/assets", assetRoutes); console.log("✅ Mounted /api/assets"); }
if (viewRoutes) { app.use("/api/views", viewRoutes); console.log("✅ Mounted /api/views"); }
if (feedRoutes) { app.use("/api/feed", feedRoutes); console.log("✅ Mounted /api/feed"); }
if (followRoutes) { app.use("/api/follow", followRoutes); console.log("✅ Mounted /api/follow"); }
if (saveRoutes) { app.use("/api/saves", saveRoutes); console.log("✅ Mounted /api/saves"); }
if (downloadRoutes) { app.use("/api/downloads", downloadRoutes); console.log("✅ Mounted /api/downloads"); }
if (searchRoutes) { app.use("/api/search", searchRoutes); console.log("✅ Mounted /api/search"); }
if (tagRoutes) { app.use("/api/tags", tagRoutes); console.log("✅ Mounted /api/tags"); }
if (shareRoutes) { app.use("/api/shares", shareRoutes); console.log("✅ Mounted /api/shares"); }
if (likeRoutes) { app.use("/api/likes", likeRoutes); console.log("✅ Mounted /api/likes"); }
if (uploadRoutes) { app.use("/api/upload", uploadRoutes); console.log("✅ Mounted /api/upload"); }
if (monetisationRoutes) { app.use("/api/monetisation", monetisationRoutes); console.log("✅ Mounted /api/monetisation"); }
if (analyticsRoutes) { app.use("/api/analytics", analyticsRoutes); console.log("✅ Mounted /api/analytics"); }
if (notificationRoutes) { app.use("/api/notifications", notificationRoutes); console.log("✅ Mounted /api/notifications"); }
if (packRoutes) { app.use("/api/packs", packRoutes); console.log("✅ Mounted /api/packs"); }
if (adminRoutes) { app.use("/api/admin", adminRoutes); console.log("✅ Mounted /api/admin"); }

if (categoryRoutes) { 
  app.use("/api/categories", categoryRoutes); 
  console.log("✅ Mounted /api/categories at /api/categories"); 
} else {
  console.warn("⚠️ categoryRoutes missing, mounting fallback");
  app.get("/api/categories", (req, res) => res.json([]));
}

// ✅ start server sequence
const startServer = async () => {
  try {
    // 1. Connect DB first
    await connectDB();
    
    // 2. Start Listening
    const PORT = process.env.PORT || 5001;
    const server = app.listen(PORT, () => {
      console.log(`🔥 Server running on port ${PORT}`);
      console.log('🚀 Environment:', process.env.NODE_ENV || 'development');
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use! Try killing the other process.`);
      } else {
        console.error('❌ Server Listen Error:', err);
      }
      process.exit(1);
    });

  } catch (err) {
    console.error('❌ Startup Error:', err);
    process.exit(1);
  }
};

// Global error handlers to capture silent crashes
process.on('unhandledRejection', (reason, promise) => {
  console.error('🛑 Unhandled Rejection at:', promise, 'reason:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('🛑 Uncaught Exception:', err);
  process.exit(1);
});

startServer();