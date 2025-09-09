import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  // OmrReviewScreen styles
  container: { padding: 16, paddingBottom: 100 },
  preview: {
    width: '100%',
    height: 240,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    marginBottom: 12
  },
  title: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  qnum: { width: 28 },
  choicesWrap: { flexDirection: 'row', gap: 8 },
  choice: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    marginRight: 8,
    backgroundColor: '#fff'
  },
  choiceActive: {
    backgroundColor: '#0ea5e9',
    borderColor: '#0ea5e9'
  },
  choiceText: { color: '#222' },
  choiceTextActive: { color: '#fff', fontWeight: '600' },
  
  // CameraDetectScreen styles
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  camera: { width: '100%', height: 240 }
});