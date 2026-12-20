
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';

import COLORS from '../constants/colors';

const SYMPTOMS = [
  'Не заводится',
  'Посторонний шум',
  'Горит индикатор',
  'Проблемы с тормозами',
  'Перегревается двигатель',
];

const BRANDS = ['Kia', 'Toyota', 'BMW', 'Lada', 'Ford'];
const MODELS = ['Rio', 'Sportage', 'Cerato', 'K5', 'Focus'];
const YEARS = ['2018', '2019', '2020', '2021', '2022', '2023', '2024'];

export default function DiagnosisScreen({ onBack, onContinue }) {
  const [description, setDescription] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [brand, setBrand] = useState('Kia');
  const [model, setModel] = useState('Rio');
  const [year, setYear] = useState('2018');
  const [openedSelect, setOpenedSelect] = useState(null);

  useEffect(() => {
    setDescription('');
    setSelectedSymptoms([]);
    setBrand('Kia');
    setModel('Rio');
    setYear('2018');
    setOpenedSelect(null);
  }, []);

  const toggleSymptom = (symptom) => {
    setSelectedSymptoms((current) =>
      current.includes(symptom)
        ? current.filter((item) => item !== symptom)
        : [...current, symptom]
    );
  };

  const renderSelect = (label, value, options, onSelect, id) => (
    <View style={styles.selectGroup}>
      <Text style={styles.selectLabel}>{label}</Text>

      <TouchableOpacity
        style={styles.selectWrapper}
        activeOpacity={0.7}
        onPress={() =>
          setOpenedSelect(openedSelect === id ? null : id)
        }
      >
        <Text style={styles.selectValue}>{value}</Text>
        <Text style={styles.chevron}>▼</Text>
      </TouchableOpacity>

      {openedSelect === id && (
        <View style={styles.dropdown}>
          {options.map((option) => (
            <TouchableOpacity
              key={option}
              style={styles.dropdownItem}
              onPress={() => {
                onSelect(option);
                setOpenedSelect(null);
              }}
            >
              <Text
                style={[
                  styles.dropdownText,
                  value === option && styles.dropdownTextActive,
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          activeOpacity={0.7}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Диагностика</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Опишите проблему</Text>

        <Text style={styles.sectionLabel}>
          Что вы заметили?
        </Text>

        <View style={styles.textareaWrapper}>
          <TextInput
            style={styles.textarea}
            value={description}
            onChangeText={setDescription}
            placeholder="Не заводится после долгой стоянки. При запуске слышны щелчки."
            placeholderTextColor="#A0AAB8"
            multiline
            textAlignVertical="top"
          />
        </View>

        <Text style={styles.helperText}>
          Например, двигатель плохо заводится по утрам, а при запуске слышны щелчки
        </Text>

        <Text style={styles.symptomsLabel}>
          Или выберите симптом
        </Text>

        <View style={styles.symptomsGrid}>
          {SYMPTOMS.map((symptom) => {
            const active = selectedSymptoms.includes(symptom);

            return (
              <TouchableOpacity
                key={symptom}
                style={[
                  styles.symptomChip,
                  active && styles.symptomChipActive,
                ]}
                onPress={() => toggleSymptom(symptom)}
                activeOpacity={0.7}
              >
                {active && (
                  <Text style={styles.checkIcon}>✓</Text>
                )}

                <Text
                  style={[
                    styles.symptomText,
                    active && styles.symptomTextActive,
                  ]}
                >
                  {symptom}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.carHeader}>
          <Text style={styles.symptomsLabel}>
            Ваш автомобиль
          </Text>

          <Text style={styles.optionalLabel}>
            Необязательно
          </Text>
        </View>

        <View style={styles.carGrid}>
          {renderSelect('Марка', brand, BRANDS, setBrand, 'brand')}
          {renderSelect('Модель', model, MODELS, setModel, 'model')}
          {renderSelect('Год выпуска', year, YEARS, setYear, 'year')}
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          activeOpacity={0.8}
          onPress={() =>
            onContinue?.({
              description,
              symptoms: selectedSymptoms,
              car: { brand, model, year },
            })
          }
        >
          <Text style={styles.submitArrow}>→</Text>
          <Text style={styles.submitText}>Продолжить</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFD',
  },
  header: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EEF0F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    fontSize: 30,
    lineHeight: 34,
    color: '#1A2536',
    marginTop: -3,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A2536',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A2536',
    marginBottom: 20,
    letterSpacing: -0.5,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A2536',
    marginBottom: 8,
  },
  textareaWrapper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 88,
    shadowColor: '#000000',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  textarea: {
    fontSize: 14,
    lineHeight: 20,
    color: '#3A4757',
    minHeight: 60,
    padding: 0,
  },
  helperText: {
    fontSize: 12,
    color: '#8C97A6',
    lineHeight: 17,
    marginTop: 8,
    marginBottom: 20,
  },
  symptomsLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A2536',
    marginBottom: 12,
  },
  symptomsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  symptomChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E8EF',
  },
  symptomChipActive: {
    borderColor: '#2D68C4',
    backgroundColor: '#EEF4FC',
  },
  symptomText: {
    fontSize: 13,
    color: '#1A2536',
  },
  symptomTextActive: {
    color: '#2D68C4',
    fontWeight: '600',
  },
  checkIcon: {
    fontSize: 11,
    color: '#2D68C4',
    fontWeight: '700',
  },
  carHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  optionalLabel: {
    fontSize: 12,
    color: '#8C97A6',
  },
  carGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 30,
    zIndex: 2,
  },
  selectGroup: {
    flex: 1,
    gap: 6,
  },
  selectLabel: {
    fontSize: 12,
    color: '#3A4757',
    fontWeight: '500',
  },
  selectWrapper: {
    minHeight: 42,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4E8EF',
    borderRadius: 10,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    fontSize: 13,
    color: '#1A2536',
    fontWeight: '500',
  },
  chevron: {
    fontSize: 9,
    color: '#8C97A6',
    marginLeft: 3,
  },
  dropdown: {
    position: 'absolute',
    top: 62,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E4E8EF',
    elevation: 5,
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    zIndex: 10,
  },
  dropdownItem: {
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  dropdownText: {
    fontSize: 13,
    color: '#1A2536',
  },
  dropdownTextActive: {
    color: '#2D68C4',
    fontWeight: '700',
  },
  submitButton: {
    width: '100%',
    minHeight: 54,
    backgroundColor: '#192A44',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#192A44',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  submitArrow: {
    fontSize: 22,
    color: '#FFFFFF',
    fontWeight: '400',
  },
  submitText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
