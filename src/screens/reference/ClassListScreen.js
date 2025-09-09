import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';

const classes = [
  { id: 1, name: '8-A' },
  { id: 2, name: '8-B' },
  { id: 3, name: '8-C' },
];

export default function ClassListScreen({ navigation }) {
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>Sınıflar</Text>
      <FlatList
        data={classes}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => navigation.navigate('AchievementList', { classId: item.id })}>
            <View style={{ padding: 12, borderBottomWidth: 1, borderColor: '#eee' }}>
              <Text style={{ fontSize: 18 }}>{item.name}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
