
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';

import COLORS from '../constants/colors';

export default function AuthScreen({ apiUrl, onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  
const handleAuth = async () => {
  if (!email.trim() || !password) {
    Alert.alert('Ошибка', 'Заполните электронную почту и пароль');
    return;
  }

  if (isRegister && !name.trim()) {
    Alert.alert('Ошибка', 'Введите ваше имя');
    return;
  }

  if (isRegister && password.length < 8) {
    Alert.alert('Ошибка', 'Пароль должен содержать минимум 8 символов');
    return;
  }

  setLoading(true);

  try {
    const endpoint = isRegister ? '/auth/register' : '/auth/login';

    const body = isRegister
      ? {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }
      : {
          email: email.trim().toLowerCase(),
          password,
        };

    const response = await fetch(`${apiUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        typeof result.detail === 'string'
          ? result.detail
          : 'Не удалось выполнить авторизацию'
      );
    }

    if (!result.access_token) {
      throw new Error('Сервер не вернул токен авторизации');
    }

    // Получаем данные пользователя по токену
    const userResponse = await fetch(`${apiUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${result.access_token}`,
      },
    });

    const user = await userResponse.json();

    if (!userResponse.ok) {
      throw new Error(
        user.detail || 'Не удалось получить данные пользователя'
      );
    }

    onAuthSuccess(result.access_token, user);

  } catch (error) {
    Alert.alert(
      'Ошибка',
      error.message || 'Не удалось подключиться к серверу'
    );
  } finally {
    setLoading(false);
  }
};


  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logo}>
          <Text style={styles.logoIcon}>🚗</Text>
        </View>

        <Text style={styles.title}>АвтоПомощник</Text>
        <Text style={styles.subtitle}>
          Умная диагностика неисправностей автомобиля
        </Text>

        <View style={styles.card}>
          <View style={styles.tabs}>
            <TouchableOpacity
              style={[styles.tab, !isRegister && styles.activeTab]}
              onPress={() => setIsRegister(false)}
            >
              <Text
                style={[
                  styles.tabText,
                  !isRegister && styles.activeTabText,
                ]}
              >
                Вход
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, isRegister && styles.activeTab]}
              onPress={() => setIsRegister(true)}
            >
              <Text
                style={[
                  styles.tabText,
                  isRegister && styles.activeTabText,
                ]}
              >
                Регистрация
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.formTitle}>
            {isRegister ? 'Создание аккаунта' : 'С возвращением!'}
          </Text>

          {isRegister && (
            <>
              <Text style={styles.label}>Имя</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Введите ваше имя"
                placeholderTextColor={COLORS.secondary}
                autoCapitalize="words"
              />
            </>
          )}

          <Text style={styles.label}>Электронная почта</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="example@mail.com"
            placeholderTextColor={COLORS.secondary}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Пароль</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Введите пароль"
            placeholderTextColor={COLORS.secondary}
            secureTextEntry
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.disabledButton]}
            onPress={handleAuth}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.buttonText}>
                {isRegister ? 'Зарегистрироваться' : 'Войти'}
              </Text>
            )}
          </TouchableOpacity>

          <Text style={styles.hint}>
            {isRegister
              ? 'Создайте аккаунт, чтобы сохранять историю диагностики.'
              : 'Войдите, чтобы продолжить работу с приложением.'}
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: '#E5F1FF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 15,
  },
  logoIcon: {
    fontSize: 36,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 7,
    marginBottom: 27,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    marginBottom: 23,
  },
  tab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 9,
  },
  activeTab: {
    backgroundColor: COLORS.white,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  activeTabText: {
    color: COLORS.blue,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 19,
  },
  label: {
    fontSize: 12,
    color: COLORS.secondary,
    marginBottom: 7,
  },
  input: {
    height: 49,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#FAFBFD',
    marginBottom: 16,
  },
  button: {
    backgroundColor: COLORS.blue,
    borderRadius: 13,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  hint: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 16,
  },
});
