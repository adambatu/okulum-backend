const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    // Authorization header'dan token'ı al
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authorization token gerekli'
      });
    }

    const token = authHeader.substring(7); // "Bearer " kısmını çıkar

    // Token'ı doğrula
    const decoded = jwt.verify(
      token, 
      process.env.JWT_SECRET || 'Okulum2024!SecureJWTSecretKeyForSchoolNotificationSystem'
    );

    // Kullanıcı bilgilerini request'e ekle
    req.user = decoded;
    
    // Supabase için telefon numarasını ayarla
    if (decoded.phone) {
      req.supabaseContext = { phone: decoded.phone };
    }
    
    next();

  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token süresi dolmuş'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Geçersiz token'
      });
    }

    res.status(401).json({
      error: 'Kimlik doğrulama başarısız'
    });
  }
};

// Sadece veliler için middleware
const parentOnly = (req, res, next) => {
  if (req.user.role !== 'parent') {
    return res.status(403).json({
      error: 'Bu işlem için veli yetkisi gerekli'
    });
  }
  next();
};

// Sadece adminler için middleware
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'service_role') {
    return res.status(403).json({
      error: 'Bu işlem için admin yetkisi gerekli'
    });
  }
  next();
};

module.exports = {
  authMiddleware,
  parentOnly,
  adminOnly
}; 