import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  Alert, 
  TextInput,
  Modal,
  ActivityIndicator,
  Dimensions,
  Linking
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OMRTemplateGenerator } from '../../services/omrTemplates';
import styles from './styles';

export default function TemplateGeneratorScreen({ navigation }) {
  const [selectedQuestionCount, setSelectedQuestionCount] = useState(null);
  const [examName, setExamName] = useState('');
  const [examDate, setExamDate] = useState(new Date().toLocaleDateString('tr-TR'));
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [previewPdfUri, setPreviewPdfUri] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [htmlPreview, setHtmlPreview] = useState('');
  const [textPreview, setTextPreview] = useState('');

  const questionOptions = [
    {
      count: 10,
      title: '10 Soruluk Form',
      description: 'İdeal Optik Şablonu\nKısa sınavlar için ideal\n1 sütun, kompakt tasarım',
      icon: 'document-outline',
      color: '#22c55e'
    },
    {
      count: 20,
      title: '20 Soruluk Form',
      description: 'İdeal Optik Şablonu\nStandart sınavlar için\n2 sütun, dengeli tasarım',
      icon: 'documents-outline',
      color: '#3b82f6'
    }
  ];

  const handleGenerateTemplate = async () => {
    if (!selectedQuestionCount) {
      Alert.alert('Hata', 'Lütfen soru sayısını seçin');
      return;
    }

    if (!examName.trim()) {
      Alert.alert('Hata', 'Lütfen sınav adını girin');
      return;
    }

    setIsGenerating(true);

    try {
      const result = await OMRTemplateGenerator.savePDFTemplate(
        selectedQuestionCount, 
        examName.trim()
      );

      if (result.success) {
        Alert.alert(
          'Başarılı!', 
          `İdeal Optik şablonu kullanarak ${selectedQuestionCount} soruluk OMR formu oluşturuldu.\n\nDosya: ${result.fileName}\n\nŞablon Türü: İdeal Optik`,
          [
            { text: 'Tamam' },
            { 
              text: 'Yeni Şablon', 
              onPress: () => {
                setSelectedQuestionCount(null);
                setExamName('');
              }
            }
          ]
        );
      } else {
        Alert.alert('Hata', `Şablon oluşturulamadı: ${result.error}`);
      }
    } catch (error) {
      console.error('Template generation error:', error);
      Alert.alert('Hata', 'Şablon oluşturulurken beklenmeyen bir hata oluştu');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreviewTemplate = async () => {
    if (!selectedQuestionCount) {
      Alert.alert('Hata', 'Önizleme için soru sayısını seçin');
      return;
    }

    setIsPreviewing(true);
    setPreviewPdfUri(''); // Clear previous URI
    setPreviewError('');
    setHtmlPreview('');
    setTextPreview('');
    setPreviewModalVisible(true); // Show modal immediately

    try {
      console.log('Generating PDF preview for:', selectedQuestionCount, 'questions');
      
      // First try to generate simple text preview as immediate fallback
      try {
        const textContent = OMRTemplateGenerator.generateTextPreview(
          selectedQuestionCount, 
          examName.trim() || 'Örnek Sınav'
        );
        setTextPreview(textContent);
        console.log('Text preview generated successfully');
      } catch (textError) {
        console.warn('Text generation failed:', textError);
      }
      
      // Then try to generate HTML preview as fallback
      try {
        const htmlContent = OMRTemplateGenerator.generateHTMLTemplate(
          selectedQuestionCount, 
          examName.trim() || 'Örnek Sınav'
        );
        setHtmlPreview(htmlContent);
        console.log('HTML preview generated successfully');
      } catch (htmlError) {
        console.warn('HTML generation failed:', htmlError);
      }
      
      // Now try PDF generation
      const result = await OMRTemplateGenerator.previewPDFTemplate(
        selectedQuestionCount, 
        examName.trim() || 'Örnek Sınav'
      );
      
      console.log('PDF generation result:', result);
      
      if (result.success) {
        console.log('PDF preview generated:', result.uri);
        setPreviewPdfUri(result.uri);
      } else {
        console.error('PDF generation failed:', result.error);
        setPreviewError(result.error);
        // Don't close modal, show HTML preview instead
      }
    } catch (error) {
      console.error('Preview error:', error);
      setPreviewError(error.message);
      // Don't close modal, show error message
    } finally {
      setIsPreviewing(false);
    }
  };

  const openPDFPreview = async () => {
    if (previewPdfUri) {
      try {
        const supported = await Linking.canOpenURL(previewPdfUri);
        if (supported) {
          await Linking.openURL(previewPdfUri);
        } else {
          Alert.alert('Hata', 'PDF dosyası açılamıyor. Lütfen bir PDF okuyucu uygulaması yükleyin.');
        }
      } catch (error) {
        console.error('Error opening PDF:', error);
        Alert.alert('Hata', 'PDF dosyası açılırken hata oluştu');
      }
    }
  };

  const renderQuestionOption = (option) => {
    const isSelected = selectedQuestionCount === option.count;
    
    return (
      <TouchableOpacity
        key={option.count}
        style={[
          styles.optionCard,
          isSelected && styles.optionCardSelected,
          { borderColor: option.color }
        ]}
        onPress={() => setSelectedQuestionCount(option.count)}
        activeOpacity={0.7}
      >
        <View style={styles.optionHeader}>
          <Ionicons 
            name={option.icon} 
            size={32} 
            color={isSelected ? '#fff' : option.color} 
          />
          <View style={styles.optionBadge}>
            <Text style={styles.optionBadgeText}>{option.count}</Text>
          </View>
        </View>
        
        <Text style={[
          styles.optionTitle,
          isSelected && styles.optionTitleSelected
        ]}>
          {option.title}
        </Text>
        
        <Text style={[
          styles.optionDescription,
          isSelected && styles.optionDescriptionSelected
        ]}>
          {option.description}
        </Text>

        {isSelected && (
          <View style={styles.selectedIndicator}>
            <Ionicons name="checkmark-circle" size={24} color="#fff" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>OMR Şablon Oluşturucu</Text>
        <Text style={styles.subtitle}>
          4 basamaklı öğrenci numarası ve çerçeve ile standartlaştırılmış formlar
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Soru Sayısını Seçin</Text>
        <View style={styles.optionsContainer}>
          {questionOptions.map(renderQuestionOption)}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. Sınav Bilgileri</Text>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Sınav Adı *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Örn: Matematik Sınavı"
            value={examName}
            onChangeText={setExamName}
            maxLength={50}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Tarih</Text>
          <TextInput
            style={styles.textInput}
            placeholder="DD/MM/YYYY"
            value={examDate}
            onChangeText={setExamDate}
            maxLength={10}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>3. Şablon Özellikleri</Text>
        <View style={styles.featuresContainer}>
          <View style={styles.feature}>
            <Ionicons name="id-card-outline" size={20} color="#6b7280" />
            <Text style={styles.featureText}>4 basamaklı öğrenci numarası kodlama</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="crop-outline" size={20} color="#6b7280" />
            <Text style={styles.featureText}>Köşe işaretleri ile otomatik kırpma</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="scan-outline" size={20} color="#6b7280" />
            <Text style={styles.featureText}>Optimized OMR bubble tasarımı</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="document-text-outline" size={20} color="#6b7280" />
            <Text style={styles.featureText}>A4 boyutunda yazdırılabilir format</Text>
          </View>
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.previewButton]}
          onPress={handlePreviewTemplate}
          disabled={!selectedQuestionCount || isPreviewing}
        >
          {isPreviewing ? (
            <ActivityIndicator size="small" color="#6b7280" />
          ) : (
            <Ionicons name="eye-outline" size={20} color="#6b7280" />
          )}
          <Text style={styles.previewButtonText}>
            {isPreviewing ? 'Önizleme Hazırlanıyor...' : 'Önizleme'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button, 
            styles.generateButton,
            (!selectedQuestionCount || !examName.trim()) && styles.buttonDisabled
          ]}
          onPress={handleGenerateTemplate}
          disabled={isGenerating || !selectedQuestionCount || !examName.trim()}
        >
          {isGenerating ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="download-outline" size={20} color="#fff" />
          )}
          <Text style={styles.generateButtonText}>
            {isGenerating ? 'PDF Oluşturuluyor...' : 'PDF Olarak İndir'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Preview Modal */}
      <Modal
        visible={previewModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setPreviewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Şablon Önizlemesi (PDF)</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setPreviewModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#6b7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.previewContainer} contentContainerStyle={styles.previewScrollContent}>
              <View style={styles.pdfPreviewContainer}>
                {isPreviewing ? (
                  <View style={styles.noPreviewContainer}>
                    <ActivityIndicator size="large" color="#2196F3" />
                    <Text style={styles.noPreviewText}>PDF hazırlanıyor...</Text>
                  </View>
                ) : previewPdfUri ? (
                  <>
                    <View style={styles.pdfPreviewInfo}>
                      <Ionicons name="document-text" size={48} color="#2196F3" />
                      <Text style={styles.pdfPreviewTitle}>PDF Şablon Hazır!</Text>
                      <Text style={styles.pdfPreviewText}>
                        {selectedQuestionCount} soruluk OMR şablonu PDF olarak oluşturuldu.
                      </Text>
                    </View>
                    
                    <TouchableOpacity
                      style={styles.openPdfButton}
                      onPress={openPDFPreview}
                    >
                      <Ionicons name="open-outline" size={20} color="#fff" />
                      <Text style={styles.openPdfButtonText}>PDF'i Aç</Text>
                    </TouchableOpacity>
                  </>
                ) : previewError ? (
                  <View style={styles.errorContainer}>
                    <Ionicons name="warning" size={48} color="#ef4444" />
                    <Text style={styles.errorTitle}>PDF Oluşturulamadı</Text>
                    <Text style={styles.errorText}>{previewError}</Text>
                    {textPreview && (
                      <View style={styles.fallbackContainer}>
                        <Text style={styles.fallbackTitle}>Metin Önizleme</Text>
                        <ScrollView style={styles.textPreviewScroll} nestedScrollEnabled={true}>
                          <Text style={styles.textPreviewContent}>{textPreview}</Text>
                        </ScrollView>
                      </View>
                    )}
                    {htmlPreview && (
                      <View style={styles.fallbackContainer}>
                        <Text style={styles.fallbackTitle}>HTML Önizleme Mevcut</Text>
                        <Text style={styles.fallbackText}>
                          Şablon HTML formatında oluşturuldu. Tarayıcıda açmak için aşağıdaki butonu kullanın.
                        </Text>
                        <TouchableOpacity
                          style={styles.htmlPreviewButton}
                          onPress={() => {
                            Alert.alert('Bilgi', 'HTML önizleme özelliği yakında eklenecek.');
                          }}
                        >
                          <Ionicons name="code" size={20} color="#fff" />
                          <Text style={styles.htmlPreviewButtonText}>HTML'i Görüntüle</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ) : (
                  <View style={styles.noPreviewContainer}>
                    <Ionicons name="document-outline" size={48} color="#6b7280" />
                    <Text style={styles.noPreviewText}>Hazırlanıyor...</Text>
                  </View>
                )}
              </View>
              <View style={styles.previewInfo}>
                <Text style={styles.previewInfoText}>
                  📋 {selectedQuestionCount} soru{'\n'}
                  🆔 4 basamaklı öğrenci numarası{'\n'}
                  📏 A4 boyutunda PDF formatı{'\n'}
                  🎯 Frame detection köşe işaretleri
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}