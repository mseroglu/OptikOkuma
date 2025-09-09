import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import ReferenceFormScreen from '../screens/reference/ReferenceFormScreen';
import StudentScanScreen from '../screens/student/StudentScanScreen';
import ResultsScreen from '../screens/results/ResultsScreen';
import OmrReviewScreen from '../screens/omr/OmrReviewScreen';
import ResultsDetailScreen from '../screens/results/ResultsDetailScreen';
import TemplateGeneratorScreen from '../screens/template/TemplateGeneratorScreen';
import StudentManagementScreen from '../screens/student/StudentManagementScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Stack navigator for Results screens
function ResultsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleAlign: 'center'
      }}
    >
      <Stack.Screen 
        name="ResultsList" 
        component={ResultsScreen} 
        options={{ title: 'Sonuçlar' }} 
      />
      <Stack.Screen 
        name="ResultsDetail" 
        component={ResultsDetailScreen} 
        options={{ title: 'Detaylı Sonuçlar' }} 
      />
    </Stack.Navigator>
  );
}

// Stack navigator for Reference screens
function ReferenceStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleAlign: 'center'
      }}
    >
      <Stack.Screen 
        name="ReferenceForm" 
        component={ReferenceFormScreen} 
        options={{ title: 'Cevap Anahtarı' }} 
      />
    </Stack.Navigator>
  );
}

// Stack navigator for Template screens
function TemplateStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleAlign: 'center'
      }}
    >
      <Stack.Screen 
        name="TemplateGenerator" 
        component={TemplateGeneratorScreen} 
        options={{ title: 'Şablon Oluşturucu' }} 
      />
    </Stack.Navigator>
  );
}

// Stack navigator for OMR screens
function OmrStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleAlign: 'center'
      }}
    >
      <Stack.Screen 
        name="StudentScan" 
        component={StudentScanScreen} 
        options={{ title: 'Öğrenci Okuma' }} 
      />
      <Stack.Screen 
        name="OmrReview" 
        component={OmrReviewScreen} 
        options={{ title: 'OMR İnceleme' }} 
      />
    </Stack.Navigator>
  );
}

// Stack navigator for Students screens
function StudentsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleAlign: 'center'
      }}
    >
      <Stack.Screen 
        name="StudentManagement" 
        component={StudentManagementScreen} 
        options={{ title: 'Öğrenci Yönetimi' }} 
      />
    </Stack.Navigator>
  );
}

export default function HomeTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'ReferenceTab') {
            iconName = focused ? 'document-text' : 'document-text-outline';
          } else if (route.name === 'ScanTab') {
            iconName = focused ? 'camera' : 'camera-outline';
          } else if (route.name === 'ResultsTab') {
            iconName = focused ? 'list' : 'list-outline';
          } else if (route.name === 'TemplateTab') {
            iconName = focused ? 'create' : 'create-outline';
          } else if (route.name === 'StudentsTab') {
            iconName = focused ? 'people' : 'people-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2196F3',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="ReferenceTab" 
        component={ReferenceStack} 
        options={{ 
          tabBarLabel: 'Cevap Anahtarı',
          title: 'Cevap Anahtarı'
        }} 
      />
      <Tab.Screen 
        name="ScanTab" 
        component={OmrStack} 
        options={{ 
          tabBarLabel: 'OMR Okuma',
          title: 'OMR Okuma'
        }} 
      />
      <Tab.Screen 
        name="ResultsTab" 
        component={ResultsStack} 
        options={{ 
          tabBarLabel: 'Sonuçlar',
          title: 'Sonuçlar'
        }} 
      />
      <Tab.Screen 
        name="TemplateTab" 
        component={TemplateStack} 
        options={{ 
          tabBarLabel: 'Şablon',
          title: 'Şablon Oluşturucu'
        }} 
      />
      <Tab.Screen 
        name="StudentsTab" 
        component={StudentsStack} 
        options={{ 
          tabBarLabel: 'Öğrenciler',
          title: 'Öğrenci Yönetimi'
        }} 
      />
    </Tab.Navigator>
  );
}


