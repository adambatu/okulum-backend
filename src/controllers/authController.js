const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { supabaseAdmin } = require('../config/supabase');

class AuthController {
  // Veli girişi (çoklu veli sistemi)
  async parentLogin(req, res) {
    try {
      const { phone, password } = req.body;

      // Validasyon
      if (!phone || !password) {
        return res.status(400).json({
          error: 'Telefon numarası ve şifre gerekli'
        });
      }

      // Önce veliyi bul
      const { data: parent, error: parentError } = await supabaseAdmin
        .from('parents')
        .select('*')
        .eq('phone', phone)
        .eq('is_active', true)
        .single();

      if (parentError || !parent) {
        return res.status(401).json({
          error: 'Geçersiz telefon numarası veya şifre'
        });
      }

      // Şifreyi kontrol et
      const isPasswordValid = await bcrypt.compare(password, parent.password_hash);
      if (!isPasswordValid) {
        return res.status(401).json({
          error: 'Geçersiz telefon numarası veya şifre'
        });
      }

      // Öğrencileri getir
      const { data: studentRelationships, error: studentsError } = await supabaseAdmin
        .from('student_parents')
        .select(`
          is_primary,
          students (
            id,
            first_name,
            last_name,
            class_name,
            grade,
            photo_url
          )
        `)
        .eq('parent_id', parent.id);

      if (studentsError) {
        console.error('Students error:', studentsError);
      }

      // Öğrenci verilerini düzenle
      const students = studentRelationships?.map(rel => ({
        ...rel.students,
        is_primary_parent: rel.is_primary
      })) || [];

      // JWT token oluştur
      const token = jwt.sign(
        {
          phone: parent.phone,
          parentId: parent.id,
          relationship: parent.relationship,
          isPrimary: parent.is_primary,
          role: 'parent'
        },
        process.env.JWT_SECRET || 'Okulum2024!SecureJWTSecretKeyForSchoolNotificationSystem',
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
      );

      res.json({
        success: true,
        token,
        user: {
          id: parent.id,
          phone: parent.phone,
          firstName: parent.first_name,
          lastName: parent.last_name,
          relationship: parent.relationship,
          isPrimary: parent.is_primary,
          students: students
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        error: 'Giriş işlemi başarısız'
      });
    }
  }

  // Veli kaydı (yeni veli ekleme)
  async registerParent(req, res) {
    try {
      const { 
        phone, 
        password, 
        firstName, 
        lastName, 
        relationship,
        studentIds = [] // Hangi öğrencilere bağlanacak
      } = req.body;

      // Validasyon
      if (!phone || !password || !firstName || !lastName || !relationship) {
        return res.status(400).json({
          error: 'Tüm alanlar gerekli'
        });
      }

      // Telefon numarası kontrolü
      const { data: existingParent } = await supabaseAdmin
        .from('parents')
        .select('id')
        .eq('phone', phone)
        .single();

      if (existingParent) {
        return res.status(400).json({
          error: 'Bu telefon numarası zaten kayıtlı'
        });
      }

      // Şifreyi hash'le
      const hashedPassword = await bcrypt.hash(password, 12);

      // Veli oluştur
      const { data: newParent, error: parentError } = await supabaseAdmin
        .from('parents')
        .insert({
          phone,
          password_hash: hashedPassword,
          first_name: firstName,
          last_name: lastName,
          relationship,
          is_primary: false // Yeni veli ana veli değil
        })
        .select()
        .single();

      if (parentError) {
        console.error('Parent creation error:', parentError);
        return res.status(500).json({
          error: 'Veli oluşturulamadı'
        });
      }

      // Öğrenci-veli ilişkilerini kur
      if (studentIds.length > 0) {
        const relationships = studentIds.map(studentId => ({
          student_id: studentId,
          parent_id: newParent.id,
          is_primary: false,
          can_pickup: true
        }));

        const { error: relationshipError } = await supabaseAdmin
          .from('student_parents')
          .insert(relationships);

        if (relationshipError) {
          console.error('Relationship creation error:', relationshipError);
          // Veli oluşturuldu ama ilişki kurulamadı
        }
      }

      res.json({
        success: true,
        message: 'Veli başarıyla kaydedildi',
        parent: {
          id: newParent.id,
          phone: newParent.phone,
          firstName: newParent.first_name,
          lastName: newParent.last_name,
          relationship: newParent.relationship
        }
      });

    } catch (error) {
      console.error('Register parent error:', error);
      res.status(500).json({
        error: 'Veli kaydı başarısız'
      });
    }
  }

  // Öğrenciye veli ekleme (mevcut veli tarafından)
  async addParentToStudent(req, res) {
    try {
      const { studentId, parentPhone, relationship } = req.body;
      const { parentId } = req.user; // JWT'den gelen veli bilgisi

      // Validasyon
      if (!studentId || !parentPhone || !relationship) {
        return res.status(400).json({
          error: 'Tüm alanlar gerekli'
        });
      }

      // Bu velinin bu öğrenciye erişim yetkisi var mı?
      const { data: studentAccess } = await supabaseAdmin
        .from('student_parents')
        .select('id')
        .eq('student_id', studentId)
        .eq('parent_id', parentId)
        .single();

      if (!studentAccess) {
        return res.status(403).json({
          error: 'Bu öğrenciye veli ekleme yetkiniz yok'
        });
      }

      // Eklenmek istenen veli var mı?
      const { data: targetParent } = await supabaseAdmin
        .from('parents')
        .select('id')
        .eq('phone', parentPhone)
        .single();

      if (!targetParent) {
        return res.status(404).json({
          error: 'Bu telefon numarasına kayıtlı veli bulunamadı'
        });
      }

      // İlişki zaten var mı?
      const { data: existingRelationship } = await supabaseAdmin
        .from('student_parents')
        .select('id')
        .eq('student_id', studentId)
        .eq('parent_id', targetParent.id)
        .single();

      if (existingRelationship) {
        return res.status(400).json({
          error: 'Bu veli zaten öğrenciye bağlı'
        });
      }

      // İlişkiyi kur
      const { error: relationshipError } = await supabaseAdmin
        .from('student_parents')
        .insert({
          student_id: studentId,
          parent_id: targetParent.id,
          relationship,
          is_primary: false,
          can_pickup: true
        });

      if (relationshipError) {
        console.error('Add parent error:', relationshipError);
        return res.status(500).json({
          error: 'Veli eklenemedi'
        });
      }

      res.json({
        success: true,
        message: 'Veli başarıyla eklendi'
      });

    } catch (error) {
      console.error('Add parent to student error:', error);
      res.status(500).json({
        error: 'Veli ekleme işlemi başarısız'
      });
    }
  }

  // Öğrencinin veli listesini getir
  async getStudentParents(req, res) {
    try {
      const { studentId } = req.params;
      const { parentId } = req.user;

      // Bu velinin bu öğrenciye erişim yetkisi var mı?
      const { data: studentAccess } = await supabaseAdmin
        .from('student_parents')
        .select('id')
        .eq('student_id', studentId)
        .eq('parent_id', parentId)
        .single();

      if (!studentAccess) {
        return res.status(403).json({
          error: 'Bu öğrencinin veli listesine erişim yetkiniz yok'
        });
      }

      // Öğrencinin tüm velilerini getir
      const { data: parents, error } = await supabaseAdmin
        .from('student_parents')
        .select(`
          id,
          is_primary,
          can_pickup,
          parents (
            id,
            phone,
            first_name,
            last_name,
            relationship
          )
        `)
        .eq('student_id', studentId);

      if (error) {
        console.error('Get student parents error:', error);
        return res.status(500).json({
          error: 'Veli listesi alınamadı'
        });
      }

      // Veriyi düzenle
      const formattedParents = parents.map(item => ({
        id: item.parents.id,
        phone: item.parents.phone,
        first_name: item.parents.first_name,
        last_name: item.parents.last_name,
        relationship: item.parents.relationship,
        is_primary: item.is_primary,
        can_pickup: item.can_pickup
      }));

      res.json({
        success: true,
        parents: formattedParents
      });

    } catch (error) {
      console.error('Get student parents error:', error);
      res.status(500).json({
        error: 'Veli listesi alınamadı'
      });
    }
  }

  // Öğrenciden veli kaldır
  async removeParentFromStudent(req, res) {
    try {
      const { studentId, parentId } = req.body;
      const { parentId: currentParentId } = req.user;

      // Bu velinin bu öğrenciye erişim yetkisi var mı?
      const { data: studentAccess } = await supabaseAdmin
        .from('student_parents')
        .select('id, is_primary')
        .eq('student_id', studentId)
        .eq('parent_id', currentParentId)
        .single();

      if (!studentAccess) {
        return res.status(403).json({
          error: 'Bu öğrenciden veli kaldırma yetkiniz yok'
        });
      }

      // Kaldırılacak veliyi kontrol et
      const { data: targetParent } = await supabaseAdmin
        .from('student_parents')
        .select('id, is_primary')
        .eq('student_id', studentId)
        .eq('parent_id', parentId)
        .single();

      if (!targetParent) {
        return res.status(404).json({
          error: 'Veli bulunamadı'
        });
      }

      // Ana veli kaldırılamaz
      if (targetParent.is_primary) {
        return res.status(400).json({
          error: 'Ana veli kaldırılamaz'
        });
      }

      // İlişkiyi kaldır
      const { error: removeError } = await supabaseAdmin
        .from('student_parents')
        .delete()
        .eq('student_id', studentId)
        .eq('parent_id', parentId);

      if (removeError) {
        console.error('Remove parent error:', removeError);
        return res.status(500).json({
          error: 'Veli kaldırılamadı'
        });
      }

      res.json({
        success: true,
        message: 'Veli başarıyla kaldırıldı'
      });

    } catch (error) {
      console.error('Remove parent from student error:', error);
      res.status(500).json({
        error: 'Veli kaldırma işlemi başarısız'
      });
    }
  }

  // Token doğrulama
  async verifyToken(req, res) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({
          error: 'Token gerekli'
        });
      }

      const decoded = jwt.verify(
        token, 
        process.env.JWT_SECRET || 'Okulum2024!SecureJWTSecretKeyForSchoolNotificationSystem'
      );

      res.json({
        valid: true,
        user: decoded
      });

    } catch (error) {
      res.status(401).json({
        error: 'Geçersiz token'
      });
    }
  }

  // Veli şifre değiştirme
  async changePassword(req, res) {
    try {
      const { phone, oldPassword, newPassword } = req.body;

      if (!phone || !oldPassword || !newPassword) {
        return res.status(400).json({
          error: 'Tüm alanlar gerekli'
        });
      }

      // Mevcut şifreyi kontrol et
      const { data: parent, error } = await supabaseAdmin
        .from('parents')
        .select('password_hash')
        .eq('phone', phone)
        .single();

      if (error || !parent) {
        return res.status(404).json({
          error: 'Kullanıcı bulunamadı'
        });
      }

      const isOldPasswordValid = await bcrypt.compare(oldPassword, parent.password_hash);
      if (!isOldPasswordValid) {
        return res.status(401).json({
          error: 'Mevcut şifre yanlış'
        });
      }

      // Yeni şifreyi hash'le
      const newPasswordHash = await bcrypt.hash(newPassword, 12);

      // Şifreyi güncelle
      const { error: updateError } = await supabaseAdmin
        .from('parents')
        .update({ password_hash: newPasswordHash })
        .eq('phone', phone);

      if (updateError) {
        console.error('Password update error:', updateError);
        return res.status(500).json({
          error: 'Şifre güncellenemedi'
        });
      }

      res.json({
        success: true,
        message: 'Şifre başarıyla güncellendi'
      });

    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({
        error: 'Şifre değiştirme işlemi başarısız'
      });
    }
  }

  // Test kullanıcısı oluştur (sadece development için)
  async createTestUser(req, res) {
    try {
      const hashedPassword = await bcrypt.hash('123456', 10);
      
      // Ana veli oluştur
      const { data: primaryParent, error: primaryError } = await supabaseAdmin
        .from('parents')
        .insert({
          phone: '05551234567',
          password_hash: hashedPassword,
          first_name: 'Test',
          last_name: 'Anne',
          relationship: 'anne',
          is_primary: true
        })
        .select()
        .single();

      if (primaryError) {
        console.error('Primary parent creation error:', primaryError);
        return res.status(500).json({
          error: 'Ana veli oluşturulamadı'
        });
      }

      // Baba oluştur
      const { data: father, error: fatherError } = await supabaseAdmin
        .from('parents')
        .insert({
          phone: '05551234568',
          password_hash: hashedPassword,
          first_name: 'Test',
          last_name: 'Baba',
          relationship: 'baba',
          is_primary: false
        })
        .select()
        .single();

      if (fatherError) {
        console.error('Father creation error:', fatherError);
      }

      // Öğrenci oluştur
      const { data: student, error: studentError } = await supabaseAdmin
        .from('students')
        .insert({
          first_name: 'Test',
          last_name: 'Öğrenci',
          school_id: '5f313e18-37c1-445e-bc1e-a898af057f80',
          class_name: '1-A',
          grade: '1'
        })
        .select()
        .single();

      if (studentError) {
        console.error('Student creation error:', studentError);
        return res.status(500).json({
          error: 'Öğrenci oluşturulamadı'
        });
      }

      // İlişkileri kur
      const relationships = [
        {
          student_id: student.id,
          parent_id: primaryParent.id,
          is_primary: true,
          can_pickup: true
        }
      ];

      // Baba varsa onu da ekle
      if (father) {
        relationships.push({
          student_id: student.id,
          parent_id: father.id,
          is_primary: false,
          can_pickup: true
        });
      }

      const { error: relationshipError } = await supabaseAdmin
        .from('student_parents')
        .insert(relationships);

      if (relationshipError) {
        console.error('Relationship creation error:', relationshipError);
      }

      res.json({
        success: true,
        message: 'Test kullanıcıları oluşturuldu',
        users: {
          primaryParent: {
            phone: '05551234567',
            password: '123456',
            relationship: 'anne'
          },
          father: father ? {
            phone: '05551234568',
            password: '123456',
            relationship: 'baba'
          } : null,
          student: {
            id: student.id,
            name: `${student.first_name} ${student.last_name}`
          }
        }
      });

    } catch (error) {
      console.error('Create test user error:', error);
      res.status(500).json({
        error: 'Test kullanıcısı oluşturulamadı'
      });
    }
  }
}

module.exports = new AuthController(); 