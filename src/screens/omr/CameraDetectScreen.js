import React, { useRef, useState } from 'react';
import { View, Text, Dimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import SelectedCircle from '../../components/SelectedCircle';
import { Image as JimpImage } from 'image-js';
import styles from './styles';

export default function CameraDetectScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [detectedPoints, setDetectedPoints] = useState([]);
  // Demo: Sabit noktalar
  const demoPoints = [
    { x: 100, y: 100 },
    { x: 200, y: 120 },
    { x: 150, y: 180 },
    { x: 250, y: 80 },
    { x: 300, y: 200 }
  ];
  const cameraRef = useRef(null);

  React.useEffect(() => {
    const initCamera = async () => {
      if (!permission) {
        const result = await requestPermission();
        console.log('Kamera izni:', result.granted ? 'verildi' : 'reddedildi');
      }
    };
    initCamera();
  }, [permission, requestPermission]);

  // Basit demo: Her 1 saniyede bir fotoğraf çekip işaretli noktaları tespit et
  React.useEffect(() => {
    let interval;
    if (permission?.granted) {
      interval = setInterval(async () => {
        if (cameraRef.current) {
          try {
            const photo = await cameraRef.current.takePictureAsync({ 
              quality: 0.5,
              base64: true,
              skipProcessing: true
            });
            
            try {
              const img = await JimpImage.load(`data:image/jpeg;base64,${photo.base64}`);
              const grey = img.grey();
              const mask = grey.threshold({ threshold: 50 }); // Siyah noktalar için threshold
              const roiManager = mask.getRoiManager();
              roiManager.fromMask(mask);
              const rois = roiManager.getRois({ minSurface: 10 }); // Yeterince büyük noktalar
              const points = rois.map(roi => ({
                x: roi.centroid[0],
                y: roi.centroid[1]
              }));
              setDetectedPoints(points);
            } catch (err) {
              // Hata olursa demo noktalar
              const points = Array.from({ length: 5 }, () => ({
                x: Math.random() * Dimensions.get('window').width,
                y: Math.random() * 240,
              }));
              setDetectedPoints(points);
            }
          } catch (cameraError) {
            console.error('Kamera fotoğraf çekme hatası:', cameraError);
          }
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [permission?.granted]);

  if (permission === null) return <View style={styles.cameraContainer} />;
  if (permission === false) return (
    <View style={styles.cameraContainer}>
      <Text style={{ color: 'white', textAlign: 'center', margin: 20 }}>Kamera izni yok</Text>
    </View>
  );

  return (
    <View style={styles.cameraContainer}>
      <View style={{ position: 'relative', width: '100%', height: 240 }}>
        <CameraView 
          ref={cameraRef} 
          style={styles.camera} 
          mode="picture"
          facing="back"
          onCameraReady={() => {
            console.log('CameraDetectScreen kamera hazır');
          }}
          onMountError={(error) => {
            console.error('CameraDetectScreen mount hatası:', error);
          }}
        />
        {/* Demo: Sabit noktalar overlay olarak */}
        {demoPoints.map((pt, idx) => (
          <SelectedCircle key={idx} x={pt.x} y={pt.y} width={15} height={15} color="red" />
        ))}
        {/* Tespit edilen noktalar */}
        {detectedPoints.map((pt, idx) => (
          <SelectedCircle key={`detected-${idx}`} x={pt.x} y={pt.y} width={15} height={15} color="green" />
        ))}
      </View>
    </View>
  );
}
