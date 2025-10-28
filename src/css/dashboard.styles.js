// src/pages/dashboard.styles.js

import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#fff',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 25,
    overflow: 'hidden',
    elevation: 3,
  },
  gradientHeader: {
    height: 8,
  },
  cardHeader: {
    backgroundColor: '#fff',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleGradient: {
    paddingVertical: 25,
    paddingHorizontal: 20,
    borderRadius: 6,
  },
  cardContent: {
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  subText: {
    textAlign: 'center',
    color: '#888',
    fontSize: 14,
    marginBottom: 8,
  },
  elapsedTime: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  block: {
    backgroundColor: '#eee',
    borderRadius: 50,
    padding: 16,
    alignItems: 'center',
    width: '45%',
  },
  blockLabel: {
    color: '#666',
    fontSize: 14,
  },
  blockValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 4,
    color: '#000',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  reportItem: {
    width: '47%',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    marginTop: 5,
  },
  reportLabel: {
    fontSize: 14,
    color: '#222222',
    textAlign: 'center',
  },
  reportValue: {
    fontSize: 25,
    color: '#f6861f',
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  logItemGradient: {
    marginBottom: 12,
    borderRadius: 12,
  },
  logItem: {
    padding: 12,
  },
  logDate: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#333',
  },
  logTime: {
    fontSize: 14,
    color: '#444',
    marginTop: 4,
  },
  logBreak: {
    fontSize: 14,
    color: '#222222',
  },
  durationBox: {
    backgroundColor: '#f6861f',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
  },
  logDuration: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '600',
  },
  noData: {
    textAlign: 'center',
    padding: 5,
  },
  logInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
});