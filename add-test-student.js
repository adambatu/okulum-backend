const { createClient } = require('@supabase/supabase-js');

// Supabase bağlantısı
const supabaseUrl = 'https://supebase-okulum.hg7dw2.easypanel.host';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJzZXJ2aWNlX3JvbGUiLAogICAgImlzcyI6ICJzdXBhYmFzZS1kZW1vIiwKICAgICJpYXQiOiAxNjQxNzY5MjAwLAogICAgImV4cCI6IDE3OTk1MzU2MDAKfQ.DaYlNEoUrrEn2Ig7tqibS-PHK5vgusbcbo7X36XVt4Q';

const supabase = createClient(supabaseUrl, supabaseKey);

async function addTestStudent() {
  console.log('👤 Test Öğrencisi Ekleniyor...\n');

  try {
    // Test öğrencisi ekle
    const { data: student, error: studentError } = await supabase
      .from('students')
      .insert({
        first_name: 'Test',
        last_name: 'Öğrenci',
        class_name: '1-A',
        grade: '1. Sınıf',
        school_id: '5f313e18-37c1-445e-bc1e-a898af057f80',
        photo_url: null
      })
      .select()
      .single();

    if (studentError) {
      console.log('❌ Öğrenci eklenemedi:', studentError.message);
      return;
    }

    console.log('✅ Test öğrencisi eklendi:', student);

    // Veli-öğrenci ilişkisini kur
    const { data: parent } = await supabase
      .from('parents')
      .select('id')
      .eq('phone', '05551234567')
      .single();

    if (parent) {
      const { data: relationship, error: relError } = await supabase
        .from('student_parents')
        .insert({
          student_id: student.id,
          parent_id: parent.id,
          is_primary: true,
          can_pickup: true
        })
        .select()
        .single();

      if (relError) {
        console.log('❌ İlişki kurulamadı:', relError.message);
      } else {
        console.log('✅ Veli-öğrenci ilişkisi kuruldu:', relationship);
      }
    }

  } catch (error) {
    console.error('❌ Genel hata:', error);
  }
}

addTestStudent(); 