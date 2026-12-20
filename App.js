
import React, { useState, useEffect } from 'react';
import {
  View,
  StatusBar,
  StyleSheet,
  Text,
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  SafeAreaView,
  SafeAreaProvider,
} from 'react-native-safe-area-context';

import Header from './src/components/Header';
import BottomTabBar from './src/components/BottomTabBar';
import HomeScreen from './src/screens/HomeScreen';
import DiagnosisScreen from './src/screens/DiagnosisScreen';
import QuestionsScreen from './src/screens/QuestionsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import AuthScreen from './src/screens/AuthScreen';

import COLORS from './src/constants/colors';


const API_URL = Platform.OS === 'web'
  ? 'http://127.0.0.1:8000'
  : 'http://192.168.1.128:8000';


export default function App() {

  // ==========================================
  // АВТОРИЗАЦИЯ
  // ==========================================

  const [authToken, setAuthToken] = useState(null);
  const [authUser, setAuthUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);


  // ==========================================
  // СОСТОЯНИЕ ПРИЛОЖЕНИЯ
  // ==========================================

  const [activeTab, setActiveTab] = useState('Главная');
  const [diagnosisStep, setDiagnosisStep] = useState('form');

  const [diagnosisData, setDiagnosisData] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);

  const [history, setHistory] = useState([]);
  const [questionNumber, setQuestionNumber] = useState(1);

  const [diagnosisResult, setDiagnosisResult] = useState(null);
  const [diagnosisId, setDiagnosisId] = useState(null);

  const [isLoading, setIsLoading] = useState(false);


  // ==========================================
  // ДАННЫЕ ИСТОРИИ
  // ==========================================

  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [selectedHistoryItem, setSelectedHistoryItem] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);


  // ==========================================
  // ПРОВЕРКА АВТОРИЗАЦИИ ПРИ ЗАПУСКЕ
  // ==========================================

  useEffect(() => {

    const checkAuth = async () => {

      try {

        const savedToken = await AsyncStorage.getItem('auth_token');

        if (!savedToken) {
          return;
        }

        const response = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        });

        if (!response.ok) {
          await AsyncStorage.removeItem('auth_token');
          return;
        }

        const user = await response.json();

        setAuthToken(savedToken);
        setAuthUser(user);

      } catch (error) {

        console.log('Ошибка проверки авторизации:', error);

      } finally {

        setAuthChecking(false);

      }

    };

    checkAuth();

  }, []);


  // ==========================================
  // УСПЕШНЫЙ ВХОД ИЛИ РЕГИСТРАЦИЯ
  // ==========================================

  const handleAuthSuccess = async (token, user) => {

    try {

      await AsyncStorage.setItem('auth_token', token);

      setAuthToken(token);
      setAuthUser(user);

      setActiveTab('Главная');

    } catch (error) {

      Alert.alert(
        'Ошибка',
        'Не удалось сохранить данные авторизации'
      );

    }

  };


  // ==========================================
  // ВЫХОД ИЗ АККАУНТА
  // ==========================================

  const handleLogout = async () => {

    try {

      await AsyncStorage.removeItem('auth_token');

      setAuthToken(null);
      setAuthUser(null);

      setActiveTab('Главная');
      setDiagnosisStep('form');

      setDiagnosisData(null);
      setCurrentQuestion(null);

      setDiagnosisResult(null);
      setDiagnosisId(null);

      setHistory([]);
      setQuestionNumber(1);

      setHistoryItems([]);
      setSelectedHistoryItem(null);

      setHistoryError('');

    } catch (error) {

      Alert.alert('Ошибка', 'Не удалось выйти из аккаунта');

    }

  };


  // ==========================================
  // ЗАГРУЗКА ИСТОРИИ ИЗ БАЗЫ
  // ==========================================

  const loadHistory = async () => {

    if (!authToken) return;

    setHistoryLoading(true);
    setHistoryError('');

    try {

      const response = await fetch(
        `${API_URL}/diagnosis/history`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || 'Не удалось загрузить историю'
        );
      }

      setHistoryItems(result.diagnoses || []);

    } catch (error) {

      setHistoryError(error.message);

    } finally {

      setHistoryLoading(false);

    }

  };


  // ==========================================
  // ЗАГРУЗКА ИСТОРИИ ПРИ ОТКРЫТИИ ВКЛАДКИ
  // ==========================================

  useEffect(() => {

    if (authToken && activeTab === 'История') {
      loadHistory();
    }

  }, [activeTab, authToken]);


  // ==========================================
  // ОТКРЫТИЕ СОХРАНЁННОЙ ДИАГНОСТИКИ
  // ==========================================

  const openHistoryItem = async (item) => {

    if (!authToken) return;

    setDetailLoading(true);

    try {

      const response = await fetch(
        `${API_URL}/diagnosis/history/${item.id}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || 'Не удалось открыть диагностику'
        );
      }

      setSelectedHistoryItem(result);

    } catch (error) {

      Alert.alert('Ошибка', error.message);

    } finally {

      setDetailLoading(false);

    }

  };


  // ==========================================
  // НАЧАЛО ДИАГНОСТИКИ
  // ==========================================

  const startDiagnosis = async (data) => {

    if (!authToken) {
      Alert.alert('Ошибка', 'Необходимо войти в аккаунт');
      return;
    }

    setIsLoading(true);

    try {

      const response = await fetch(`${API_URL}/diagnosis/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          description: data.description,
          symptoms: data.symptoms,
          brand: data.car.brand,
          model: data.car.model,
          year: data.car.year,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || 'Не удалось начать диагностику'
        );
      }

      setDiagnosisData(data);
      setHistory([]);
      setQuestionNumber(1);

      setDiagnosisResult(null);
      setDiagnosisId(null);
      setCurrentQuestion(result);

      setDiagnosisStep('questions');

    } catch (error) {

      Alert.alert('Ошибка', error.message);

    } finally {

      setIsLoading(false);

    }

  };


  // ==========================================
  // ОТПРАВКА ОТВЕТА И ПОЛУЧЕНИЕ СЛЕДУЮЩЕГО
  // ==========================================

  const sendAnswer = async (answerData) => {

    if (!diagnosisData || !authToken) return;

    setIsLoading(true);

    const updatedHistory = [
      ...history,
      {
        question: answerData.question,
        answer: answerData.answer,
      },
    ];

    const nextNumber = questionNumber + 1;

    try {

      const response = await fetch(`${API_URL}/diagnosis/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          description: diagnosisData.description,
          symptoms: diagnosisData.symptoms,

          brand: diagnosisData.car.brand,
          model: diagnosisData.car.model,
          year: diagnosisData.car.year,

          history: updatedHistory,

          current_question: answerData.question,
          answer: answerData.answer,

          question_number: nextNumber,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || 'Не удалось обработать ответ'
        );
      }

      setHistory(updatedHistory);

      // Нейросеть завершила диагностику

      if (result.done === true) {

        setDiagnosisResult(result.result);
        setDiagnosisId(result.diagnosis_id || null);
        setDiagnosisStep('completed');

      }

      // Нейросеть подготовила следующий вопрос

      else {

        setCurrentQuestion(result);
        setQuestionNumber(nextNumber);

      }

    } catch (error) {

      Alert.alert('Ошибка', error.message);

    } finally {

      setIsLoading(false);

    }

  };


  // ==========================================
  // НОВАЯ ДИАГНОСТИКА
  // ==========================================

  const resetDiagnosis = () => {

    setDiagnosisData(null);
    setCurrentQuestion(null);

    setDiagnosisResult(null);
    setDiagnosisId(null);

    setHistory([]);
    setQuestionNumber(1);

    setDiagnosisStep('form');
    setActiveTab('Диагностика');

  };


  // ==========================================
  // ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК
  // ==========================================

  const handleTabPress = (tab) => {

    setActiveTab(tab);

    if (tab === 'История') {
      setSelectedHistoryItem(null);
    }

  };


  // ==========================================
  // ЭКРАНЫ ПРИЛОЖЕНИЯ
  // ==========================================

  const renderScreen = () => {

    switch (activeTab) {

      case 'Главная':

        return (
          <HomeScreen onNavigate={setActiveTab} />
        );


      case 'Диагностика':

        // Экран вопросов

        if (diagnosisStep === 'questions') {

          return (
            <QuestionsScreen
              question={currentQuestion}
              questionNumber={questionNumber}
              totalQuestions={4}

              onBack={() => {

                if (questionNumber === 1) {

                  setDiagnosisStep('form');

                } else {

                  setHistory((current) => current.slice(0, -1));
                  setQuestionNumber((current) => current - 1);

                }

              }}

              onNext={sendAnswer}
            />
          );

        }


        // Экран итогового заключения

        if (diagnosisStep === 'completed') {

          return (
            <ResultScreen
              result={diagnosisResult}
              vehicle={diagnosisData?.car}
              onRestart={resetDiagnosis}
              buttonTitle="Начать новую диагностику"
            />
          );

        }


        // Форма описания проблемы

        return (
          <DiagnosisScreen
            key={diagnosisStep}
            onBack={() => setActiveTab('Главная')}
            onContinue={startDiagnosis}
          />
        );


      case 'История':

        // Подробности выбранной диагностики

        if (selectedHistoryItem) {

          return (
            <ResultScreen
              result={selectedHistoryItem.result}
              vehicle={{
                brand: selectedHistoryItem.brand,
                model: selectedHistoryItem.model,
                year: selectedHistoryItem.year,
              }}
              onRestart={() => setSelectedHistoryItem(null)}
              buttonTitle="Вернуться к истории"
              createdAt={selectedHistoryItem.created_at}
              description={selectedHistoryItem.description}
            />
          );

        }


        // Список диагностик

        return (
          <HistoryScreen
            items={historyItems}
            loading={historyLoading}
            error={historyError}
            detailLoading={detailLoading}
            onRefresh={loadHistory}
            onOpen={openHistoryItem}
          />
        );


      case 'Профиль':

        return (
          <ProfileScreen
            token={authToken}
            apiUrl={API_URL}
            onLogout={handleLogout}
          />
        );


      default:

        return (
          <HomeScreen onNavigate={setActiveTab} />
        );

    }

  };


  // ==========================================
  // ОСНОВНОЙ ИНТЕРФЕЙС
  // ==========================================

  return (

    <SafeAreaProvider>

      <SafeAreaView
        style={styles.container}
        edges={['top', 'bottom']}
      >

        <StatusBar
          barStyle="dark-content"
          backgroundColor="#FFFFFF"
        />


        {/* Проверка авторизации */}

        {authChecking ? (

          <View style={styles.historyCentered}>

            <ActivityIndicator
              size="large"
              color={COLORS.blue}
            />

            <Text style={styles.historyInfo}>
              Проверяем авторизацию...
            </Text>

          </View>

        ) : !authToken ? (

          // Экран входа и регистрации

          <AuthScreen
            apiUrl={API_URL}
            onAuthSuccess={handleAuthSuccess}
          />

        ) : (

          // Основной интерфейс приложения

          <>

            <Header />

            <View style={styles.screen}>

              {renderScreen()}

              {isLoading && (

                <View style={styles.loadingOverlay}>

                  <ActivityIndicator
                    size="large"
                    color="#2788E8"
                  />

                  <Text style={styles.loadingTitle}>
                    Анализируем ответы
                  </Text>

                  <Text style={styles.loadingDescription}>
                    Нейросеть подготавливает следующий вопрос
                  </Text>

                </View>

              )}

            </View>

            <BottomTabBar
              activeTab={activeTab}
              onTabPress={handleTabPress}
            />

          </>

        )}

      </SafeAreaView>

    </SafeAreaProvider>

  );

}


// ==========================================
// ЭКРАН ИСТОРИИ ДИАГНОСТИКИ
// ==========================================

function HistoryScreen({
  items,
  loading,
  error,
  detailLoading,
  onRefresh,
  onOpen,
}) {

  if (loading && items.length === 0) {

    return (
      <View style={styles.historyCentered}>

        <ActivityIndicator
          size="large"
          color={COLORS.blue}
        />

        <Text style={styles.historyInfo}>
          Загружаем историю...
        </Text>

      </View>
    );

  }


  if (error && items.length === 0) {

    return (
      <View style={styles.historyCentered}>

        <Text style={styles.historyError}>
          Не удалось загрузить историю
        </Text>

        <Text style={styles.historyInfo}>
          {error}
        </Text>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onRefresh}
        >

          <Text style={styles.refreshButtonText}>
            Повторить
          </Text>

        </TouchableOpacity>

      </View>
    );

  }


  if (items.length === 0) {

    return (
      <View style={styles.historyCentered}>

        <View style={styles.emptyHistoryIcon}>
          <Text style={styles.emptyHistoryIconText}>
            ↻
          </Text>
        </View>

        <Text style={styles.emptyHistoryTitle}>
          История пока пуста
        </Text>

        <Text style={styles.emptyHistoryDescription}>
          Здесь будут отображаться завершённые диагностики ваших автомобилей.
        </Text>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={onRefresh}
        >

          <Text style={styles.refreshButtonText}>
            Обновить
          </Text>

        </TouchableOpacity>

      </View>
    );

  }


  return (
    <View style={styles.historyContainer}>

      <View style={styles.historyHeader}>

        <View>

          <Text style={styles.historyTitle}>
            История диагностики
          </Text>

          <Text style={styles.historySubtitle}>
            Сохранённые результаты проверок
          </Text>

        </View>

        <TouchableOpacity
          style={styles.historyRefresh}
          onPress={onRefresh}
          disabled={loading}
        >

          {loading ? (

            <ActivityIndicator
              size="small"
              color={COLORS.blue}
            />

          ) : (

            <Text style={styles.historyRefreshText}>
              ↻
            </Text>

          )}

        </TouchableOpacity>

      </View>


      <Text style={styles.historyCount}>
        Всего диагностик: {items.length}
      </Text>


      {error !== '' && (

        <Text style={styles.historySmallError}>
          Не удалось обновить список: {error}
        </Text>

      )}


      <ScrollView
        style={styles.historyScroll}
        contentContainerStyle={styles.historyList}
        showsVerticalScrollIndicator={false}
      >

        {items.map((item) => {

          const urgency = item.result?.urgency || 'Средняя';

          const urgencyColor =
            urgency === 'Высокая'
              ? '#D94848'
              : urgency === 'Низкая'
                ? '#269B69'
                : '#D18B26';

          const date = formatDate(item.created_at);

          return (

            <TouchableOpacity
              key={item.id}
              style={styles.historyCard}
              onPress={() => onOpen(item)}
              activeOpacity={0.8}
              disabled={detailLoading}
            >

              <View style={styles.historyCardTop}>

                <View style={styles.historyCarIcon}>
                  <Text style={styles.historyCarIconText}>
                    🚘
                  </Text>
                </View>

                <View style={styles.historyCarInfo}>

                  <Text style={styles.historyCarName}>
                    {[item.brand, item.model].filter(Boolean).join(' ') || 'Автомобиль'}
                  </Text>

                  <Text style={styles.historyCarYear}>
                    {item.year || 'Год не указан'}
                  </Text>

                </View>

                <Text style={styles.historyDate}>
                  {date}
                </Text>

              </View>


              <View style={styles.historyDivider} />


              <Text style={styles.historyProblemLabel}>
                Описание проблемы
              </Text>

              <Text
                style={styles.historyProblem}
                numberOfLines={2}
              >
                {item.description || 'Описание отсутствует'}
              </Text>


              <View style={styles.historyCardBottom}>

                <View
                  style={[
                    styles.historyUrgency,
                    { backgroundColor: urgencyColor + '18' }
                  ]}
                >

                  <View
                    style={[
                      styles.urgencyDot,
                      { backgroundColor: urgencyColor }
                    ]}
                  />

                  <Text
                    style={[
                      styles.historyUrgencyText,
                      { color: urgencyColor }
                    ]}
                  >
                    {urgency}
                  </Text>

                </View>

                <Text style={styles.historyOpenText}>
                  Подробнее →
                </Text>

              </View>

            </TouchableOpacity>

          );

        })}

      </ScrollView>

    </View>
  );

}


// ==========================================
// ФОРМАТИРОВАНИЕ ДАТЫ
// ==========================================

function formatDate(value) {

  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

}


// ==========================================
// ЭКРАН ИТОГОВОЙ ДИАГНОСТИКИ
// ==========================================

function ResultScreen({
  result,
  vehicle,
  onRestart,
  buttonTitle = 'Начать новую диагностику',
  createdAt,
  description,
}) {

  if (!result) {

    return (
      <View style={styles.placeholder}>

        <Text style={styles.placeholderTitle}>
          Результат не получен
        </Text>

        <Text style={styles.placeholderDescription}>
          Не удалось загрузить заключение диагностики.
        </Text>

        <TouchableOpacity
          style={styles.restartButton}
          onPress={onRestart}
        >

          <Text style={styles.restartButtonText}>
            Вернуться назад
          </Text>

        </TouchableOpacity>

      </View>
    );

  }


  const urgency = result.urgency || 'Средняя';

  const urgencyColor =
    urgency === 'Высокая'
      ? '#D94848'
      : urgency === 'Низкая'
        ? '#269B69'
        : '#D18B26';


  return (

    <ScrollView
      style={styles.resultScroll}
      contentContainerStyle={styles.resultContent}
      showsVerticalScrollIndicator={false}
    >

      <View style={styles.resultHeader}>

        <View style={styles.successIcon}>
          <Text style={styles.successIconText}>
            ✓
          </Text>
        </View>

        <Text style={styles.resultTitle}>
          Диагностика завершена
        </Text>

        <Text style={styles.resultSubtitle}>
          Нейросеть проанализировала описание проблемы и ваши ответы.
        </Text>

      </View>


      {/* Автомобиль */}

      {vehicle && (

        <View style={styles.resultCard}>

          <Text style={styles.sectionTitle}>
            Автомобиль
          </Text>

          <Text style={styles.resultText}>
            {[vehicle.brand, vehicle.model, vehicle.year]
              .filter(Boolean)
              .join(' ')}
          </Text>

          {createdAt && (

            <Text style={styles.historyDetailDate}>
              Дата диагностики: {formatDate(createdAt)}
            </Text>

          )}

        </View>

      )}


      {/* Исходное описание */}

      {description && (

        <View style={styles.resultCard}>

          <Text style={styles.sectionTitle}>
            Исходная проблема
          </Text>

          <Text style={styles.resultText}>
            {description}
          </Text>

        </View>

      )}


      {/* Краткое описание */}

      <View style={styles.resultCard}>

        <Text style={styles.sectionTitle}>
          Описание ситуации
        </Text>

        <Text style={styles.resultText}>
          {result.summary}
        </Text>

      </View>


      {/* Возможные причины */}

      <View style={styles.resultCard}>

        <Text style={styles.sectionTitle}>
          Возможные причины
        </Text>

        {result.possible_causes?.map((cause, index) => (

          <View
            key={index}
            style={styles.listItem}
          >

            <View style={styles.listDot} />

            <Text style={styles.listText}>
              {cause}
            </Text>

          </View>

        ))}

      </View>


      {/* Рекомендации */}

      <View style={styles.resultCard}>

        <Text style={styles.sectionTitle}>
          Рекомендации
        </Text>

        {result.recommendations?.map((recommendation, index) => (

          <View
            key={index}
            style={styles.listItem}
          >

            <View style={styles.recommendationNumber}>

              <Text style={styles.recommendationNumberText}>
                {index + 1}
              </Text>

            </View>

            <Text style={styles.listText}>
              {recommendation}
            </Text>

          </View>

        ))}

      </View>


      {/* Срочность */}

      <View style={styles.resultCard}>

        <Text style={styles.sectionTitle}>
          Срочность обращения
        </Text>

        <View
          style={[
            styles.urgencyBadge,
            { backgroundColor: urgencyColor + '18' }
          ]}
        >

          <View
            style={[
              styles.urgencyDot,
              { backgroundColor: urgencyColor }
            ]}
          />

          <Text
            style={[
              styles.urgencyText,
              { color: urgencyColor }
            ]}
          >
            {urgency}
          </Text>

        </View>

      </View>


      {/* Предупреждение */}

      <View style={styles.disclaimerCard}>

        <Text style={styles.disclaimerTitle}>
          Важно
        </Text>

        <Text style={styles.disclaimerText}>
          {result.disclaimer}
        </Text>

      </View>


      {/* Кнопка */}

      <TouchableOpacity
        style={styles.restartButton}
        onPress={onRestart}
        activeOpacity={0.85}
      >

        <Text style={styles.restartButtonText}>
          {buttonTitle}
        </Text>

      </TouchableOpacity>

    </ScrollView>

  );

}


// ==========================================
// СТИЛИ
// ==========================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  screen: {
    flex: 1,
  },


  // Загрузка

  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(248, 250, 253, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },

  loadingTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 16,
  },

  loadingDescription: {
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 25,
  },


  // История

  historyContainer: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 20,
  },

  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },

  historyTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
  },

  historySubtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 5,
  },

  historyRefresh: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  historyRefreshText: {
    fontSize: 25,
    color: COLORS.blue,
  },

  historyCount: {
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 15,
    marginBottom: 12,
  },

  historyScroll: {
    flex: 1,
  },

  historyList: {
    paddingBottom: 25,
  },

  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 16,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  historyCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  historyCarIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#EAF3FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  historyCarIconText: {
    fontSize: 23,
  },

  historyCarInfo: {
    flex: 1,
  },

  historyCarName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },

  historyCarYear: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 4,
  },

  historyDate: {
    fontSize: 11,
    color: COLORS.secondary,
  },

  historyDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },

  historyProblemLabel: {
    fontSize: 12,
    color: COLORS.secondary,
    marginBottom: 6,
  },

  historyProblem: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.text,
  },

  historyCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 15,
  },

  historyUrgency: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  historyUrgencyText: {
    fontSize: 12,
    fontWeight: '700',
  },

  historyOpenText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blue,
  },

  historyCentered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  historyInfo: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 13,
  },

  historyError: {
    fontSize: 18,
    fontWeight: '700',
    color: '#D94848',
    textAlign: 'center',
  },

  historySmallError: {
    fontSize: 12,
    color: '#D94848',
    marginBottom: 10,
  },

  emptyHistoryIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#EAF3FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  emptyHistoryIconText: {
    fontSize: 38,
    color: COLORS.blue,
  },

  emptyHistoryTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },

  emptyHistoryDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 10,
  },

  refreshButton: {
    backgroundColor: COLORS.blue,
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 20,
  },

  refreshButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },

  historyDetailDate: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 8,
  },


  // Результат диагностики

  resultScroll: {
    flex: 1,
  },

  resultContent: {
    padding: 20,
    paddingBottom: 35,
  },

  resultHeader: {
    alignItems: 'center',
    marginBottom: 24,
    paddingTop: 12,
  },

  successIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#E4F5ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },

  successIconText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#269B69',
  },

  resultTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },

  resultSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 10,
  },


  // Карточки результата

  resultCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 14,
  },

  resultText: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.text,
  },


  // Списки

  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 13,
  },

  listDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.blue,
    marginTop: 7,
    marginRight: 11,
  },

  listText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.text,
  },

  recommendationNumber: {
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: '#EAF3FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },

  recommendationNumberText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
  },


  // Срочность

  urgencyBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 20,
  },

  urgencyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },

  urgencyText: {
    fontSize: 14,
    fontWeight: '700',
  },


  // Предупреждение

  disclaimerCard: {
    backgroundColor: '#FFF8E9',
    borderRadius: 15,
    padding: 16,
    marginBottom: 20,
  },

  disclaimerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#9B6B19',
    marginBottom: 7,
  },

  disclaimerText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#80652F',
  },


  // Кнопка

  restartButton: {
    backgroundColor: COLORS.blue,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  restartButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },


  // Заглушки

  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  placeholderTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },

  placeholderDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.secondary,
    textAlign: 'center',
    marginTop: 12,
  },

});
