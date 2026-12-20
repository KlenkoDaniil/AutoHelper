
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';

import COLORS from '../constants/colors';

export default function ProfileScreen({ token, onLogout, apiUrl }) {
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    primary_brand: '',
    primary_model: '',
    primary_year: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${apiUrl}/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || 'Не удалось загрузить профиль');
      }

      setProfile({
        name: result.name || '',
        email: result.email || '',
        primary_brand: result.primary_brand || '',
        primary_model: result.primary_model || '',
        primary_year: result.primary_year || '',
      });
    } catch (err) {
      setError(err.message || 'Ошибка соединения с сервером');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token && apiUrl) {
      loadProfile();
    }
  }, [token, apiUrl]);

  const updateField = (field, value) => {
    setProfile(current => ({
      ...current,
      [field]: value,
    }));
  };

  const saveProfile = async () => {
    setSaving(true);
    setError('');

    try {
      const response = await fetch(`${apiUrl}/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profile),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || 'Не удалось сохранить профиль');
      }

      setProfile({
        name: result.name || '',
        email: result.email || '',
        primary_brand: result.primary_brand || '',
        primary_model: result.primary_model || '',
        primary_year: result.primary_year || '',
      });

      Alert.alert('Готово', 'Данные профиля сохранены');
    } catch (err) {
      Alert.alert('Ошибка', err.message || 'Не удалось сохранить данные');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert(
      'Выход из аккаунта',
      'Вы действительно хотите выйти?',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Выйти',
          style: 'destructive',
          onPress: onLogout,
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.blue} />
        <Text style={styles.loadingText}>Загружаем профиль...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Мой профиль</Text>
      <Text style={styles.subtitle}>
        Личные данные и информация об автомобиле
      </Text>

      {error !== '' && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadProfile}>
            <Text style={styles.retryText}>Повторить загрузку</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {profile.name.trim()
            ? profile.name.trim().charAt(0).toUpperCase()
            : '👤'}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Личная информация</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Имя</Text>
        <TextInput
          style={styles.input}
          value={profile.name}
          onChangeText={value => updateField('name', value)}
          placeholder="Введите ваше имя"
          placeholderTextColor={COLORS.secondary}
        />

        <Text style={styles.label}>Электронная почта</Text>
        <TextInput
          style={styles.input}
          value={profile.email}
          onChangeText={value => updateField('email', value)}
          placeholder="example@mail.com"
          placeholderTextColor={COLORS.secondary}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <Text style={styles.sectionTitle}>Мой автомобиль</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Марка</Text>
        <TextInput
          style={styles.input}
          value={profile.primary_brand}
          onChangeText={value => updateField('primary_brand', value)}
          placeholder="Например, Kia"
          placeholderTextColor={COLORS.secondary}
        />

        <Text style={styles.label}>Модель</Text>
        <TextInput
          style={styles.input}
          value={profile.primary_model}
          onChangeText={value => updateField('primary_model', value)}
          placeholder="Например, Rio"
          placeholderTextColor={COLORS.secondary}
        />

        <Text style={styles.label}>Год выпуска</Text>
        <TextInput
          style={styles.input}
          value={profile.primary_year}
          onChangeText={value => updateField('primary_year', value)}
          placeholder="Например, 2018"
          placeholderTextColor={COLORS.secondary}
          keyboardType="numeric"
          maxLength={4}
        />
      </View>

      <TouchableOpacity
        style={[styles.saveButton, saving && styles.disabledButton]}
        onPress={saveProfile}
        disabled={saving}
        activeOpacity={0.85}
      >
        {saving ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={styles.saveButtonText}>Сохранить изменения</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={confirmLogout}
        activeOpacity={0.85}
      >
        <Text style={styles.logoutButtonText}>Выйти из аккаунта</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>
        Данные сохраняются в базе приложения.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 35,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: COLORS.secondary,
    marginTop: 12,
    fontSize: 14,
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 6,
    marginBottom: 20,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: '#EAF3FE',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 22,
  },
  avatarText: {
    fontSize: 30,
    fontWeight: '700',
    color: COLORS.blue,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 11,
    marginTop: 5,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    color: COLORS.secondary,
    marginBottom: 7,
    marginTop: 5,
  },
  input: {
    height: 47,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: '#FAFBFD',
    marginBottom: 13,
  },
  saveButton: {
    backgroundColor: COLORS.blue,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  disabledButton: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  logoutButton: {
    backgroundColor: '#FFF0F0',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    marginTop: 12,
  },
  logoutButtonText: {
    color: '#C03939',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    fontSize: 11,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 13,
  },
  errorCard: {
    backgroundColor: '#FFF0F0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 15,
  },
  errorText: {
    color: '#C03939',
    fontSize: 13,
  },
  retryText: {
    color: COLORS.blue,
    fontWeight: '700',
    marginTop: 8,
  },
});
