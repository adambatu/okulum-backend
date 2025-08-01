const { supabaseAdmin } = require('./src/config/supabase');

async function testSupabaseConnection() {
  try {
    console.log('🔍 Supabase bağlantısı test ediliyor...');
    
    // Basit bir sorgu yap
    const { data, error } = await supabaseAdmin
      .from('students')
      .select('count')
      .limit(1);
    
    if (error) {
      console.error('❌ Supabase bağlantı hatası:', error);
      return false;
    }
    
    console.log('✅ Supabase bağlantısı başarılı!');
    console.log('📊 Veri:', data);
    return true;
    
  } catch (error) {
    console.error('❌ Supabase test hatası:', error);
    return false;
  }
}

// Test kullanıcısı oluştur
async function createTestUser() {
  try {
    console.log('👤 Test kullanıcısı oluşturuluyor...');
    
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('123456', 10);
    
    const { data, error } = await supabaseAdmin
      .from('students')
      .insert({
        first_name: 'Test',
        last_name: 'Öğrenci',
        parent_phone: '05551234567',
        parent_password_hash: hashedPassword,
        school_id: '550e8400-e29b-41d4-a716-446655440000', // UUID formatında
        class_name: '1-A',
        grade: '1'
      })
      .select();

    if (error) {
      console.error('❌ Test kullanıcısı oluşturma hatası:', error);
      return false;
    }

    console.log('✅ Test kullanıcısı oluşturuldu!');
    console.log('📱 Telefon: 05551234567');
    console.log('🔑 Şifre: 123456');
    console.log('👤 Kullanıcı:', data[0]);
    return true;
    
  } catch (error) {
    console.error('❌ Test kullanıcısı oluşturma hatası:', error);
    return false;
  }
}

// Ana test fonksiyonu
async function runTests() {
  console.log('🚀 Supabase Test Başlatılıyor...\n');
  
  const connectionOk = await testSupabaseConnection();
  
  if (connectionOk) {
    await createTestUser();
  }
  
  console.log('\n🏁 Test tamamlandı!');
}

runTests(); 