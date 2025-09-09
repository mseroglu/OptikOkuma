import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Button, ScrollView } from 'react-native';
import { listAnswerKeys, listStudentScansByExam, compareAnswers } from '../../services/db';
import styles from './styles';

export default function ResultsScreen({ route, navigation }) {
  const { examName } = route.params || {};
  const [keyItem, setKeyItem] = useState(null);
  const [scans, setScans] = useState([]);

  useEffect(() => {
    const run = async () => {
      const keys = await listAnswerKeys();
      const key = keys.find(k => k.exam_name === (examName || k.exam_name));
      setKeyItem(key || null);
      const s = await listStudentScansByExam(examName || (key ? key.exam_name : 'Sınav'));
      setScans(s);
    };
    run();
  }, [examName]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sonuçlar ({examName || (keyItem ? keyItem.exam_name : '')})</Text>
        <Button title="Detaylı Görünüm" onPress={() => keyItem && navigation.navigate('ResultsDetail', { examName: keyItem.exam_name })} />
      </View>
      {!keyItem ? (
        <View style={styles.noDataContainer}>
          <Text>Önce cevap anahtarı oluşturun.</Text>
        </View>
      ) : (
        <FlatList
          data={scans}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => {
            const wrong = compareAnswers(JSON.parse(keyItem.key_json), JSON.parse(item.answers_json));
            return (
              <View style={styles.row}>
                <Text style={{ flex: 1 }}>
                  {item.student_id} - Yanlış: {wrong.length}
                </Text>
                <Text style={{ color: wrong.length ? 'red' : 'green' }}>
                  {wrong.length ? `Yanlış Sorular: ${wrong.map(i => i + 1).join(', ')}` : 'Tüm doğru'}
                </Text>
              </View>
            );
          }}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </View>
  );
}


