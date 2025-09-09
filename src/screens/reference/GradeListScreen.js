import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';

const grades = [
  { id: 8, name: '8. Sınıf' },
  { id: 7, name: '7. Sınıf' },
  { id: 6, name: '6. Sınıf' },
];

export default function GradeListScreen({ navigation }) {
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>Sınıf Seviyeleri</Text>
      <FlatList
        data={grades}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate('ClassList', { gradeId: item.id })}>
            <View style={{ padding: 12, borderBottomWidth: 1, borderColor: '#eee' }}>
              <Text style={{ fontSize: 18 }}>{item.name}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
