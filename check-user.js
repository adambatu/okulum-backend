const { supabaseAdmin } = require('./src/config/supabase');

async function checkUser() {
  try {
    console.log('🔍 Kullanıcı kontrol ediliyor...');
    
    const { data, error } = await supabaseAdmin
      .from('students')
      .select('*')
      .eq('parent_phone', '05551234567');
    
    if (error) {
      console.error('❌ Kullanıcı kontrol hatası:', error);
      return;
    }
    
    console.log('✅ Kullanıcı bulundu!');
    console.log('📊 Kullanıcı bilgileri:', JSON.stringify(data, null, 2));
    
    if (data && data.length > 0) {
      const user = data[0];
      console.log('\n📱 Telefon:', user.parent_phone);
      console.log('🔑 Şifre hash:', user.parent_password_hash);
      console.log('👤 Ad:', user.first_name, user.last_name);
      console.log('🏫 Okul ID:', user.school_id);
    }
    
  } catch (error) {
    console.error('❌ Hata:', error);
  }
}

checkUser(); 