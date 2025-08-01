const { createClient } = require('@supabase/supabase-js');

// Supabase bağlantısı
const supabaseUrl = 'https://supebase-okulum.hg7dw2.easypanel.host';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJhbm9uIiwKICAgICJpc3MiOiAic3VwYWJhc2UtZGVtbyIsCiAgICAiaWF0IjogMTY0MTc2OTIwMCwKICAgICJleHAiOiAxNzk5NTM1NjAwCn0.dc_X5iR_VP_qT0zsiyj_I_OZ2T9FtRU2BBNWN8Bu4GE';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDatabase() {
  console.log('🔍 Veritabanı Durumu Kontrol Ediliyor...\n');

  try {
    // 1. Parents tablosunu kontrol et
    console.log('1️⃣ Parents tablosu kontrol ediliyor...');
    const { data: parents, error: parentsError } = await supabase
      .from('parents')
      .select('*')
      .limit(5);

    if (parentsError) {
      console.log('❌ Parents tablosu bulunamadı veya hata:', parentsError.message);
    } else {
      console.log('✅ Parents tablosu mevcut');
      console.log('📊 Parents sayısı:', parents.length);
      if (parents.length > 0) {
        console.log('👥 İlk parent:', parents[0]);
      }
    }

    // 2. Student_parents tablosunu kontrol et
    console.log('\n2️⃣ Student_parents tablosu kontrol ediliyor...');
    const { data: studentParents, error: spError } = await supabase
      .from('student_parents')
      .select('*')
      .limit(5);

    if (spError) {
      console.log('❌ Student_parents tablosu bulunamadı veya hata:', spError.message);
    } else {
      console.log('✅ Student_parents tablosu mevcut');
      console.log('📊 İlişki sayısı:', studentParents.length);
      if (studentParents.length > 0) {
        console.log('🔗 İlk ilişki:', studentParents[0]);
      }
    }

    // 3. Students tablosunu kontrol et
    console.log('\n3️⃣ Students tablosu kontrol ediliyor...');
    const { data: students, error: studentsError } = await supabase
      .from('students')
      .select('*')
      .limit(5);

    if (studentsError) {
      console.log('❌ Students tablosu bulunamadı veya hata:', studentsError.message);
    } else {
      console.log('✅ Students tablosu mevcut');
      console.log('📊 Students sayısı:', students.length);
      if (students.length > 0) {
        console.log('👤 İlk student:', students[0]);
      }
    }

    // 4. Test kullanıcısını kontrol et
    console.log('\n4️⃣ Test kullanıcısı kontrol ediliyor...');
    const { data: testParent, error: testError } = await supabase
      .from('parents')
      .select('*')
      .eq('phone', '05551234567')
      .single();

    if (testError) {
      console.log('❌ Test kullanıcısı bulunamadı:', testError.message);
    } else {
      console.log('✅ Test kullanıcısı mevcut:', testParent);
    }

    // 5. Login fonksiyonunu test et
    console.log('\n5️⃣ Login fonksiyonu test ediliyor...');
    const { data: loginResult, error: loginError } = await supabase
      .rpc('authenticate_parent', {
        parent_phone: '05551234567',
        parent_password: '123456'
      });

    if (loginError) {
      console.log('❌ Login fonksiyonu çalışmıyor:', loginError.message);
    } else {
      console.log('✅ Login fonksiyonu çalışıyor');
      console.log('🔑 Login sonucu:', loginResult);
    }

  } catch (error) {
    console.error('❌ Genel hata:', error);
  }
}

checkDatabase(); 