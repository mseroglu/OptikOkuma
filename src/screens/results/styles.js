import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: { flex: 1 },
  header: {
    padding: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16
  },
  listContainer: {
    padding: 16,
    paddingBottom: 100
  },
  listContainerHorizontal: {
    paddingHorizontal: 16,
    paddingBottom: 100
  },
  row: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  rowWithFlex: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee', flexDirection: 'row' }
});