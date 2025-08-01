const { supabaseAdmin } = require('./src/config/supabase');
const bcrypt = require('bcryptjs');

async function createNewUser() {
  try {
    console.log('👤 Yeni test kullanıcısı oluşturuluyor...');
    
    // Önce eski kullanıcıyı sil
    const { error: deleteError } = await supabaseAdmin
      .from('students')
      .delete()
      .eq('parent_phone', '05551234567');
    
    if (deleteError) {
      console.error('❌ Eski kullanıcı silme hatası:', deleteError);
    } else {
      console.log('✅ Eski kullanıcı silindi');
    }
    
    // Yeni şifre hash'i oluştur
    const hashedPassword = await bcrypt.hash('123456', 12);
    console.log('🔑 Yeni şifre hash:', hashedPassword);
    
    // Yeni kullanıcı oluştur
    const { data, error } = await supabaseAdmin
      .from('students')
      .insert({
        first_name: 'Test',
        last_name: 'Öğrenci',
        parent_phone: '05551234567',
        parent_password_hash: hashedPassword,
        school_id: '5f313e18-37c1-445e-bc1e-a898af057f80',
        class_name: '1-A',
        grade: '1'
      })
      .select();

    if (error) {
      console.error('❌ Yeni kullanıcı oluşturma hatası:', error);
      return false;
    }

    console.log('✅ Yeni test kullanıcısı oluşturuldu!');
    console.log('📱 Telefon: 05551234567');
    console.log('🔑 Şifre: 123456');
    console.log('👤 Kullanıcı:', data[0]);
    
    // Şifre testi yap
    const isValid = await bcrypt.compare('123456', hashedPassword);
    console.log('🔍 Şifre testi:', isValid);
    
    return true;
    
  } catch (error) {
    console.error('❌ Hata:', error);
    return false;
  }
}

createNewUser(); 