import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 100 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8
  },
  buttonContainer: {
    marginTop: 12,
    marginBottom: 12
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8
  },
  choicesWrap: {
    flexDirection: 'row',
    gap: 8,
    flex: 1
  },
  choice: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    backgroundColor: '#fff',
    minWidth: 40,
    alignItems: 'center'
  },
  choiceActive: {
    backgroundColor: '#0ea5e9',
    borderColor: '#0ea5e9'
  },
  choiceText: { color: '#222', fontWeight: '600' },
  choiceTextActive: { color: '#fff', fontWeight: '600' },
  saveButtonContainer: {
    marginTop: 16,
    marginBottom: 8
  }
});