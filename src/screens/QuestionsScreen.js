
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';

// Временный вопрос для проверки интерфейса.
// Позже вместо него будут приходить данные от нейросети.
const TEST_QUESTION = {
  topic: 'Запуск двигателя',
  title: 'Что происходит при попытке завести двигатель?',
  subtitle: 'Выберите один наиболее подходящий ответ.',
  options: [
    'Стартер крутит, но двигатель не запускается',
    'Слышны щелчки',
    'Полная тишина',
    'Двигатель запускается не сразу',
  ],
  tip: 'Вспомните последнюю попытку запуска. Специально повторять её не нужно.',
};

export default function QuestionsScreen({
  question = TEST_QUESTION,
  questionNumber = 1,
  totalQuestions = 4,
  onBack,
  onNext,
}) {
  const [selectedOption, setSelectedOption] = useState(null);

    useEffect(() => {
  setSelectedOption(null);
}, [question.title]);

  const handleNext = () => {
    if (!selectedOption) return;

    onNext?.({
      question: question.title,
      answer: selectedOption,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Прогресс */}
        <View style={styles.progressHeader}>
          <Text style={styles.progressStep}>
            Вопрос {questionNumber} из {totalQuestions}
          </Text>

          <Text style={styles.progressTopic}>
            {question.topic}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          {Array.from({ length: totalQuestions }).map((_, index) => (
            <View
              key={index}
              style={[
                styles.progressSegment,
                index < questionNumber && styles.progressActive,
              ]}
            />
          ))}
        </View>

        {/* Заголовок */}
        <Text style={styles.title}>
          {question.title}
        </Text>

        <Text style={styles.subtitle}>
          {question.subtitle}
        </Text>

        {/* Варианты ответов */}
        <View style={styles.optionsList}>
          {question.options?.map((option, index) => {
            const selected = selectedOption === option;

            return (
              <TouchableOpacity
                key={`${index}-${option}`}
                style={[
                  styles.optionCard,
                  selected && styles.optionSelected,
                ]}
                activeOpacity={0.75}
                onPress={() => setSelectedOption(option)}
              >
                <View
                  style={[
                    styles.radioCircle,
                    selected && styles.radioSelected,
                  ]}
                >
                  {selected && (
                    <Text style={styles.checkIcon}>✓</Text>
                  )}
                </View>

                <Text
                  style={[
                    styles.optionText,
                    selected && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Подсказка */}
        <View style={styles.tipBox}>
          <Text style={styles.tipIcon}>💡</Text>

          <Text style={styles.tipText}>
            {question.tip}
          </Text>
        </View>
      </ScrollView>

      {/* Кнопки */}
      <View style={styles.bottomArea}>
        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={onBack}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>Назад</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.nextButton,
              !selectedOption && styles.nextButtonDisabled,
            ]}
            onPress={handleNext}
            disabled={!selectedOption}
            activeOpacity={0.8}
          >
            <Text style={styles.nextButtonText}>→</Text>
            <Text style={styles.nextButtonText}>Далее</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footerNote}>
          Ответы помогают оценить ситуацию, но не ставят диагноз.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFD',
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  content: {
    flexGrow: 1,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  progressStep: {
    fontSize: 12,
    color: '#3A6BC4',
    fontWeight: '600',
  },

  progressTopic: {
    fontSize: 12,
    color: '#8C97A6',
  },

  progressTrack: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 24,
  },

  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 3,
    backgroundColor: '#DCE3EC',
  },

  progressActive: {
    backgroundColor: '#3A6BC4',
  },

  title: {
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '700',
    color: '#1A2536',
    marginBottom: 12,
    letterSpacing: -0.5,
  },

  subtitle: {
    fontSize: 14,
    color: '#8C97A6',
    marginBottom: 20,
  },

  optionsList: {
    gap: 12,
    marginBottom: 20,
  },

  optionCard: {
    minHeight: 66,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EEF1F5',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.02,
    shadowRadius: 6,
    elevation: 1,
  },

  optionSelected: {
    backgroundColor: '#EDF3FC',
    borderColor: '#3A6BC4',
    shadowColor: '#3A6BC4',
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },

  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#D0D9E6',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioSelected: {
    backgroundColor: '#3A6BC4',
    borderColor: '#3A6BC4',
  },

  checkIcon: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  optionText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    color: '#3A4757',
    fontWeight: '500',
  },

  optionTextSelected: {
    color: '#1A2536',
    fontWeight: '600',
  },

  tipBox: {
    backgroundColor: '#EDF3FC',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 24,
  },

  tipIcon: {
    fontSize: 16,
    marginTop: 1,
  },

  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: '#3A6BC4',
  },

  bottomArea: {
    paddingTop: 12,
    paddingBottom: 10,
  },

  buttonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },

  backButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E8EF',
    borderRadius: 14,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
  },

  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A2536',
  },

  nextButton: {
    flex: 1.6,
    backgroundColor: '#192A44',
    borderRadius: 14,
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 4,
  },

  nextButtonDisabled: {
    opacity: 0.5,
  },

  nextButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  footerNote: {
    fontSize: 11,
    color: '#9AA5B5',
    textAlign: 'center',
    lineHeight: 15,
  },
});
