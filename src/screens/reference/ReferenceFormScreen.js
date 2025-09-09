import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Button, FlatList, Alert, Pressable, ScrollView } from 'react-native';
import { insertAnswerKey, listAnswerKeys } from '../../services/db';
import styles from './styles';

export default function ReferenceFormScreen({ navigation }) {
  const [examName, setExamName] = useState('');
  const [numQuestions, setNumQuestions] = useState('20');
  const [keyArray, setKeyArray] = useState([]);
  const [keys, setKeys] = useState([]);

  useEffect(() => {
    refresh();
  }, []);

  const refresh = async () => {
    const data = await listAnswerKeys();
    setKeys(data);
  };

  const generate = () => {
    const n = parseInt(numQuestions || '0', 10);
    if (!n || n <= 0) {
      Alert.alert('Hata', 'Soru sayısı geçersiz');
      return;
    }
    setKeyArray(new Array(n).fill(''));
  };

  const save = async () => {
    if (!examName.trim()) {
      Alert.alert('Hata', 'Sınav adı gerekli');
      return;
    }
    if (!keyArray.length || keyArray.some(k => !k)) {
      Alert.alert('Hata', 'Tüm cevapları doldurun');
      return;
    }
    try {
      await insertAnswerKey(examName.trim(), keyArray.length, keyArray);
      setExamName('');
      setNumQuestions('20');
      setKeyArray([]);
      await refresh();
      Alert.alert('Başarılı!', `"${examName}" cevap anahtarı başarıyla kaydedildi.`);
    } catch (error) {
      Alert.alert('Hata', 'Kaydetme sırasında bir hata oluştu: ' + error.message);
    }
  };

  // Create combined data for FlatList
  const combinedData = React.useMemo(() => {
    const items = [];
    
    // Add header section
    items.push({ type: 'header' });
    
    // Add form inputs
    items.push({ type: 'form' });
    
    // Add generate button
    items.push({ type: 'generate' });
    
    // Add answer key items
    keyArray.forEach((k, i) => {
      items.push({ type: 'answerKey', index: i });
    });
    
    // Add save button if needed
    if (keyArray.length > 0) {
      items.push({ type: 'save' });
    }
    
    // Add saved keys header
    items.push({ type: 'savedHeader' });
    
    // Add saved keys
    keys.forEach((key) => {
      items.push({ type: 'savedKey', data: key });
    });
    
    return items;
  }, [keyArray, keys, examName, numQuestions]);

  const renderItem = ({ item }) => {
    switch (item.type) {
      case 'header':
        return <Text style={styles.title}>Cevap Anahtarı</Text>;
        
      case 'form':
        return (
          <View>
            <TextInput placeholder="Sınav Adı" style={styles.input} value={examName} onChangeText={setExamName} />
            <TextInput placeholder="Soru Sayısı" style={styles.input} keyboardType="numeric" value={numQuestions} onChangeText={setNumQuestions} />
          </View>
        );
        
      case 'generate':
        return (
          <View style={styles.buttonContainer}>
            <Button title="Oluştur" onPress={generate} />
          </View>
        );
        
      case 'answerKey':
        return (
          <View style={styles.row}>
            <Text style={{ width: 40 }}>{item.index + 1}.</Text>
            <View style={styles.choicesWrap}>
              {['A', 'B', 'C', 'D', 'E'].map((choice) => {
                const isSelected = keyArray[item.index] === choice;
                return (
                  <Pressable
                    key={choice}
                    onPress={() => {
                      const up = [...keyArray];
                      up[item.index] = isSelected ? '' : choice;
                      setKeyArray(up);
                    }}
                    style={[styles.choice, isSelected && styles.choiceActive]}
                  >
                    <Text style={isSelected ? styles.choiceTextActive : styles.choiceText}>{choice}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
        
      case 'save':
        return (
          <View style={styles.saveButtonContainer}>
            <Button 
              title="💾 Cevap Anahtarını Kaydet" 
              onPress={save}
              color="#0ea5e9"
            />
          </View>
        );
        
      case 'savedHeader':
        return <Text style={[styles.title, { marginTop: 16 }]}>Kayıtlı Anahtarlar</Text>;
        
      case 'savedKey':
        return (
          <View style={styles.row}>
            <Text style={{ flex: 1 }}>{item.data.exam_name} ({item.data.num_questions})</Text>
            <Button title="Öğrenci Oku" onPress={() => navigation.navigate('ScanTab', { screen: 'StudentScan', params: { examName: item.data.exam_name } })} />
          </View>
        );
        
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={combinedData}
        keyExtractor={(item, index) => `${item.type}_${index}`}
        renderItem={renderItem}
        contentContainerStyle={styles.contentContainer}
      />
    </View>
  );
}


