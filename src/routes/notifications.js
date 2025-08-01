const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { authMiddleware, parentOnly } = require('../middleware/auth');

// Tüm notification route'ları için authentication gerekli
router.use(authMiddleware);
router.use(parentOnly);

// Bildirim gönder
router.post('/send', notificationController.sendNotification);

// Bildirimleri listele
router.get('/', notificationController.getNotifications);

// Bildirimi okundu olarak işaretle
router.put('/:notificationId/read', notificationController.markAsRead);

// Okunmamış bildirim sayısını al
router.get('/unread/count', notificationController.getUnreadCount);

module.exports = router; 