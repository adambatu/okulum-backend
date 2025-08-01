const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

// Veli girişi
router.post('/login', authController.parentLogin);

// Veli kaydı
router.post('/register', authController.registerParent);

// Öğrenciye veli ekleme
router.post('/add-parent-to-student', authMiddleware, authController.addParentToStudent);
router.get('/student-parents/:studentId', authMiddleware, authController.getStudentParents);
router.delete('/remove-parent-from-student', authMiddleware, authController.removeParentFromStudent);

// Token doğrulama
router.get('/verify', authMiddleware, authController.verifyToken);

// Şifre değiştirme
router.post('/change-password', authMiddleware, authController.changePassword);

// Test kullanıcısı oluştur (sadece development için)
router.post('/create-test-user', authController.createTestUser);

module.exports = router; 