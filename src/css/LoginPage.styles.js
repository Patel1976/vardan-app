import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: 10,
  },
  logo: {
    width: 220,
    height: 90,
  },
  card: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f6861f',
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 600,
    color: '#22222a',
    textAlign: 'center',
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: '#888891',
    textAlign: 'center',
    marginBottom: 25,
  },
  loginLabel: {
    flexDirection: 'row',
  },
  label: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
    color: '#22222a',
    marginBottom: 10,
  },
  inputGroup: {
    borderWidth: 1,
    borderColor: '#f6861f66',
    backgroundColor: '#f6861f0d',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 6,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 10,
    color: '#222222',
  },
  button: {
    backgroundColor: '#f6861f',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 25,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  otpInfo: {
    fontSize: 14,
    color: '#888891',
    marginTop: 10,
    textAlign: 'center',
  },
});

export default styles;