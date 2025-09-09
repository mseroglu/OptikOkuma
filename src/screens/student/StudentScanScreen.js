import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Button, Image, Alert, Platform, Linking, ScrollView, TouchableOpacity, DeviceEventEmitter } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect } from '@react-navigation/native';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { insertStudentScan, getAnswerKeyByExamName } from '../../services/db';
import { estimateAnswersFromImageWithTemplate } from '../../services/omr';
import styles from './styles';

export default function StudentScanScreen({ route, navigation }) {
  const { examName } = route.params || {};
  const [studentId, setStudentId] = useState('');
  const [answersText, setAnswersText] = useState('');
  const [capturedUri, setCapturedUri] = useState(null);
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState('off');
  const [showOverlay, setShowOverlay] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [detectedStudentId, setDetectedStudentId] = useState(null);
  const [useFrameDetection, setUseFrameDetection] = useState(true);
  const [cameraInitializing, setCameraInitializing] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState('checking');
  const [cameraError, setCameraError] = useState(null);
  const [forceRefresh, setForceRefresh] = useState(0);

  // Debug camera states
  const logCameraState = () => {
    console.log('=== KAMERA DURUM RAPORU ===');
    console.log('🔍 Permission:', permission);
    console.log('📊 Permission Status:', permissionStatus);
    console.log('⚡ Camera Ready:', cameraReady);
    console.log('🔄 Camera Initializing:', cameraInitializing);
    console.log('❌ Camera Error:', cameraError);
    console.log('📱 Platform:', Platform.OS);
    console.log('🔢 Force Refresh:', forceRefresh);
    console.log('===========================');
  };

  useEffect(() => {
    const initializeCamera = async () => {
      try {
        console.log('=== KAMERA BAŞLATMA SÜRECİ BAŞLADI ===');
        setCameraInitializing(true);
        setPermissionStatus('checking');
        setCameraError(null);
        
        if (!permission) {
          console.log('🔄 İlk kamera izni isteği başlatılıyor...');
          setPermissionStatus('requesting');
          const result = await requestPermission();
          console.log('📋 İzin isteği sonucu:', result);
          
          if (result.granted) {
            console.log('✅ Kamera izni verildi!');
            setPermissionStatus('granted');
            setCameraReady(false);
          } else {
            console.log('❌ Kamera izni reddedildi!');
            setPermissionStatus('denied');
          }
        } else if (permission.granted) {
          console.log('✅ Kamera izni zaten mevcut');
          setPermissionStatus('granted');
          setCameraReady(false);
        } else {
          console.log('❌ Kamera izni mevcut değil');
          setPermissionStatus('denied');
        }
        
        setCameraInitializing(false);
        console.log('=== KAMERA BAŞLATMA SÜRECİ TAMAMLANDI ===');
      } catch (error) {
        console.error('❌ Kamera izni hatası:', error);
        setCameraError(error.message);
        setPermissionStatus('error');
        setCameraInitializing(false);
      }
    };
    
    initializeCamera();
  }, [permission, requestPermission, forceRefresh]);

  // Handle screen focus events
  useFocusEffect(
    React.useCallback(() => {
      console.log('🎯 Screen focused');
      
      return () => {
        console.log('🔚 Screen unfocused');
      };
    }, [])
  );

  const requestCameraPermission = async () => {
    try {
      console.log('🔄 Manuel kamera izni isteği başlatılıyor...');
      setPermissionStatus('requesting');
      setCameraError(null);
      const result = await requestPermission();
      console.log('📋 Manuel izin isteği sonucu:', result);
      
      if (result.granted) {
        console.log('✅ Manuel kamera izni verildi!');
        setPermissionStatus('granted');
        setCameraReady(false);
      } else {
        console.log('❌ Manuel kamera izni reddedildi!');
        setPermissionStatus('denied');
        setCameraError('Kamera izni reddedildi');
        Alert.alert(
          'Kamera İzni Gerekli',
          'Bu uygulama optik form okumak için kameraya erişim gerektirir. Lütfen ayarlardan izin verin.',
          [
            { text: 'İptal', style: 'cancel' },
            { text: 'Ayarlara Git', onPress: () => {
              if (Platform.OS === 'android') {
                Linking.openSettings();
              }
            }}
          ]
        );
      }
    } catch (error) {
      console.error('❌ Manuel kamera izni hatası:', error);
      setCameraError(error.message);
      setPermissionStatus('error');
      Alert.alert(
        'Hata',
        'Kamera izni istenirken bir hata oluştu: ' + error.message,
        [{ text: 'Tamam' }]
      );
    }
  };

  const takePhoto = async () => {
    console.log('📸 Fotoğraf çekme fonksiyonu çağrıldı');
    console.log('Camera ref current:', !!cameraRef.current);
    console.log('Permission granted:', permission?.granted);
    console.log('Camera ready:', cameraReady);
    
    if (!cameraRef.current) {
      console.log('❌ Kamera ref boş');
      Alert.alert('Hata', 'Kamera hazır değil. Lütfen bekleyin ve tekrar deneyin.');
      return;
    }
    
    if (!permission?.granted) {
      console.log('❌ Kamera izni yok');
      Alert.alert('Hata', 'Kamera izni yok. Lütfen ayarlardan izin verin.');
      await requestCameraPermission();
      return;
    }
    
    if (!cameraReady) {
      console.log('❌ Kamera henüz hazır değil');
      Alert.alert('Hata', 'Kamera henüz hazırlanmadı. Lütfen bekleyin ve tekrar deneyin.');
      return;
    }
    
    try {
      console.log('📸 Fotoğraf çekiliyor, flash durumu:', flash);
      
      // Improved photo capture with better error handling
      const photo = await cameraRef.current.takePictureAsync({ 
        quality: 0.9, 
        skipProcessing: false,
        flash: flash,
        exif: false,
        base64: false,
        imageType: 'jpg'
      });
      
      if (!photo || !photo.uri) {
        throw new Error('Fotoğraf çekilemedi - geçersiz fotoğraf verisi');
      }
      
      console.log('✅ Fotoğraf başarıyla çekildi:', photo.uri);
      
      // Verify the image file exists before processing
      try {
        const fileInfo = await FileSystem.getInfoAsync(photo.uri);
        if (!fileInfo.exists) {
          throw new Error('Çekilen fotoğraf dosyası bulunamadı');
        }
        console.log('✅ Fotoğraf dosyası doğrulandı:', fileInfo.size, 'bytes');
      } catch (fileError) {
        console.warn('⚠️ Dosya doğrulama hatası:', fileError);
        // Continue with processing even if file check fails
      }
      
      // Görüntüyü yeniden boyutlandır ve sıkıştır
      const manipulated = await ImageManipulator.manipulateAsync(
        photo.uri, 
        [{ resize: { width: 1000 } }], 
        { 
          compress: 0.8, 
          format: ImageManipulator.SaveFormat.JPEG 
        }
      );
      
      if (!manipulated || !manipulated.uri) {
        throw new Error('Görüntü işleme başarısız');
      }
      
      setCapturedUri(manipulated.uri);
      console.log('✅ Görüntü işleme tamamlandı:', manipulated.uri);
      
      // Fotoğraf çekildiğinde overlay'i göster
      setShowOverlay(true);
      
    } catch (e) {
      console.error('❌ Fotoğraf çekme hatası:', e);
      let errorMessage = 'Bilinmeyen kamera hatası';
      
      if (e.message.includes('Permission')) {
        errorMessage = 'Kamera izni gerekli. Lütfen ayarlardan izin verin.';
      } else if (e.message.includes('Failed to capture')) {
        errorMessage = 'Fotoğraf çekilemedi. Kamerayı yeniden başlatmayı deneyin.';
      } else if (e.message.includes('Camera')) {
        errorMessage = 'Kamera bağlantı hatası. Uygulamayı yeniden başlatın.';
      } else if (e.message.includes('takePictureAsync')) {
        errorMessage = 'Kamera fotoğraf çekme hatası. Lütfen tekrar deneyin.';
      } else {
        errorMessage = e.message || 'Fotoğraf çekme sırasında hata oluştu';
      }
      
      Alert.alert('Kamera Hatası', errorMessage, [
        { text: 'Tamam' }
      ]);
    }
  };

  const save = async () => {
    if (!studentId) {
      Alert.alert('Hata', 'Öğrenci numarası gerekli');
      return;
    }
    const arr = answersText
      .split(/\s+|,|;/)
      .map(s => s.trim().toUpperCase())
      .filter(Boolean);
    if (!arr.length) {
      Alert.alert('Hata', 'Cevaplar girin (ör: A B C D ...)');
      return;
    }
    await insertStudentScan(studentId, examName || 'Sınav', arr, capturedUri);
    Alert.alert('Kaydedildi', 'Öğrenci formu kaydedildi');
    navigation.navigate('ResultsTab', { screen: 'ResultsList', params: { examName } });
  };

  const autoFromPhoto = async () => {
    if (!capturedUri) {
      Alert.alert('Uyarı', 'Önce fotoğraf çekin');
      return;
    }
    
    try {
      Alert.alert('İşleniyor', 'Fotoğraf analiz ediliyor...', [], { cancelable: false });
      
      const key = examName ? await getAnswerKeyByExamName(examName) : null;
      const numQ = key ? key.num_questions : 20;
      
      console.log(`Template tabanlı OMR başlatılıyor: ${numQ} soru için`);
      
      // Yeni template tabanlı OMR yöntemini kullan
      const result = await estimateAnswersFromImageWithTemplate(capturedUri, numQ, ['A', 'B', 'C', 'D', 'E'], useFrameDetection);
      
      if (result && result.answers && result.answers.length > 0) {
        setAnswersText(result.answers.join(' '));
        
        // Öğrenci numarasını otomatik doldur
        if (result.studentId && result.studentId.isValid) {
          setStudentId(result.studentId.id);
          setDetectedStudentId(result.studentId);
        }
        
        // Cevap dağılımını hesapla
        const distribution = {
          A: result.answers.filter(g => g === 'A').length,
          B: result.answers.filter(g => g === 'B').length,
          C: result.answers.filter(g => g === 'C').length,
          D: result.answers.filter(g => g === 'D').length,
          E: result.answers.filter(g => g === 'E').length
        };
        
        const distributionText = Object.entries(distribution)
          .map(([key, count]) => `${key}: ${count}`)
          .join(', ');
        
        // Başarı oranını hesapla (referans anahtarı varsa)
        let successInfo = '';
        if (key) {
          const referenceKey = JSON.parse(key.key_json);
          const correctCount = result.answers.filter((answer, index) => 
            index < referenceKey.length && answer === referenceKey[index]
          ).length;
          const successRate = Math.round((correctCount / Math.min(result.answers.length, referenceKey.length)) * 100);
          successInfo = `\n\nTahmini Başarı: ${successRate}% (${correctCount}/${Math.min(result.answers.length, referenceKey.length)})`;
        }
        
        // Öğrenci numarası bilgisi
        let studentIdInfo = '';
        if (result.studentId) {
          if (result.studentId.isValid) {
            studentIdInfo = `\n\nÖğrenci No: ${result.studentId.id} ✓`;
          } else {
            studentIdInfo = `\n\nÖğrenci No: ${result.studentId.id} (belirsiz)`;
          }
        }
        
        // Kalite bilgisi
        const qualityInfo = result.quality ? `\n\nTespit Kalitesi: ${result.quality.quality} (${Math.round(result.quality.score)}%)` : '';
        
        Alert.alert(
          'Başarılı!', 
          `${numQ} soru için tahmin edilen cevaplar:\n\n${result.answers.join(' ')}\n\nDağılım: ${distributionText}${studentIdInfo}${successInfo}${qualityInfo}\n\n${useFrameDetection ? 'Frame detection kullanıldı' : 'Basit analiz kullanıldı'}`
        );
      } else {
        Alert.alert('Hata', 'Cevaplar tahmin edilemedi');
      }
    } catch (error) {
      console.error('Auto from photo error:', error);
      Alert.alert('Hata', 'Fotoğraf analizi sırasında hata oluştu: ' + error.message);
    }
  };

  const openReview = async () => {
    const key = examName ? await getAnswerKeyByExamName(examName) : null;
    const numQ = key ? key.num_questions : 20;
    const initial = answersText
      ? answersText.split(/\s+|,|;/).map(s => s.trim().toUpperCase()).filter(Boolean)
      : [];
    
    // Form bölgelerini tespit et (basit grid)
    const formRegions = [];
    const choices = ['A', 'B', 'C', 'D', 'E'];
    
    for (let row = 0; row < 10; row++) {
      // Sol sütun: 1-10
      let questionNumLeft = row + 1;
      for (let choice = 0; choice < 5; choice++) {
        formRegions.push({
          question: questionNumLeft,
          choice: choices[choice],
          x: 100 + choice * 50,
          y: 150 + row * 40,
          width: 40,
          height: 30,
          region: `${questionNumLeft}-${choices[choice]}`
        });
      }
      // Sağ sütun: 11-20
      if (row + 11 <= numQ) {
        let questionNumRight = row + 11;
        for (let choice = 0; choice < 5; choice++) {
          formRegions.push({
            question: questionNumRight,
            choice: choices[choice],
            x: 400 + choice * 50,
            y: 150 + row * 40,
            width: 40,
            height: 30,
            region: `${questionNumRight}-${choices[choice]}`
          });
        }
      }
    }
    
    navigation.navigate('OmrReview', {
      imageUri: capturedUri,
      numQuestions: numQ,
      initialAnswers: initial,
      formRegions: formRegions,
      onDone: (arr) => {
        setAnswersText(arr.join(' '));
      }
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.title}>Öğrenci Okuma ({examName || 'Sınav'})</Text>
      <TextInput placeholder="Öğrenci No" style={styles.input} value={studentId} onChangeText={setStudentId} />
      
      {/* Tespit edilen öğrenci numarası */}
      {detectedStudentId && (
        <View style={styles.detectedIdContainer}>
          <Text style={styles.detectedIdLabel}>
            Tespit edilen: {detectedStudentId.id} 
            {detectedStudentId.isValid ? ' ✓' : ' (belirsiz)'}
          </Text>
        </View>
      )}

      {permission?.granted ? (
        <View style={{ height: 240, borderRadius: 12, overflow: 'hidden', marginBottom: 12, position: 'relative' }}>
          <CameraView 
            key={`camera-${forceRefresh}`}
            ref={cameraRef} 
            style={{ flex: 1 }} 
            enableZoomGesture={false}
            flash={flash}
            mode="picture"
            facing="back"
            mirror={false}
            onCameraReady={() => {
              console.log('✅ CameraView onCameraReady triggered!');
              setCameraReady(true);
              setCameraInitializing(false); // Set to false when camera is ready
              setCameraError(null);
              console.log('✅ Camera ready and initialization complete');
            }}
            onMountError={(error) => {
              console.error('❌ CameraView onMountError tetiklendi:', error);
              setCameraReady(false);
              setCameraInitializing(false); // Stop initializing on error
              setCameraError(error.message || 'Kamera mount hatası');
              
              Alert.alert('Kamera Hatası', 
                `Kamera başlatılamadı:\n\n${error.message}\n\nLütfen uygulamayı yeniden başlatmayı deneyin.`, 
                [{ text: 'Tamam' }]
              );
            }}
          />
          {!cameraReady && (
            <View style={styles.cameraLoadingOverlay}>
              <Text style={styles.cameraLoadingText}>📷 Kamera Başlatılıyor...</Text>
            </View>
          )}
          {showOverlay && (
            <View style={styles.overlay}>
              <Text style={styles.overlayText}>OMR Bölgeleri Tespit Edildi</Text>
              <View style={styles.gridOverlay}>
                {/* Grid overlay for OMR regions */}
                {Array.from({ length: 20 }, (_, i) => (
                  <View key={i} style={[styles.questionBox, { 
                    left: (i % 2) * 150 + 20, 
                    top: Math.floor(i / 2) * 20 + 30 
                  }]}>
                    <Text style={styles.questionNumber}>{i + 1}</Text>
                    {['A', 'B', 'C', 'D', 'E'].map((choice, j) => (
                      <View key={choice} style={[styles.choiceBox, { left: j * 25 }]} />
                    ))}
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      ) : permissionStatus === 'checking' || cameraInitializing ? (
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>🔍 Kamera izinleri kontrol ediliyor...</Text>
        </View>
      ) : permissionStatus === 'requesting' ? (
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>📋 Kamera izni isteniyor...</Text>
        </View>
      ) : permissionStatus === 'denied' ? (
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>❌ Kamera izni gerekli</Text>
          <Button title="Kamera İzni Ver" onPress={requestCameraPermission} />
        </View>
      ) : permissionStatus === 'error' ? (
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>⚠️ Kamera hatası oluştu</Text>
          <Button title="Tekrar Dene" onPress={() => {
            setCameraInitializing(true);
            setPermissionStatus('checking');
            requestCameraPermission();
          }} />
        </View>
      ) : (
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>📷 Kamera hazırlanıyor...</Text>
          <Button title="Kamera İzni Ver" onPress={requestCameraPermission} />
        </View>
      )}
      <Button title={`📸 Fotoğraf Çek (Flash: ${flash === 'on' ? 'Açık' : 'Kapalı'})`} onPress={takePhoto} />
      <View style={{ height: 8 }} />
      <Button 
        title={flash === 'off' ? '🔦 Flash Aç' : '🔦 Flash Kapat'} 
        onPress={() => {
          const newFlash = flash === 'off' ? 'on' : 'off';
          setFlash(newFlash);
          console.log('Flash durumu değişti:', newFlash);
        }} 
      />
      <View style={{ height: 8 }} />
      <Button title="Fotoğraftan Tahmin Et" onPress={autoFromPhoto} />
      <View style={{ height: 8 }} />
      <Button 
        title={showOverlay ? "Overlay Gizle" : "Overlay Göster"} 
        onPress={() => setShowOverlay(!showOverlay)} 
      />
      <View style={{ height: 8 }} />
      <Button 
        title={useFrameDetection ? "🔍 Frame Detection: Aktif" : "🔍 Frame Detection: Pasif"} 
        onPress={() => setUseFrameDetection(!useFrameDetection)}
        color={useFrameDetection ? "#22c55e" : "#6b7280"}
      />
      {capturedUri && <Image source={{ uri: capturedUri }} style={{ height: 160, marginVertical: 12, borderRadius: 8 }} />}

      <Text style={{ marginBottom: 6 }}>Cevaplar (manüel): ör. A B C D E ...</Text>
      <TextInput
        placeholder="A B C D ..."
        style={[styles.input, { height: 80 }]}
        multiline
        value={answersText}
        onChangeText={setAnswersText}
      />
      <Button title="Kaydet" onPress={save} />
      <View style={{ height: 8 }} />
      <Button title="İncele (Izgara)" onPress={openReview} />
    </ScrollView>
  );
}


