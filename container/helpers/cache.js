const fs = require('fs');
const resize = require('./resize');

const imageCache = new Map();
const fileCache = new Map();
const ttlCache = new Map(); // store timestamps for images
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

// Preload static assets
function initializeCache() {
    try {
        const menuImage = fs.readFileSync('./assets/menu.jpg');
        fileCache.set('menu.jpg', menuImage);
    } catch (err) {
        console.error('❌ Failed to load and cache menu.jpg:', err);
    }
    try {
        const pJson = fs.readFileSync('./p.json');
        fileCache.set('p.json', pJson);
    } catch (err) {
        console.error('❌ Failed to load and cache p.json:', err);
    }

    // start periodic cleanup every hour
    setInterval(cleanupCache, CACHE_TTL);
}

/**
 * Get cached profile picture (or fetch + resize if expired/not cached)
 */
async function getProfilePicture(gintoki, senderId) {
    const cacheKey = `${senderId}-ppthmp`;
    const now = Date.now();

    // if cache exists and not expired
    if (imageCache.has(cacheKey) && now - ttlCache.get(cacheKey) < CACHE_TTL) {
        return imageCache.get(cacheKey);
    }

    try {
        const ppuserUrl = await gintoki.profilePictureUrl(senderId, 'image');
        const imgBuffer = await (await fetch(ppuserUrl)).arrayBuffer();
        const resized = await resize(Buffer.from(imgBuffer), 500, 500);
        if (resized) {
            imageCache.set(cacheKey, resized);
            ttlCache.set(cacheKey, now);
            return resized;
        }
    } catch (err) {
        console.warn(`⚠️ Could not fetch profile picture for ${senderId}:`, err.message);
    }

    // fallback to menu image
    const menuImage = fileCache.get('menu.jpg') || fs.readFileSync('./assets/menu.jpg') || null;
    return menuImage ? await resize(menuImage, 300, 300) : null;
}

/**
 * Cleanup old cache entries (older than CACHE_TTL)
 */
function cleanupCache() {
    const now = Date.now();
    let removed = 0;

    for (const [key, timestamp] of ttlCache.entries()) {
        if (now - timestamp >= CACHE_TTL) {
            imageCache.delete(key);
            ttlCache.delete(key);
            removed++;
        }
    }

    if (removed > 0) {
        console.log(`🧹 Cleaned up ${removed} expired cache entries`);
    }
}

module.exports = {
    initializeCache,
    getProfilePicture,
    fileCache,
    imageCache,
    cleanupCache
};