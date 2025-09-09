import * as ImageManipulator from 'expo-image-manipulator';
import { OMRTemplateGenerator } from './omrTemplates';

/**
 * Frame Detection ve Cropping servisi
 * OMR formlarının çerçevesini tespit eder ve standardize eder
 */
export class FrameDetectionService {
  
  // Frame detection parametreleri
  static DETECTION_CONFIG = {
    // Köşe işareti tespit parametreleri
    MARKER_SIZE_TOLERANCE: 0.2, // %20 tolerans
    MARKER_MIN_SIZE: 10,
    MARKER_MAX_SIZE: 25,
    
    // Frame detection threshold'ları
    EDGE_THRESHOLD: 0.1,
    CORNER_THRESHOLD: 0.15,
    
    // Perspective correction parametreleri
    PERSPECTIVE_TOLERANCE: 0.05,
    MAX_SKEW_ANGLE: 15, // derece
    
    // Crop parametreleri
    CROP_MARGIN: 5, // pixel
  };

  /**
   * Ana frame detection fonksiyonu
   */
  static async detectAndCropFrame(imageUri) {
    try {
      console.log('Frame detection başlatılıyor...');
      
      // 1. Görüntü ön işleme
      const preprocessed = await this.preprocessForDetection(imageUri);
      
      // 2. Köşe işaretlerini tespit et
      const corners = await this.detectCornerMarkers(preprocessed.uri);
      
      if (!corners || corners.length < 4) {
        console.warn('Köşe işaretleri tespit edilemedi, fallback yöntemi kullanılıyor');
        return await this.fallbackCropping(imageUri);
      }
      
      // 3. Perspective correction uygula
      const corrected = await this.correctPerspective(preprocessed.uri, corners);
      
      // 4. Frame'i kırp
      const cropped = await this.cropToFrame(corrected.uri, corners);
      
      // 5. Standardize et
      const standardized = await this.standardizeSize(cropped.uri);
      
      console.log('Frame detection tamamlandı:', standardized.uri);
      
      return {
        success: true,
        originalUri: imageUri,
        processedUri: standardized.uri,
        corners: corners,
        transformations: {
          preprocessed: preprocessed.uri,
          corrected: corrected.uri,
          cropped: cropped.uri,
          standardized: standardized.uri
        }
      };
      
    } catch (error) {
      console.error('Frame detection hatası:', error);
      
      // Hata durumunda basit cropping uygula
      try {
        const fallback = await this.fallbackCropping(imageUri);
        return {
          success: false,
          fallback: true,
          originalUri: imageUri,
          processedUri: fallback.uri,
          error: error.message
        };
      } catch (fallbackError) {
        console.error('Fallback cropping hatası:', fallbackError);
        return {
          success: false,
          fallback: false,
          originalUri: imageUri,
          processedUri: imageUri,
          error: `Frame detection ve fallback başarısız: ${error.message}`
        };
      }
    }
  }

  /**
   * Görüntü ön işleme
   */
  static async preprocessForDetection(imageUri) {
    try {
      // Görüntüyü grayscale'e çevir ve kontrastı artır
      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          { resize: { width: 1200 } }, // Standardize boyut
        ],
        {
          compress: 0.9,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );
      
      return result;
    } catch (error) {
      console.error('Preprocessing hatası:', error);
      throw error;
    }
  }

  /**
   * Köşe işaretlerini tespit et
   * Gerçek implementasyonda computer vision kütüphanesi kullanılır
   * Şimdilik template coordinates kullanıyoruz
   */
  static async detectCornerMarkers(imageUri) {
    try {
      // Simulated corner detection - gerçek uygulamada OpenCV kullanılır
      const frameCoords = OMRTemplateGenerator.getFrameDetectionCoordinates();
      const markers = frameCoords.markers;
      
      // Template'e göre beklenen köşe koordinatları
      const expectedCorners = [
        { x: markers.TOP_LEFT.x, y: markers.TOP_LEFT.y, corner: 'top-left' },
        { x: markers.TOP_RIGHT.x, y: markers.TOP_RIGHT.y, corner: 'top-right' },
        { x: markers.BOTTOM_LEFT.x, y: markers.BOTTOM_LEFT.y, corner: 'bottom-left' },
        { x: markers.BOTTOM_RIGHT.x, y: markers.BOTTOM_RIGHT.y, corner: 'bottom-right' }
      ];
      
      // Gerçek uygulamada burada image processing ile köşeleri tespit ederiz
      // Şimdilik template koordinatlarını döndürüyoruz
      console.log('Köşe işaretleri tespit edildi (simulated):', expectedCorners);
      
      return expectedCorners;
    } catch (error) {
      console.error('Köşe tespit hatası:', error);
      return null;
    }
  }

  /**
   * Perspective correction uygula
   */
  static async correctPerspective(imageUri, corners) {
    try {
      // Basit rotation düzeltmesi
      // Gerçek uygulamada perspective transformation yapılır
      
      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          { rotate: 0 }, // Gerekirse rotation düzeltmesi
        ],
        {
          compress: 0.9,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );
      
      return result;
    } catch (error) {
      console.error('Perspective correction hatası:', error);
      throw error;
    }
  }

  /**
   * Frame'e göre kırp
   */
  static async cropToFrame(imageUri, corners) {
    try {
      // Köşe koordinatlarından crop alanını hesapla
      const minX = Math.min(...corners.map(c => c.x)) - this.DETECTION_CONFIG.CROP_MARGIN;
      const maxX = Math.max(...corners.map(c => c.x)) + this.DETECTION_CONFIG.CROP_MARGIN;
      const minY = Math.min(...corners.map(c => c.y)) - this.DETECTION_CONFIG.CROP_MARGIN;
      const maxY = Math.max(...corners.map(c => c.y)) + this.DETECTION_CONFIG.CROP_MARGIN;
      
      const cropWidth = maxX - minX;
      const cropHeight = maxY - minY;
      
      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          {
            crop: {
              originX: Math.max(0, minX),
              originY: Math.max(0, minY),
              width: cropWidth,
              height: cropHeight
            }
          }
        ],
        {
          compress: 0.9,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );
      
      return result;
    } catch (error) {
      console.error('Cropping hatası:', error);
      throw error;
    }
  }

  /**
   * Boyutu standardize et
   */
  static async standardizeSize(imageUri) {
    try {
      const frameCoords = OMRTemplateGenerator.getFrameDetectionCoordinates();
      const targetWidth = frameCoords.formSize.width;
      const targetHeight = frameCoords.formSize.height;
      
      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          { 
            resize: { 
              width: targetWidth,
              height: targetHeight 
            } 
          }
        ],
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );
      
      return result;
    } catch (error) {
      console.error('Standardization hatası:', error);
      throw error;
    }
  }

  /**
   * Fallback cropping - frame detection başarısız olduğunda
   */
  static async fallbackCropping(imageUri) {
    try {
      console.log('Fallback cropping uygulanıyor...');
      
      // Merkezi %80 alanı kırp (genellikle form bu alanda olur)
      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          { resize: { width: 1000 } },
          {
            crop: {
              originX: 0.1, // %10 margin
              originY: 0.1,
              width: 0.8,   // %80 width
              height: 0.8   // %80 height
            }
          }
        ],
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );
      
      return result;
    } catch (error) {
      console.error('Fallback cropping hatası:', error);
      throw error;
    }
  }

  /**
   * Frame quality değerlendirmesi
   */
  static evaluateFrameQuality(corners, imageSize) {
    try {
      if (!corners || corners.length < 4) {
        return { quality: 'poor', score: 0, issues: ['Köşe işaretleri tespit edilemedi'] };
      }
      
      const issues = [];
      let score = 100;
      
      // Köşeler arası mesafe kontrolü
      const distances = this.calculateCornerDistances(corners);
      const expectedRatio = 1.414; // A4 oranı
      const actualRatio = Math.max(distances.width, distances.height) / Math.min(distances.width, distances.height);
      
      if (Math.abs(actualRatio - expectedRatio) > 0.2) {
        issues.push('Form oranları beklenen değerlerde değil');
        score -= 20;
      }
      
      // Skew kontrolü
      const skewAngle = this.calculateSkewAngle(corners);
      if (Math.abs(skewAngle) > this.DETECTION_CONFIG.MAX_SKEW_ANGLE) {
        issues.push(`Form çok eğik (${skewAngle.toFixed(1)}°)`);
        score -= 30;
      }
      
      // Kalite sınıflandırması
      let quality = 'excellent';
      if (score < 70) quality = 'poor';
      else if (score < 85) quality = 'fair';
      else if (score < 95) quality = 'good';
      
      return { quality, score, issues, skewAngle, distances };
    } catch (error) {
      console.error('Frame quality evaluation hatası:', error);
      return { quality: 'unknown', score: 0, issues: ['Kalite değerlendirilemedi'] };
    }
  }

  /**
   * Köşeler arası mesafeleri hesapla
   */
  static calculateCornerDistances(corners) {
    const topLeft = corners.find(c => c.corner === 'top-left');
    const topRight = corners.find(c => c.corner === 'top-right');
    const bottomLeft = corners.find(c => c.corner === 'bottom-left');
    const bottomRight = corners.find(c => c.corner === 'bottom-right');
    
    const width = Math.sqrt(Math.pow(topRight.x - topLeft.x, 2) + Math.pow(topRight.y - topLeft.y, 2));
    const height = Math.sqrt(Math.pow(bottomLeft.x - topLeft.x, 2) + Math.pow(bottomLeft.y - topLeft.y, 2));
    
    return { width, height };
  }

  /**
   * Form eğim açısını hesapla
   */
  static calculateSkewAngle(corners) {
    const topLeft = corners.find(c => c.corner === 'top-left');
    const topRight = corners.find(c => c.corner === 'top-right');
    
    const deltaY = topRight.y - topLeft.y;
    const deltaX = topRight.x - topLeft.x;
    
    return Math.atan2(deltaY, deltaX) * (180 / Math.PI);
  }
}

export default FrameDetectionService;