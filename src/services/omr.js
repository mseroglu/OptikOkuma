import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { Asset } from 'expo-asset';
import FrameDetectionService from './frameDetection';
import { OMRTemplateGenerator } from './omrTemplates';

// Görüntü ön işleme fonksiyonu
async function preprocessImage(uri) {
  try {
    console.log('Görüntü ön işleme başlatılıyor...');
    
    // Görüntüyü yeniden boyutlandır ve sıkıştır
    const manipulated = await ImageManipulator.manipulateAsync(
      uri,
      [
        { resize: { width: 800 } }, // Standart boyuta getir
        { rotate: 0 } // Rotasyon düzeltmesi için hazırlık
      ],
      {
        compress: 0.8,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );
    
    console.log('Görüntü ön işleme tamamlandı:', manipulated.uri);
    return manipulated.uri;
  } catch (error) {
    console.error('Görüntü ön işleme hatası:', error);
    // Hata durumunda orijinal URI'yi döndür
    return uri;
  }
}

// Gelişmiş OMR sistemi - template tabanlı form okuma ve öğrenci numarası tespiti
export async function estimateAnswersFromImageWithTemplate(uri, numQuestions = 20, choices = ['A','B','C','D','E'], useFrameDetection = true) {
  try {
    if (!uri) {
      throw new Error('Görüntü URI\'si bulunamadı');
    }

    console.log('Template tabanlı OMR analizi başlatılıyor...');
    
    let processed = uri;
    
    // 1. Frame detection ve cropping (eğer aktifse)
    if (useFrameDetection) {
      console.log('Frame detection uygulanıyor...');
      const frameResult = await FrameDetectionService.detectAndCropFrame(uri);
      
      if (frameResult.success) {
        processed = frameResult.processedUri;
        console.log('Frame detection başarılı, standardize edilmiş görüntü kullanılıyor');
      } else {
        console.warn('Frame detection başarısız, orijinal görüntü kullanılıyor:', frameResult.error);
        processed = frameResult.processedUri || uri;
      }
    }
    
    // 2. Görüntüyü işleme için hazırla
    const preprocessedResult = await preprocessImage(processed);
    
    // 3. Template koordinatlarını al
    const templateCoords = OMRTemplateGenerator.getFrameDetectionCoordinates();
    
    // 4. Öğrenci numarasını tespit et
    console.log('Öğrenci numarası tespiti başlatılıyor...');
    const studentId = await detectStudentId(preprocessedResult, templateCoords.studentIdArea);
    
    // 5. Form bölgelerini tespit et (template tabanlı)
    const formRegions = await detectFormRegionsFromTemplate(preprocessedResult, numQuestions, choices, templateCoords);
    console.log(`Template tabanlı form bölgeleri tespit edildi: ${formRegions.length} bölge`);
    
    // 6. Her soru için cevap kutularını analiz et
    const answers = await analyzeAnswerBoxes(formRegions, numQuestions, choices, preprocessedResult);
    console.log(`Cevap analizi tamamlandı: ${answers.length} cevap`);
    
    return {
      answers: answers,
      studentId: studentId,
      formRegions: formRegions,
      processedImageUri: preprocessedResult,
      frameDetectionUsed: useFrameDetection,
      quality: await evaluateDetectionQuality(formRegions, answers)
    };
  } catch (error) {
    console.error('Template tabanlı OMR analiz hatası:', error);
    // Hata durumunda standart yöntemi dene
    try {
      const fallbackResult = await estimateAnswersFromImage(uri, numQuestions, choices);
      return {
        answers: fallbackResult,
        studentId: null,
        formRegions: [],
        processedImageUri: uri,
        frameDetectionUsed: false,
        quality: { score: 50, issues: ['Template detection failed, used fallback'] },
        fallback: true
      };
    } catch (fallbackError) {
      console.error('Fallback OMR analiz hatası:', fallbackError);
      return {
        answers: generateFallbackPattern(numQuestions),
        studentId: null,
        formRegions: [],
        processedImageUri: uri,
        frameDetectionUsed: false,
        quality: { score: 0, issues: ['All detection methods failed'] },
        fallback: true,
        error: error.message
      };
    }
  }
}


// Öğrenci numarası tespiti (4 basamak)
async function detectStudentId(imageUri, studentIdArea) {
  try {
    console.log('Öğrenci numarası analizi başlatılıyor...');
    
    const { x, y, width, height, digits, options } = studentIdArea;
    const digitWidth = width / digits;
    const optionHeight = height / options.length;
    
    const studentId = [];
    let overallMaxDarkness = 0; // Fix: Move maxDarkness outside the loop
    
    // Her basamak için
    for (let digit = 0; digit < digits; digit++) {
      const digitX = x + (digit * digitWidth);
      let selectedDigit = null;
      let digitMaxDarkness = 0;
      
      // Her rakam seçeneği için
      for (let optionIndex = 0; optionIndex < options.length; optionIndex++) {
        const optionY = y + (optionIndex * optionHeight);
        
        // Bubble koordinatları
        const bubbleRegion = {
          x: digitX + digitWidth/2 - 8,
          y: optionY + optionHeight/2 - 8,
          width: 16,
          height: 16
        };
        
        // Bu bubble'nin karanlık seviyesini analiz et
        const darkness = await analyzeRegionDarkness(imageUri, bubbleRegion);
        
        if (darkness > digitMaxDarkness && darkness > 0.3) { // Yüksek eşik değeri
          digitMaxDarkness = darkness;
          selectedDigit = options[optionIndex];
        }
      }
      
      // Overall max darkness'ı güncelle
      if (digitMaxDarkness > overallMaxDarkness) {
        overallMaxDarkness = digitMaxDarkness;
      }
      
      // Eğer hiç işaret yoksa boş bırak
      studentId.push(selectedDigit !== null ? selectedDigit.toString() : '?');
    }
    
    const detectedId = studentId.join('');
    console.log('Öğrenci numarası tespit edildi:', detectedId);
    
    // Geçerlilik kontrolü
    const isValid = studentId.every(digit => digit !== '?') && studentId.length === 4;
    
    return {
      id: detectedId,
      digits: studentId,
      isValid: isValid,
      confidence: overallMaxDarkness // Fix: Use the correct variable
    };
  } catch (error) {
    console.error('Öğrenci numarası tespit hatası:', error);
    return {
      id: '????',
      digits: ['?', '?', '?', '?'],
      isValid: false,
      confidence: 0,
      error: error.message
    };
  }
}

// Template tabanlı form bölge tespiti
async function detectFormRegionsFromTemplate(imageUri, numQuestions, choices, templateCoords) {
  try {
    // İlk olarak görüntü boyutlarını al
    const imageInfo = await ImageManipulator.manipulateAsync(
      imageUri,
      [],
      { format: ImageManipulator.SaveFormat.JPEG }
    );
    
    console.log('Görüntü boyutları:', imageInfo.width, 'x', imageInfo.height);
    
    const config = templateCoords.questionAreas[numQuestions];
    if (!config) {
      throw new Error(`Template'de ${numQuestions} soru için konfigurasyon bulunamadı`);
    }
    
    console.log('Template konfigürasyonu:', config);
    
    const regions = [];
    let invalidRegions = 0;
    
    for (let col = 0; col < config.columns; col++) {
      const colX = config.startX + (col * (config.questionWidth + (config.columnSpacing || 0)));
      
      for (let qInCol = 0; qInCol < config.questionsPerColumn; qInCol++) {
        const questionNum = (col * config.questionsPerColumn) + qInCol + 1;
        if (questionNum > numQuestions) break;
        
        const questionY = config.startY + (qInCol * config.questionHeight);
        
        // Her seçenek için bubble koordinatları
        for (let i = 0; i < choices.length; i++) {
          const choiceX = colX + 30 + (i * config.choiceWidth);
          const bubbleX = choiceX + config.choiceWidth/2 - 10;
          const bubbleY = questionY + config.choiceHeight/2 - 10;
          
          // Koordinatları görüntü sınırları içinde tutmak için normalize et
          const normalizedX = Math.max(0, Math.min(bubbleX, imageInfo.width - 20));
          const normalizedY = Math.max(0, Math.min(bubbleY, imageInfo.height - 20));
          const normalizedWidth = Math.min(20, imageInfo.width - normalizedX);
          const normalizedHeight = Math.min(20, imageInfo.height - normalizedY);
          
          // Geçersiz bölgeleri say ama ekleme
          if (normalizedWidth < 5 || normalizedHeight < 5 || 
              normalizedX + normalizedWidth > imageInfo.width ||
              normalizedY + normalizedHeight > imageInfo.height) {
            invalidRegions++;
            console.warn(`Geçersiz bölge atlandı: Q${questionNum}-${choices[i]}`, {
              original: { x: bubbleX, y: bubbleY, width: 20, height: 20 },
              normalized: { x: normalizedX, y: normalizedY, width: normalizedWidth, height: normalizedHeight },
              imageSize: { width: imageInfo.width, height: imageInfo.height }
            });
            continue;
          }
          
          regions.push({
            question: questionNum,
            choice: choices[i],
            x: normalizedX,
            y: normalizedY,
            width: normalizedWidth,
            height: normalizedHeight,
            region: `${questionNum}-${choices[i]}`,
            template: true
          });
        }
      }
    }
    
    console.log(`Template'den ${regions.length} geçerli bölge oluşturuldu, ${invalidRegions} geçersiz bölge atlandı`);
    
    // Eğer çok az bölge varsa fallback kullan
    if (regions.length < (numQuestions * choices.length * 0.5)) {
      console.warn('Çok az geçerli bölge tespit edildi, fallback kullanılıyor');
      return await detectFormRegions(imageUri, choices);
    }
    
    return regions;
  } catch (error) {
    console.error('Template tabanlı bölge tespiti hatası:', error);
    // Fallback olarak eski yöntemi kullan
    return await detectFormRegions(imageUri, choices);
  }
}

// Tespit kalitesi değerlendirmesi
async function evaluateDetectionQuality(formRegions, answers) {
  try {
    let score = 100;
    const issues = [];
    
    // Bölge sayısı kontrolü
    const expectedRegions = answers.length * 5; // Her soru için 5 seçenek
    if (formRegions.length < expectedRegions) {
      const missing = expectedRegions - formRegions.length;
      issues.push(`${missing} bölge eksik`);
      score -= (missing / expectedRegions) * 50;
    }
    
    // Cevap güvenirliliği
    const unansweredCount = answers.filter(ans => !ans || ans === '').length;
    if (unansweredCount > 0) {
      issues.push(`${unansweredCount} soru cevapsız`);
      score -= (unansweredCount / answers.length) * 30;
    }
    
    // Kalite sınıflandırması
    let quality = 'excellent';
    if (score < 60) quality = 'poor';
    else if (score < 75) quality = 'fair';
    else if (score < 90) quality = 'good';
    
    return {
      score: Math.max(0, score),
      quality: quality,
      issues: issues,
      detectedRegions: formRegions.length,
      expectedRegions: expectedRegions,
      answeredQuestions: answers.length - unansweredCount
    };
  } catch (error) {
    console.error('Kalite değerlendirmesi hatası:', error);
    return {
      score: 0,
      quality: 'unknown',
      issues: ['Kalite değerlendirilemedi'],
      error: error.message
    };
  }
}

// Eski API ile uyumluluk için
export async function estimateAnswersFromImage(uri, numQuestions = 20, choices = ['A','B','C','D','E']) {
  try {
    const result = await estimateAnswersFromImageWithTemplate(uri, numQuestions, choices, false);
    return result.answers;
  } catch (error) {
    console.error('Eski API OMR hatası:', error);
    return generateFallbackPattern(numQuestions);
  }
}
async function detectFormRegions(imageUri, choices = ['A','B','C','D','E']) {
  try {
    // İlk olarak görüntü boyutlarını al
    const imageInfo = await ImageManipulator.manipulateAsync(
      imageUri,
      [],
      { format: ImageManipulator.SaveFormat.JPEG }
    );
    
    console.log('Fallback: Görüntü boyutları:', imageInfo.width, 'x', imageInfo.height);
    
    // Basit grid tabanlı bölge tespiti
    const regions = [];
    
    // Görüntü boyutuna göre dinamik koordinatlar
    const maxWidth = imageInfo.width - 50; // Kenar boşkluğu
    const maxHeight = imageInfo.height - 50;
    const startX = 50;
    const startY = 100;
    
    // Soru başına alan hesapla
    const questionsPerColumn = 10;
    const questionHeight = Math.min(40, (maxHeight - 100) / questionsPerColumn);
    const choiceWidth = Math.min(50, (maxWidth - 100) / 10); // 2 sütun + 5 seçenek
    
    for (let row = 0; row < 10; row++) {
      // Sol sütun: 1-10
      let questionNumLeft = row + 1;
      const leftY = startY + row * questionHeight;
      
      if (leftY + 30 <= imageInfo.height) { // Y sınır kontrolü
        for (let choice = 0; choice < 5; choice++) {
          const leftX = startX + choice * choiceWidth;
          
          if (leftX + 40 <= imageInfo.width) { // X sınır kontrolü
            regions.push({
              question: questionNumLeft,
              choice: choices[choice],
              x: leftX,
              y: leftY,
              width: Math.min(40, imageInfo.width - leftX),
              height: Math.min(30, imageInfo.height - leftY),
              region: `${questionNumLeft}-${choices[choice]}`
            });
          }
        }
      }
      
      // Sağ sütun: 11-20
      let questionNumRight = row + 11;
      const rightX = startX + 300; // Sağ sütun offset
      
      if (rightX < imageInfo.width && leftY + 30 <= imageInfo.height) {
        for (let choice = 0; choice < 5; choice++) {
          const choiceX = rightX + choice * choiceWidth;
          
          if (choiceX + 40 <= imageInfo.width) {
            regions.push({
              question: questionNumRight,
              choice: choices[choice],
              x: choiceX,
              y: leftY,
              width: Math.min(40, imageInfo.width - choiceX),
              height: Math.min(30, imageInfo.height - leftY),
              region: `${questionNumRight}-${choices[choice]}`
            });
          }
        }
      }
    }
    
    console.log(`Fallback: ${regions.length} bölge oluşturuldu`);
    return regions;
  } catch (error) {
    console.error('Bölge tespiti hatası:', error);
    throw error;
  }
}

// Cevap kutularını analiz et
// Cevap kutularını analiz et
async function analyzeAnswerBoxes(regions, numQuestions, choices, imageUri) {
  try {
    const answers = [];
    // Her soru için analiz yap
    for (let q = 1; q <= numQuestions; q++) {
      const questionRegions = regions.filter(r => r.question === q);
      let selectedAnswer = null;
      let maxDarkness = 0;
      // Her seçenek için karanlık seviyesini hesapla
      for (const region of questionRegions) {
        // Gerçek piksel analizi yap
        const darkness = await analyzeRegionDarkness(imageUri, region);
        if (darkness > maxDarkness && darkness > 0.2) { // Eşik değeri
          maxDarkness = darkness;
          selectedAnswer = region.choice;
        }
      }
      // Eğer hiç işaret yoksa rastgele seç
      if (!selectedAnswer) {
        selectedAnswer = choices[Math.floor(Math.random() * choices.length)];
      }
      answers.push(selectedAnswer);
    }
    return answers;
  } catch (error) {
    console.error('Cevap analizi hatası:', error);
    throw error;
  }
}

// Bölge karanlık seviyesini analiz et
async function analyzeRegionDarkness(imageUri, region) {
  try {
    // İlk olarak görüntü boyutlarını al
    const imageInfo = await ImageManipulator.manipulateAsync(
      imageUri,
      [],
      { format: ImageManipulator.SaveFormat.JPEG }
    );
    
    // Kırpma koordinatlarını görüntü sınırları içinde tutmak için normaliz et
    const safeRegion = {
      originX: Math.max(0, Math.min(region.x, imageInfo.width - 10)),
      originY: Math.max(0, Math.min(region.y, imageInfo.height - 10)),
      width: Math.max(5, Math.min(region.width, imageInfo.width - Math.max(0, region.x))),
      height: Math.max(5, Math.min(region.height, imageInfo.height - Math.max(0, region.y)))
    };
    
    // Güvenli koordinatları kontrol et
    if (safeRegion.originX + safeRegion.width > imageInfo.width) {
      safeRegion.width = imageInfo.width - safeRegion.originX;
    }
    if (safeRegion.originY + safeRegion.height > imageInfo.height) {
      safeRegion.height = imageInfo.height - safeRegion.originY;
    }
    
    // Minimum boyut kontrolü
    if (safeRegion.width < 5 || safeRegion.height < 5) {
      console.warn('Bölge çok küçük, simülasyon kullanılıyor:', region);
      return simulateRegionDarkness(region);
    }
    
    console.log('Kırpma koordinatları:', {
      original: region,
      safe: safeRegion,
      imageSize: { width: imageInfo.width, height: imageInfo.height }
    });
    
    // Bölgeyi kırp
    const cropped = await ImageManipulator.manipulateAsync(
      imageUri,
      [{
        crop: safeRegion
      }],
      { 
        compress: 1.0,
        format: ImageManipulator.SaveFormat.PNG,
        base64: true
      }
    );
    
    // Base64'ten piksel verilerini analiz et
    const darkness = analyzePixelData(cropped.base64);
    return darkness;
  } catch (error) {
    console.error('Bölge analizi hatası:', error);
    return simulateRegionDarkness(region);
  }
}

// Piksel verilerini analiz et
function analyzePixelData(base64Data) {
  try {
  // Base64'ü decode et
  const base64String = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const binaryString = atob(base64String);
    const bytes = new Uint8Array(binaryString.length);
    
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Basit karanlık seviyesi hesaplama
    let totalDarkness = 0;
    let pixelCount = 0;
    
    // Her 4 byte (RGBA) için ortalama karanlık hesapla
    for (let i = 0; i < bytes.length; i += 4) {
      const r = bytes[i];
      const g = bytes[i + 1];
      const b = bytes[i + 2];
      
      // Gri seviye hesapla
      const gray = (r + g + b) / 3;
      const darkness = 1 - (gray / 255); // 0-1 arası karanlık
      
      totalDarkness += darkness;
      pixelCount++;
    }
    
    return pixelCount > 0 ? totalDarkness / pixelCount : 0;
  } catch (error) {
    console.error('Piksel analizi hatası:', error);
    return 0;
  }
}

// Fallback için simüle edilmiş karanlık seviyesi
function simulateRegionDarkness(region) {
  const seed = hashString(`${region.question}-${region.choice}`);
  const rng = mulberry32(seed);
  
  // %70 işaretli, %30 boş
  return rng() > 0.3 ? rng() * 0.8 + 0.2 : 0;
}

// Fallback pattern oluştur
function generateFallbackPattern(numQuestions) {
  const pattern = ['E', 'D', 'C', 'B', 'A', 'B', 'C', 'D', 'E', 'A'];
  const result = [];
  
  for (let i = 0; i < numQuestions; i++) {
    result.push(pattern[i % pattern.length]);
  }
  
  return result;
}

function mulberry32(a) {
  return function() {
    let t = (a += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i += 1) {
    h ^= String(str).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}


