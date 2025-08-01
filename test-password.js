const bcrypt = require('bcryptjs');

async function testPassword() {
  try {
    console.log('🔍 Şifre test ediliyor...');
    
    const storedHash = '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KqQKqK';
    const testPassword = '123456';
    
    console.log('🔑 Stored hash:', storedHash);
    console.log('🔑 Test password:', testPassword);
    
    const isValid = await bcrypt.compare(testPassword, storedHash);
    
    console.log('✅ Şifre doğru mu?', isValid);
    
    if (isValid) {
      console.log('🎉 Şifre doğrulaması başarılı!');
    } else {
      console.log('❌ Şifre doğrulaması başarısız!');
      
      // Farklı şifreler dene
      const testPasswords = ['123456', 'password', 'admin', 'test', '1234'];
      
      for (const pwd of testPasswords) {
        const result = await bcrypt.compare(pwd, storedHash);
        console.log(`🔍 "${pwd}" -> ${result}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Hata:', error);
  }
}

testPassword(); 