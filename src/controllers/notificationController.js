const { supabaseAdmin } = require('../config/supabase');

class NotificationController {
  // Bildirim gönder
  async sendNotification(req, res) {
    try {
      const { studentId, messageType, message } = req.body;
      const { phone } = req.user; // JWT'den gelen kullanıcı bilgisi

      // Validasyon
      if (!studentId || !messageType || !message) {
        return res.status(400).json({
          error: 'Öğrenci ID, mesaj türü ve mesaj gerekli'
        });
      }

      // Önce veliyi bul
      const { data: parent, error: parentError } = await supabaseAdmin
        .from('parents')
        .select('id')
        .eq('phone', phone)
        .eq('is_active', true)
        .single();

      if (parentError || !parent) {
        return res.status(403).json({
          error: 'Veli bilgisi bulunamadı'
        });
      }

      // Öğrencinin bu veliye ait olduğunu kontrol et
      const { data: studentRelationship, error: relationshipError } = await supabaseAdmin
        .from('student_parents')
        .select(`
          students (
            id, 
            first_name, 
            last_name, 
            school_id,
            class_name,
            grade
          )
        `)
        .eq('student_id', studentId)
        .eq('parent_id', parent.id)
        .single();

      if (relationshipError || !studentRelationship) {
        return res.status(403).json({
          error: 'Bu öğrenciye bildirim gönderme yetkiniz yok'
        });
      }

      const student = studentRelationship.students;

      // Bildirim türlerini kontrol et
      const validMessageTypes = ['arriving_soon', 'at_school'];
      if (!validMessageTypes.includes(messageType)) {
        return res.status(400).json({
          error: 'Geçersiz mesaj türü'
        });
      }

      // Bildirimi veritabanına kaydet
      const { data: notification, error: insertError } = await supabaseAdmin
        .from('notifications')
        .insert({
          student_id: studentId,
          message_type: messageType,
          message: message
        })
        .select()
        .single();

      if (insertError) {
        console.error('Notification insert error:', insertError);
        return res.status(500).json({
          error: 'Bildirim gönderilemedi'
        });
      }

      // Socket.io ile gerçek zamanlı bildirim gönder
      if (global.io) {
        const notificationData = {
          id: notification.id,
          studentName: `${student.first_name} ${student.last_name}`,
          className: student.class_name || 'Bilinmiyor',
          grade: student.grade || 'Bilinmiyor',
          messageType,
          message,
          createdAt: notification.created_at,
          schoolId: student.school_id
        };
        
        // Okul odasına bildirim gönder
        global.io.to(`school-${student.school_id}`).emit('notification', notificationData);
        console.log(`📢 Bildirim gönderildi: ${notificationData.studentName} - ${message}`);
      }

      res.json({
        success: true,
        notification: {
          id: notification.id,
          studentName: `${student.first_name} ${student.last_name}`,
          messageType,
          message,
          createdAt: notification.created_at
        }
      });

    } catch (error) {
      console.error('Send notification error:', error);
      res.status(500).json({
        error: 'Bildirim gönderme işlemi başarısız'
      });
    }
  }

  // Bildirimleri listele
  async getNotifications(req, res) {
    try {
      const { phone } = req.user; // JWT'den gelen kullanıcı bilgisi
      const { page = 1, limit = 20 } = req.query;

      // Önce veliyi bul
      const { data: parent, error: parentError } = await supabaseAdmin
        .from('parents')
        .select('id')
        .eq('phone', phone)
        .eq('is_active', true)
        .single();

      if (parentError || !parent) {
        return res.status(403).json({
          error: 'Veli bilgisi bulunamadı'
        });
      }

      // Veliye ait öğrencilerin bildirimlerini al
      const { data: notifications, error } = await supabaseAdmin
        .from('notifications')
        .select(`
          id,
          message_type,
          message,
          is_read,
          created_at,
          students (
            id,
            first_name,
            last_name,
            class_name,
            grade,
            photo_url
          )
        `)
        .in('student_id', 
          supabaseAdmin
            .from('student_parents')
            .select('student_id')
            .eq('parent_id', parent.id)
        )
        .order('created_at', { ascending: false })
        .range((page - 1) * limit, page * limit - 1);

      if (error) {
        console.error('Get notifications error:', error);
        return res.status(500).json({
          error: 'Bildirimler alınamadı'
        });
      }

      res.json({
        success: true,
        notifications: notifications || [],
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          hasMore: notifications && notifications.length === parseInt(limit)
        }
      });

    } catch (error) {
      console.error('Get notifications error:', error);
      res.status(500).json({
        error: 'Bildirimler alınamadı'
      });
    }
  }

  // Bildirimi okundu olarak işaretle
  async markAsRead(req, res) {
    try {
      const { notificationId } = req.params;
      const { phone } = req.user;

      // Önce veliyi bul
      const { data: parent, error: parentError } = await supabaseAdmin
        .from('parents')
        .select('id')
        .eq('phone', phone)
        .eq('is_active', true)
        .single();

      if (parentError || !parent) {
        return res.status(403).json({
          error: 'Veli bilgisi bulunamadı'
        });
      }

      // Bildirimin bu veliye ait olduğunu kontrol et
      const { data: notification, error: checkError } = await supabaseAdmin
        .from('notifications')
        .select('id, student_id')
        .eq('id', notificationId)
        .in('student_id', 
          supabaseAdmin
            .from('student_parents')
            .select('student_id')
            .eq('parent_id', parent.id)
        )
        .single();

      if (checkError || !notification) {
        return res.status(404).json({
          error: 'Bildirim bulunamadı'
        });
      }

      // Bildirimi okundu olarak işaretle
      const { error: updateError } = await supabaseAdmin
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (updateError) {
        console.error('Mark as read error:', updateError);
        return res.status(500).json({
          error: 'Bildirim güncellenemedi'
        });
      }

      res.json({
        success: true,
        message: 'Bildirim okundu olarak işaretlendi'
      });

    } catch (error) {
      console.error('Mark as read error:', error);
      res.status(500).json({
        error: 'İşlem başarısız'
      });
    }
  }

  // Okunmamış bildirim sayısını al
  async getUnreadCount(req, res) {
    try {
      const { phone } = req.user;

      // Önce veliyi bul
      const { data: parent, error: parentError } = await supabaseAdmin
        .from('parents')
        .select('id')
        .eq('phone', phone)
        .eq('is_active', true)
        .single();

      if (parentError || !parent) {
        return res.status(403).json({
          error: 'Veli bilgisi bulunamadı'
        });
      }

      const { count, error } = await supabaseAdmin
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false)
        .in('student_id', 
          supabaseAdmin
            .from('student_parents')
            .select('student_id')
            .eq('parent_id', parent.id)
        );

      if (error) {
        console.error('Get unread count error:', error);
        return res.status(500).json({
          error: 'Okunmamış bildirim sayısı alınamadı'
        });
      }

      res.json({
        success: true,
        unreadCount: count || 0
      });

    } catch (error) {
      console.error('Get unread count error:', error);
      res.status(500).json({
        error: 'Okunmamış bildirim sayısı alınamadı'
      });
    }
  }
}

module.exports = new NotificationController(); 