import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  ScrollView,
  RefreshControl,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  listStudents,
  insertStudent,
  updateStudent,
  deleteStudent,
  getStudentStats,
  getClassSections
} from '../../services/db';
import styles from './styles';

export default function StudentManagementScreen({ navigation }) {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [stats, setStats] = useState({ totalStudents: 0, classCounts: [] });
  const [classSections, setClassSections] = useState([]);
  
  // Modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState({
    studentNumber: '',
    firstName: '',
    lastName: '',
    className: '',
    section: ''
  });

  const loadData = useCallback(async () => {
    try {
      const [studentsData, statsData, sectionsData] = await Promise.all([
        listStudents(),
        getStudentStats(),
        getClassSections()
      ]);
      
      setStudents(studentsData);
      setFilteredStudents(studentsData);
      setStats(statsData);
      setClassSections(sectionsData);
    } catch (error) {
      console.error('Veri yükleme hatası:', error);
      Alert.alert('Hata', 'Veriler yüklenirken hata oluştu');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    filterStudents();
  }, [searchQuery, selectedClass, selectedSection, students]);

  const filterStudents = () => {
    let filtered = students;

    // Sınıf filtresi
    if (selectedClass) {
      filtered = filtered.filter(student => student.class_name === selectedClass);
    }

    // Şube filtresi
    if (selectedSection) {
      filtered = filtered.filter(student => student.section === selectedSection);
    }

    // Arama filtresi
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(student =>
        student.student_number.includes(query) ||
        student.first_name.toLowerCase().includes(query) ||
        student.last_name.toLowerCase().includes(query) ||
        `${student.first_name} ${student.last_name}`.toLowerCase().includes(query)
      );
    }

    setFilteredStudents(filtered);
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingStudent(null);
    setFormData({
      studentNumber: '',
      firstName: '',
      lastName: '',
      className: '',
      section: ''
    });
    setModalVisible(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setFormData({
      studentNumber: student.student_number,
      firstName: student.first_name,
      lastName: student.last_name,
      className: student.class_name,
      section: student.section
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    const { studentNumber, firstName, lastName, className, section } = formData;

    // Validasyon
    if (!studentNumber || !firstName || !lastName || !className || !section) {
      Alert.alert('Hata', 'Tüm alanları doldurun');
      return;
    }

    if (studentNumber.length !== 4 || !/^\d{4}$/.test(studentNumber)) {
      Alert.alert('Hata', 'Öğrenci numarası 4 basamaklı bir sayı olmalıdır');
      return;
    }

    try {
      if (editingStudent) {
        await updateStudent(
          editingStudent.id,
          studentNumber,
          firstName,
          lastName,
          className,
          section
        );
        Alert.alert('Başarılı', 'Öğrenci güncellendi');
      } else {
        await insertStudent(studentNumber, firstName, lastName, className, section);
        Alert.alert('Başarılı', 'Öğrenci eklendi');
      }

      setModalVisible(false);
      await loadData();
    } catch (error) {
      console.error('Kaydetme hatası:', error);
      Alert.alert('Hata', error.message || 'Kaydetme sırasında hata oluştu');
    }
  };

  const handleDelete = (student) => {
    Alert.alert(
      'Öğrenciyi Sil',
      `${student.first_name} ${student.last_name} (${student.student_number}) silinsin mi?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteStudent(student.id);
              Alert.alert('Başarılı', 'Öğrenci silindi');
              await loadData();
            } catch (error) {
              console.error('Silme hatası:', error);
              Alert.alert('Hata', error.message || 'Silme sırasında hata oluştu');
            }
          }
        }
      ]
    );
  };

  const getUniqueClasses = () => {
    const classes = [...new Set(classSections.map(cs => cs.class_name))];
    return classes.sort();
  };

  const getSectionsForClass = (className) => {
    const sections = classSections
      .filter(cs => cs.class_name === className)
      .map(cs => cs.section);
    return [...new Set(sections)].sort();
  };

  const renderStudent = ({ item }) => (
    <View style={styles.studentCard}>
      <View style={styles.studentInfo}>
        <View style={styles.studentHeader}>
          <Text style={styles.studentNumber}>{item.student_number}</Text>
          <View style={styles.classSection}>
            <Text style={styles.classText}>{item.class_name}-{item.section}</Text>
          </View>
        </View>
        <Text style={styles.studentName}>
          {item.first_name} {item.last_name}
        </Text>
      </View>
      
      <View style={styles.studentActions}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => openEditModal(item)}
        >
          <Ionicons name="pencil" size={16} color="#3b82f6" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDelete(item)}
        >
          <Ionicons name="trash" size={16} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.totalStudents}</Text>
          <Text style={styles.statLabel}>Toplam Öğrenci</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredStudents.length}</Text>
          <Text style={styles.statLabel}>Gösterilen</Text>
        </View>
      </View>

      {/* Arama */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={16} color="#6b7280" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Öğrenci ara (numara, ad, soyad)"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close" size={16} color="#6b7280" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filtreler */}
      <View style={styles.filtersContainer}>
        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Sınıf:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            <TouchableOpacity
              style={[styles.filterChip, !selectedClass && styles.filterChipActive]}
              onPress={() => {
                setSelectedClass('');
                setSelectedSection('');
              }}
            >
              <Text style={[styles.filterChipText, !selectedClass && styles.filterChipTextActive]}>
                Tümü
              </Text>
            </TouchableOpacity>
            {getUniqueClasses().map((className) => (
              <TouchableOpacity
                key={className}
                style={[styles.filterChip, selectedClass === className && styles.filterChipActive]}
                onPress={() => {
                  setSelectedClass(className);
                  setSelectedSection('');
                }}
              >
                <Text style={[styles.filterChipText, selectedClass === className && styles.filterChipTextActive]}>
                  {className}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {selectedClass && (
          <View style={styles.filterRow}>
            <Text style={styles.filterLabel}>Şube:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
              <TouchableOpacity
                style={[styles.filterChip, !selectedSection && styles.filterChipActive]}
                onPress={() => setSelectedSection('')}
              >
                <Text style={[styles.filterChipText, !selectedSection && styles.filterChipTextActive]}>
                  Tümü
                </Text>
              </TouchableOpacity>
              {getSectionsForClass(selectedClass).map((section) => (
                <TouchableOpacity
                  key={section}
                  style={[styles.filterChip, selectedSection === section && styles.filterChipActive]}
                  onPress={() => setSelectedSection(section)}
                >
                  <Text style={[styles.filterChipText, selectedSection === section && styles.filterChipTextActive]}>
                    {section}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Öğrenciler yükleniyor...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredStudents}
        renderItem={renderStudent}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />

      {/* Yeni Öğrenci Ekleme Butonu */}
      <TouchableOpacity style={styles.fab} onPress={openAddModal}>
        <Ionicons name="add" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Öğrenci Ekleme/Düzenleme Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingStudent ? 'Öğrenci Düzenle' : 'Yeni Öğrenci'}
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Öğrenci Numarası *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="4 basamaklı numara (örn: 1234)"
                  value={formData.studentNumber}
                  onChangeText={(text) => setFormData({...formData, studentNumber: text})}
                  keyboardType="numeric"
                  maxLength={4}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Ad *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Adı"
                  value={formData.firstName}
                  onChangeText={(text) => setFormData({...formData, firstName: text})}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Soyad *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Soyadı"
                  value={formData.lastName}
                  onChangeText={(text) => setFormData({...formData, lastName: text})}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Sınıf *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Sınıfı (örn: 9, 10, 11, 12)"
                  value={formData.className}
                  onChangeText={(text) => setFormData({...formData, className: text})}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Şube *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Şubesi (örn: A, B, C)"
                  value={formData.section}
                  onChangeText={(text) => setFormData({...formData, section: text.toUpperCase()})}
                  maxLength={2}
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSave}
              >
                <Text style={styles.saveButtonText}>
                  {editingStudent ? 'Güncelle' : 'Kaydet'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}