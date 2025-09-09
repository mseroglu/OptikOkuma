import React from 'react';
import { View, Text, FlatList } from 'react-native';

const achievements = [
  { id: 1, name: 'Madde ve Özellikleri' },
  { id: 2, name: 'Enerji Dönüşümleri' },
  { id: 3, name: 'Canlılar ve Enerji İlişkisi' },
];

export default function AchievementListScreen({ route }) {
  const { classId } = route.params;
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>Kazanımlar (Sınıf ID: {classId})</Text>
      <FlatList
        data={achievements}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <View style={{ padding: 12, borderBottomWidth: 1, borderColor: '#eee' }}>
            <Text style={{ fontSize: 18 }}>{item.name}</Text>
          </View>
        )}
      />
    </View>
  );
}
