const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const multer = require('multer');

dotenv.config();

const db = require('./database'); // Initialize database schema

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for audio and uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
    setHeaders: (res, filePath) => {
        if (path.extname(filePath).toLowerCase() === '.webm') {
            res.setHeader('Content-Type', 'audio/webm');
        }
    }
}));

// Routes placeholder
app.get('/api/health', (req, res) => {
    res.json({ status: 'API is running', timestamp: new Date() });
});

const previewUpload = multer({
    storage: multer.diskStorage({
        destination: path.join(__dirname, 'uploads'),
        filename: (req, file, cb) => {
            const extensions = {
                'audio/webm': '.webm',
                'video/webm': '.webm',
                'audio/mp4': '.mp4',
                'video/mp4': '.mp4',
                'audio/ogg': '.ogg',
                'application/ogg': '.ogg'
            };
            const extension = extensions[file.mimetype];
            if (!extension) return cb(new Error('Unsupported audio format'));
            cb(null, `preview-${Date.now()}${extension}`);
        }
    }),
    limits: { fileSize: 250 * 1024 * 1024 }
});
const { authenticateToken } = require('./middleware/authMiddleware');
const { transcribeOffline } = require('./helpers/audioUtils');

app.post('/api/lectures/transcribe-preview', authenticateToken, (req, res, next) => {
    previewUpload.single('audio')(req, res, (err) => {
        if (!err) return next();
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ error: 'Recording is too large to transcribe.' });
        }
        return res.status(400).json({ error: err.message || 'Invalid audio file' });
    });
}, async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Preview audio is required' });
    }

    const fs = require('fs');
    try {
        const text = await transcribeOffline(req.file.path);
        res.json({ text: text || '' });
    } catch (err) {
        res.status(502).json({ error: err.message || 'Server transcription failed' });
    } finally {
        fs.unlink(req.file.path, () => {});
    }
});

// Routes
const authRoutes = require('./routes/auth');
const lectureRoutes = require('./routes/lectures');
const classroomRoutes = require('./routes/classrooms');
const profileRoutes = require('./routes/profiles');
const chatRoutes = require('./routes/chat');
const analyticsRoutes = require('./routes/analytics');

app.use('/api/auth', authRoutes);
app.use('/api/lectures', lectureRoutes);
app.use('/api/classrooms', classroomRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/analytics', analyticsRoutes);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
