import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, FlatList, Button, Share, ScrollView } from 'react-native';
import { listAnswerKeys, listStudentScansByExam, compareAnswers } from '../../services/db';
import styles from './styles';

export default function ResultsDetailScreen({ route }) {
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

  const csv = useMemo(() => {
    if (!keyItem) return '';
    const header = ['student_id', 'wrong_count', 'wrong_questions'];
    const rows = scans.map((st) => {
      const wrong = compareAnswers(JSON.parse(keyItem.key_json), JSON.parse(st.answers_json));
      return [st.student_id, String(wrong.length), wrong.map(i => i + 1).join('|')];
    });
    return [header.join(','), ...rows.map(r => r.join(','))].join('\n');
  }, [keyItem, scans]);

  const exportCsv = async () => {
    if (!csv) return;
    await Share.share({ message: csv });
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={scans}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={() => (
          <View style={styles.header}>
            <Text style={styles.title}>Detaylı Sonuçlar ({examName || (keyItem ? keyItem.exam_name : '')})</Text>
            <Button title="CSV Paylaş" onPress={exportCsv} />
          </View>
        )}
        renderItem={({ item }) => {
          const wrong = compareAnswers(JSON.parse(keyItem?.key_json || '[]'), JSON.parse(item.answers_json));
          return (
            <View style={styles.rowWithFlex}>
              <Text style={{ flex: 1 }}>{item.student_id}</Text>
              <Text>Yanlış: {wrong.length} ({wrong.map(i => i + 1).join(', ')})</Text>
            </View>
          );
        }}
        contentContainerStyle={styles.listContainerHorizontal}
      />
    </View>
  );
}


