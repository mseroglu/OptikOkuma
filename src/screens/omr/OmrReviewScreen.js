import React, { useMemo, useState } from 'react';
import SelectedCircle from '../../components/SelectedCircle';
import { View, Text, Image, Pressable, Button, ScrollView } from 'react-native';
import styles from './styles';

// Basit ızgara: Her soru için A-E seçenek butonları; kullanıcı dokunarak seçer.
export default function OmrReviewScreen({ route, navigation }) {
  // Seçili kutuların overlay koordinatları
  // Cevap anahtarı ile eşleşen ve eşleşmeyen kutuların overlay koordinatları
  // Sadece tespit edilen alanlar (formRegions) fotoğraf üzerinde yeşil halka ile gösterilecek
  const formRegions = route.params?.formRegions || [];
  const overlayRegions = useMemo(() => {
    return formRegions.map(region => ({
      x: region.x,
      y: region.y,
      width: region.width,
      height: region.height,
      color: 'green'
    }));
  }, [formRegions]);
  const { imageUri, numQuestions = 20, choices = ['A','B','C','D','E'], initialAnswers = [], onDone } = route.params || {};
  const [answers, setAnswers] = useState(() => {
    const arr = new Array(numQuestions).fill('');
    initialAnswers.forEach((val, idx) => { if (idx < arr.length) arr[idx] = val; });
    return arr;
  });

  // Her satırda iki soru olacak şekilde grid oluştur
  // Her satırda iki soru olacak şekilde gridRows: [[0, 10], [1, 11], ..., [9, 19]]
  const gridRows = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 10; i++) {
      arr.push(i);
    }
    return arr;
  }, [answers]);

  const save = () => {
    if (typeof onDone === 'function') {
      onDone(answers);
    }
    navigation.goBack();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={{ position: 'relative', width: '100%', height: 240 }}>
        {!!imageUri && (
          <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="contain" />
        )}
        {overlayRegions.map((region, idx) => (
          <SelectedCircle key={idx} {...region} />
        ))}
      </View>
      <Text style={styles.title}>İşaretleri Gözden Geçir</Text>
      {gridRows.map((i) => (
        <View key={i} style={styles.row}>
          {/* Sol sütun: 1-10 */}
          <View style={{ flex: 1 }}>
            <Text style={styles.qnum}>{i + 1}.</Text>
            <View style={styles.choicesWrap}>
              {choices.map((c) => {
                const active = answers[i] === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => {
                      const up = [...answers];
                      up[i] = up[i] === c ? '' : c;
                      setAnswers(up);
                    }}
                    style={[styles.choice, active && styles.choiceActive]}
                  >
                    <Text style={active ? styles.choiceTextActive : styles.choiceText}>{c}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {/* Sağ sütun: 11-20 */}
          {(i + 10) < answers.length && (
            <View style={{ flex: 1 }}>
              <Text style={styles.qnum}>{i + 11}.</Text>
              <View style={styles.choicesWrap}>
                {choices.map((c) => {
                  const active = answers[i + 10] === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => {
                        const up = [...answers];
                        up[i + 10] = up[i + 10] === c ? '' : c;
                        setAnswers(up);
                      }}
                      style={[styles.choice, active && styles.choiceActive]}
                    >
                      <Text style={active ? styles.choiceTextActive : styles.choiceText}>{c}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      ))}
      <Button title="Kaydet" onPress={save} />
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}


