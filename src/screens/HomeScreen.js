
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

import COLORS from '../constants/colors';
import CarIllustration from '../components/CarIllustration';

export default function HomeScreen({ onNavigate }) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>
        Что случилось с вашим автомобилем?
      </Text>

      <Text style={styles.subtitle}>
        Ответьте на несколько вопросов, чтобы узнать
        возможные причины неисправности
      </Text>

      <View style={styles.carCard}>
        <CarIllustration />
      </View>

      <TouchableOpacity
        style={styles.mainButton}
        activeOpacity={0.85}
        onPress={() => onNavigate('Диагностика')}
      >
        <Text style={styles.buttonArrow}>→</Text>
        <Text style={styles.buttonText}>
          Начать диагностику
        </Text>
      </TouchableOpacity>

      <Text style={styles.hint}>
        ◷ Несколько вопросов · без специальных знаний
      </Text>

      <View style={{ height: 20 }} />

      <View style={styles.cards}>
        <TouchableOpacity
          style={styles.infoCard}
          activeOpacity={0.8}
        >
          <View style={styles.infoIcon}>
            <Text style={styles.infoIconText}>☷</Text>
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              Как это работает
            </Text>
            <Text style={styles.infoDescription}>
              Три шага к понятным рекомендациям
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.infoCard}
          activeOpacity={0.8}
          onPress={() => onNavigate('История')}
        >
          <View style={styles.infoIcon}>
            <Text style={styles.infoIconText}>◷</Text>
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              История диагностики
            </Text>
            <Text style={styles.infoDescription}>
              Ваши предыдущие проверки
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 15,
    paddingTop: 18,
    paddingBottom: 15,
  },

  title: {
    fontSize: 25,
    lineHeight: 30,
    fontWeight: '800',
    color: COLORS.text,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.secondary,
    marginTop: 10,
    marginBottom: 15,
  },

  carCard: {
    height: 160,
    borderRadius: 17,
    backgroundColor: '#E9F2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    overflow: 'hidden',
  },

  mainButton: {
    height: 52,
    borderRadius: 11,
    backgroundColor: COLORS.navy,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  buttonArrow: {
    fontSize: 19,
    color: '#FFFFFF',
    marginRight: 10,
  },

  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  hint: {
    textAlign: 'center',
    fontSize: 11,
    color: '#91A0B4',
    marginTop: 11,
  },

  cards: {
    gap: 10,
  },

  infoCard: {
    minHeight: 65,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },

  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoIconText: {
    fontSize: 21,
    color: COLORS.blue,
  },

  infoContent: {
    flex: 1,
    marginLeft: 12,
  },

  infoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },

  infoDescription: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 4,
  },

  cardArrow: {
    fontSize: 25,
    color: '#A7B6C9',
    marginRight: 5,
  },
});
