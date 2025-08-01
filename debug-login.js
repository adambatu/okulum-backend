const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');

// Supabase bağlantısı
const supabaseUrl = 'https://supebase-okulum.hg7dw2.easypanel.host';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJzZXJ2aWNlX3JvbGUiLAogICAgImlzcyI6ICJzdXBhYmFzZS1kZW1vIiwKICAgICJpYXQiOiAxNjQxNzY5MjAwLAogICAgImV4cCI6IDE3OTk1MzU2MDAKfQ.DaYlNEoUrrEn2Ig7tqibS-PHK5vgusbcbo7X36XVt4Q';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugLogin() {
  console.log('🔍 Login Debug Başlıyor...\n');

  const phone = '05551234567';
  const password = '123456';

  try {
    // 1. Veli kontrolü
    console.log('1️⃣ Veli kontrol ediliyor...');
    const { data: parent, error: parentError } = await supabase
      .from('parents')
      .select('*')
      .eq('phone', phone)
      .eq('is_active', true)
      .single();

    if (parentError) {
      console.log('❌ Veli bulunamadı:', parentError.message);
      return;
    }

    console.log('✅ Veli bulundu:', {
      id: parent.id,
      phone: parent.phone,
      name: `${parent.first_name} ${parent.last_name}`,
      relationship: parent.relationship
    });

    // 2. Şifre kontrolü
    console.log('\n2️⃣ Şifre kontrol ediliyor...');
    const isPasswordValid = await bcrypt.compare(password, parent.password_hash);
    console.log('🔐 Şifre geçerli mi:', isPasswordValid);

    if (!isPasswordValid) {
      console.log('❌ Şifre yanlış');
      return;
    }

    // 3. Öğrenci ilişkileri kontrolü
    console.log('\n3️⃣ Öğrenci ilişkileri kontrol ediliyor...');
    const { data: studentRelationships, error: studentsError } = await supabase
      .from('student_parents')
      .select(`
        is_primary,
        students (
          id,
          first_name,
          last_name,
          class_name,
          grade
        )
      `)
      .eq('parent_id', parent.id);

    if (studentsError) {
      console.log('❌ Öğrenci ilişkileri hatası:', studentsError.message);
    } else {
      console.log('📊 Öğrenci ilişki sayısı:', studentRelationships?.length || 0);
      
      if (studentRelationships && studentRelationships.length > 0) {
        console.log('👥 Öğrenciler:');
        studentRelationships.forEach((rel, index) => {
          console.log(`  ${index + 1}. ${rel.students?.first_name} ${rel.students?.last_name} (${rel.students?.class_name}) - Ana veli: ${rel.is_primary}`);
        });
      } else {
        console.log('❌ Hiç öğrenci ilişkisi yok');
      }
    }

    // 4. Tüm öğrencileri listele
    console.log('\n4️⃣ Tüm öğrenciler listeleniyor...');
    const { data: allStudents, error: allStudentsError } = await supabase
      .from('students')
      .select('*');

    if (allStudentsError) {
      console.log('❌ Öğrenci listesi hatası:', allStudentsError.message);
    } else {
      console.log('📚 Toplam öğrenci sayısı:', allStudents?.length || 0);
      if (allStudents && allStudents.length > 0) {
        allStudents.forEach((student, index) => {
          console.log(`  ${index + 1}. ${student.first_name} ${student.last_name} (${student.class_name})`);
        });
      }
    }

    // 5. Tüm ilişkileri listele
    console.log('\n5️⃣ Tüm veli-öğrenci ilişkileri listeleniyor...');
    const { data: allRelationships, error: allRelError } = await supabase
      .from('student_parents')
      .select(`
        id,
        is_primary,
        parent_id,
        student_id,
        parents (phone, first_name, last_name),
        students (first_name, last_name, class_name)
      `);

    if (allRelError) {
      console.log('❌ İlişki listesi hatası:', allRelError.message);
    } else {
      console.log('🔗 Toplam ilişki sayısı:', allRelationships?.length || 0);
      if (allRelationships && allRelationships.length > 0) {
        allRelationships.forEach((rel, index) => {
          console.log(`  ${index + 1}. ${rel.parents?.first_name} ${rel.parents?.last_name} (${rel.parents?.phone}) ↔ ${rel.students?.first_name} ${rel.students?.last_name} - Ana veli: ${rel.is_primary}`);
        });
      }
    }

  } catch (error) {
    console.error('❌ Genel hata:', error);
  }
}

debugLogin(); 