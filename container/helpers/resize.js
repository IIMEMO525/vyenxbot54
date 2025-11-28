const jimp = require('jimp');

/**
 * Resize image buffer
 * @param {Buffer} imgBuffer 
 * @param {number} width 
 * @param {number} height 
 * @param {string} mime 
 * @returns {Promise<Buffer|null>}
 */
const resize = async (imgBuffer, width = 300, height = 300, mime = jimp.MIME_JPEG) => {
    try {
        const image = await jimp.read(imgBuffer);
        image.cover(width, height); // Crop + resize without distortion
        return await image.getBufferAsync(mime);
    } catch (err) {
        console.error(`❌ Failed to resize image [${width}x${height}]:`, err.message);
        return null;
    }
};

module.exports = resize;