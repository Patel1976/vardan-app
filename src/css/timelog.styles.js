// src/pages/timelog.styles.js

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
        paddingBottom: 15,
        paddingHorizontal: 20,
    },
    statusCardCheckin: {
        marginVertical: 30,
        alignItems: 'center',
    },
    checkInCircle: {
        width: 96,
        height: 96,
        borderRadius: 50,
        backgroundColor: '#f6861f',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 10,
        gap: 8,
        width: '100%',
        marginTop: 16,
    },
    orangeButton: {
        backgroundColor: '#f6861f',
    },
    redButton: {
        backgroundColor: '#e63946',
    },
    buttonText: {
        fontSize: 20,
        color: '#fff',
        fontWeight: '700',
    },
    statusMeta: {
        marginTop: 20,
        width: '100%',
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    metaText: {
        flex: 1,
        marginLeft: 8,
        color: '#222222',
        fontSize: 16,
    },
    metaValue: {
        fontWeight: '600',
        fontSize: 16,
        color: '#22222a',
    },
    dateRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
        marginBottom: 16,
        paddingHorizontal: 15,
    },
    dateButton: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 10,
        alignItems: 'center',
    },
    dateButtonContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dateText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '500',
    },
    noLogBox: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f5f5f5',
        paddingVertical: 32,
        borderRadius: 8,
    },
    noLogText: {
        color: '#888891',
        fontSize: 16,
        textAlign: 'center',
    },
    logHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    durationBox: {
        backgroundColor: '#f6861f',
        paddingHorizontal: 10,
        paddingVertical: 2,
        borderRadius: 12,
    },
    durationText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
    },
    logRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 4,
    },
    timerCircle: {
        backgroundColor: '#eee',
        paddingVertical: 20,
        paddingHorizontal: 30,
        borderRadius: 100,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    timerText: {
        fontSize: 28,
        fontWeight: '700',
        letterSpacing: 2,
        color: '#333',
    },
    logItemGradient: {
        marginBottom: 12,
        borderRadius: 12,
    },
    logItem: {
        padding: 15,
    },
    logDate: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    logTime: {
        fontSize: 14,
        color: '#444',
    },
    logBreak: {
        fontSize: 14,
        color: '#222222',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 20,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#f6861f',
    },
});