import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import ElderlyButton from '../components/ElderlyButton';
import ElderlyInput from '../components/ElderlyInput';
import { theme } from '../styles/theme';
import {
  getActiveQuestionnaires,
  getQuestionsByQuestionnaire,
  createResponse,
  saveAnswer,
  saveAnswersBatch,
  hasUserAnsweredQuestionnaire,
} from '../database/firebaseDatabase';

const SurveyScreen = ({ navigation, route }) => {
  const { user } = useAuth();
  const [questionnaires, setQuestionnaires] = useState([]);
  const [selectedQuestionnaire, setSelectedQuestionnaire] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [respondentInfo, setRespondentInfo] = useState({
    name: '',
    age: '',
  });
  const [loading, setLoading] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [hasAlreadyAnswered, setHasAlreadyAnswered] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState('');

  // Verificar se um questionário foi passado como parâmetro
  const questionnaireFromParams = route?.params?.questionnaire;

  // PROTEÇÃO: Redirecionar para login se não estiver autenticado
  useEffect(() => {
    if (!user) {
      Alert.alert(
        'Acesso Negado',
        'Você precisa estar logado para acessar a pesquisa.',
        [
          {
            text: 'Ir para Login',
            onPress: () => navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            })
          }
        ]
      );
    }
  }, [user, navigation]);

  useEffect(() => {
    // Só carregar se o usuário estiver autenticado
    if (!user) return;

    if (questionnaireFromParams) {
      // Se um questionário foi passado, iniciar diretamente com ele
      setShowIntro(false); // Pular a introdução imediatamente
      setSelectedQuestionnaire(questionnaireFromParams);
      setRespondentInfo({ name: 'Administrador', age: '' }); // Definir nome padrão
      loadQuestions(questionnaireFromParams);
    } else {
      // Senão, carregar lista de questionários
      loadQuestionnaires();
    }
  }, [questionnaireFromParams, user?.id]); // Adicionar user.id como dependência

  const loadQuestions = async (questionnaire) => {
    try {
      setLoading(true);
      
      // Verificar se o usuário já respondeu este questionário
      if (user && user.id) {
        const alreadyAnswered = await hasUserAnsweredQuestionnaire(user.id, questionnaire.id);
        setHasAlreadyAnswered(alreadyAnswered);
        
        if (alreadyAnswered) {
          Alert.alert(
            'Pesquisa já respondida',
            'Você já respondeu esta pesquisa anteriormente. Cada usuário pode responder apenas uma vez.',
            [
              {
                text: 'OK',
                onPress: () => navigation.goBack()
              }
            ]
          );
          return;
        }
      }
      
      const questionData = await getQuestionsByQuestionnaire(questionnaire.id);
      setQuestions(questionData);
      setCurrentQuestionIndex(0);
    } catch (error) {
      console.error('Erro ao carregar questões:', error);
      Alert.alert('Erro', 'Não foi possível carregar as questões');
    } finally {
      setLoading(false);
    }
  };

  const loadQuestionnaires = async () => {
    try {
      // Passar o ID do usuário para filtrar questionários já respondidos
      const data = await getActiveQuestionnaires(user?.id);
      setQuestionnaires(data);
    } catch (error) {
      console.error('Erro ao carregar questionários:', error);
    }
  };

  const startSurvey = async (questionnaire) => {
    if (!respondentInfo.name.trim()) {
      Alert.alert('Atenção', 'Por favor, digite seu nome');
      return;
    }

    setLoading(true);
    try {
      // Verificar se o usuário já respondeu este questionário
      if (user && user.id) {
        const alreadyAnswered = await hasUserAnsweredQuestionnaire(user.id, questionnaire.id);
        if (alreadyAnswered) {
          Alert.alert(
            'Pesquisa já respondida',
            'Você já respondeu esta pesquisa anteriormente. Cada usuário pode responder apenas uma vez.',
            [{ text: 'OK' }]
          );
          setLoading(false);
          return;
        }
      }

      const questionData = await getQuestionsByQuestionnaire(questionnaire.id);
      setQuestions(questionData);
      setSelectedQuestionnaire(questionnaire);
      setShowIntro(false);
      setCurrentQuestionIndex(0);
    } catch (error) {
      console.error('Erro ao carregar questões:', error);
      Alert.alert('Erro', 'Não foi possível carregar as questões');
    } finally {
      setLoading(false);
    }
  };

  const continueWithoutInfo = () => {
    if (selectedQuestionnaire && questions.length > 0) {
      setShowIntro(false);
      setCurrentQuestionIndex(0);
    }
  };

  const handleAnswer = (answer) => {
    const currentQuestion = questions[currentQuestionIndex];
    setAnswers({
      ...answers,
      [currentQuestion.id]: answer,
    });

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      // Última questão - salvar respostas
      submitSurvey(answer);
    }
  };

  const submitSurvey = async (lastAnswer = null) => {
    // Mostrar modal de envio imediatamente
    setIsSubmitting(true);
    setSubmitProgress('Preparando envio...');
    
    try {
      console.log('🚀 Iniciando submissão da pesquisa...');
      
      // Incluir última resposta se fornecida
      const finalAnswers = lastAnswer ? {
        ...answers,
        [questions[currentQuestionIndex].id]: lastAnswer
      } : answers;

      console.log('📝 Respostas finais:', finalAnswers);

      // Criar resposta
      setSubmitProgress('Registrando participação...');
      console.log('📝 Criando sessão de resposta...');
      const responseId = await createResponse(
        selectedQuestionnaire.id,
        respondentInfo.name || 'Anônimo',
        respondentInfo.age ? parseInt(respondentInfo.age) : null,
        user ? user.id : null
      );

      console.log('✅ Sessão criada:', responseId);

      // Preparar todas as respostas para envio em batch
      setSubmitProgress('Enviando respostas...');
      console.log('💾 Preparando respostas para envio em batch...');
      
      const answersToSave = [];
      
      for (const [questionId, answer] of Object.entries(finalAnswers)) {
        const question = questions.find(q => q.id === questionId);
        
        if (!question) {
          console.warn(`⚠️ Questão não encontrada para ID: ${questionId}`);
          continue;
        }
        
        let answerText = answer;
        let answerValue = null;

        if (question.type === 'rating') {
          answerValue = parseInt(answer);
          answerText = `${answer} estrelas`;
        } else if (question.type === 'yes_no') {
          answerValue = answer === 'Sim' ? 1 : 0;
        }

        answersToSave.push({
          questionId,
          answerText,
          answerValue
        });
      }

      // Enviar todas as respostas em batch (uma única requisição)
      console.log(`💾 Enviando ${answersToSave.length} respostas em batch...`);
      await saveAnswersBatch(responseId, answersToSave);

      console.log('✅ Todas as respostas foram salvas!');
      setSubmitProgress('Concluído!');
      
      // Pequeno delay para mostrar "Concluído!" antes de fechar
      await new Promise(resolve => setTimeout(resolve, 500));
      setIsSubmitting(false);

      Alert.alert(
        'Obrigado! 😊',
        'Sua resposta foi registrada com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => {
              // Se veio do admin, voltar para o dashboard
              if (questionnaireFromParams) {
                navigation.goBack();
              } else {
                // Resetar tudo para permitir nova pesquisa
                setSelectedQuestionnaire(null);
                setQuestions([]);
                setCurrentQuestionIndex(0);
                setAnswers({});
                setRespondentInfo({ name: '', age: '' });
                setShowIntro(true);
                // Recarregar lista de questionários após um pequeno delay
                setTimeout(() => {
                  loadQuestionnaires();
                }, 1000);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('❌ Erro completo ao salvar respostas:', error);
      console.error('❌ Stack trace:', error.stack);
      setIsSubmitting(false);
      Alert.alert(
        'Erro', 
        `Não foi possível salvar suas respostas.\n\nDetalhes: ${error.message}`
      );
    }
  };

  const goToPreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const renderIntro = () => (
    <ScrollView contentContainerStyle={styles.introContainer}>
      <Text style={styles.welcomeTitle}>Bem-vindo! 👋</Text>
      <Text style={styles.welcomeSubtitle}>
        Sua opinião é muito importante para nós!
      </Text>

      <View style={styles.infoForm}>
        <ElderlyInput
          label="Seu nome"
          value={respondentInfo.name}
          onChangeText={(text) => setRespondentInfo({ ...respondentInfo, name: text })}
          placeholder="Digite seu nome"
        />

        <ElderlyInput
          label="Sua idade (opcional)"
          value={respondentInfo.age}
          onChangeText={(text) => setRespondentInfo({ ...respondentInfo, age: text })}
          placeholder="Digite sua idade"
          keyboardType="numeric"
        />
      </View>

      {/* Se veio de um questionário específico */}
      {questionnaireFromParams ? (
        <View style={styles.singleQuestionnaireContainer}>
          <Text style={styles.sectionTitle}>Pesquisa:</Text>
          <View style={styles.questionnaireCard}>
            <Text style={styles.questionnaireTitle}>{questionnaireFromParams.title}</Text>
            {questionnaireFromParams.description && (
              <Text style={styles.questionnaireDescription}>
                {questionnaireFromParams.description}
              </Text>
            )}
            <View style={styles.buttonRow}>
              <ElderlyButton
                title="INICIAR PESQUISA"
                onPress={() => startSurvey(questionnaireFromParams)}
                variant="primary"
                size="medium"
                loading={loading}
                style={styles.actionButton}
              />
              <ElderlyButton
                title="CONTINUAR SEM DADOS"
                onPress={continueWithoutInfo}
                variant="secondary"
                size="medium"
                style={styles.actionButton}
              />
            </View>
          </View>
        </View>
      ) : (
        /* Lista de questionários disponíveis */
        <>
          <Text style={styles.sectionTitle}>Pesquisas disponíveis:</Text>
          {questionnaires.map((questionnaire) => (
            <TouchableOpacity
              key={questionnaire.id}
              style={styles.questionnaireCard}
              onPress={() => startSurvey(questionnaire)}
              disabled={loading}
            >
              <Text style={styles.questionnaireTitle}>{questionnaire.title}</Text>
              {questionnaire.description && (
                <Text style={styles.questionnaireDescription}>
                  {questionnaire.description}
                </Text>
              )}
              <ElderlyButton
                title="INICIAR PESQUISA"
                onPress={() => startSurvey(questionnaire)}
                variant="primary"
                size="medium"
                loading={loading}
              />
            </TouchableOpacity>
          ))}

          {questionnaires.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                Não há pesquisas disponíveis no momento.
              </Text>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );

  const renderQuestion = () => {
    // Verificar se há questões e se o índice atual é válido
    if (!questions || questions.length === 0) {
      return (
        <View style={styles.questionContainer}>
          <Text style={styles.questionText}>Nenhuma questão encontrada...</Text>
        </View>
      );
    }

    if (currentQuestionIndex >= questions.length) {
      return (
        <View style={styles.questionContainer}>
          <Text style={styles.questionText}>Índice de questão inválido...</Text>
        </View>
      );
    }

    const currentQuestion = questions[currentQuestionIndex];
    
    // Verificar se a questão atual existe
    if (!currentQuestion) {
      return (
        <View style={styles.questionContainer}>
          <Text style={styles.questionText}>Questão não encontrada...</Text>
        </View>
      );
    }

    const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

    return (
      <View style={styles.questionContainer}>
        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            Pergunta {currentQuestionIndex + 1} de {questions.length}
          </Text>
        </View>

        {/* Question */}
        <View style={styles.questionCard}>
          <Text style={styles.questionText}>{currentQuestion.text}</Text>

          {/* Answer Options */}
          {currentQuestion.type === 'multiple_choice' && (
            <View style={styles.optionsContainer}>
              {/* Verificar se é uma escala numérica (0-10, 1-5, etc.) */}
              {(() => {
                const options = currentQuestion.options || [];
                // Melhorar detecção: verificar se são números (com trim para remover espaços)
                const isNumericScale = options.length > 5 && 
                  options.every(opt => {
                    const trimmed = String(opt).trim();
                    return trimmed !== '' && !isNaN(Number(trimmed));
                  });
                
                console.log('🔢 Opções:', options);
                console.log('🔢 É escala numérica?', isNumericScale);
                
                if (isNumericScale) {
                  // Renderizar como escala numérica compacta em GRID
                  return (
                    <View style={styles.numericScaleContainer}>
                      <View style={styles.scaleLabelsContainer}>
                        <Text style={styles.scaleLabel}>👎 Pior</Text>
                        <Text style={styles.scaleLabel}>Melhor 👍</Text>
                      </View>
                      <View style={styles.numericButtonsGrid}>
                        {options.map((option, index) => (
                          <TouchableOpacity
                            key={index}
                            style={styles.numericButton}
                            onPress={() => handleAnswer(String(option).trim())}
                          >
                            <Text style={styles.numericButtonText}>{String(option).trim()}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  );
                } else if (options.length > 4) {
                  // Muitas opções de texto - usar botões menores em grid
                  return (
                    <View style={styles.manyOptionsGrid}>
                      {options.map((option, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.gridOptionButton}
                          onPress={() => handleAnswer(option)}
                        >
                          <Text style={styles.gridOptionText}>{option}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  );
                } else {
                  // Renderizar como botões normais para poucas opções
                  return options.map((option, index) => (
                    <ElderlyButton
                      key={index}
                      title={option}
                      onPress={() => handleAnswer(option)}
                      variant="secondary"
                      size="large"
                      style={styles.optionButton}
                    />
                  ));
                }
              })()}
            </View>
          )}

          {currentQuestion.type === 'yes_no' && (
            <View style={styles.yesNoContainer}>
              <ElderlyButton
                title="SIM ✓"
                onPress={() => handleAnswer('Sim')}
                variant="success"
                size="large"
                style={styles.yesNoButton}
              />
              <ElderlyButton
                title="NÃO ✗"
                onPress={() => handleAnswer('Não')}
                variant="danger"
                size="large"
                style={styles.yesNoButton}
              />
            </View>
          )}

          {currentQuestion.type === 'rating' && (
            <View style={styles.ratingContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  style={styles.starButton}
                  onPress={() => handleAnswer(star.toString())}
                >
                  <Text style={styles.starText}>{'⭐'.repeat(star)}</Text>
                  <Text style={styles.starLabel}>{star}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {currentQuestion.type === 'text' && (
            <View style={styles.textInputContainer}>
              <ElderlyInput
                placeholder="Digite sua resposta"
                value={answers[currentQuestion.id] || ''}
                onChangeText={(text) => {
                  setAnswers({
                    ...answers,
                    [currentQuestion.id]: text,
                  });
                }}
                multiline
                numberOfLines={4}
              />
              <ElderlyButton
                title="PRÓXIMA"
                onPress={() => handleAnswer(answers[currentQuestion.id] || '')}
                variant="primary"
                size="large"
                disabled={!answers[currentQuestion.id]}
              />
            </View>
          )}
        </View>

        {/* Navigation */}
        <View style={styles.navigationContainer}>
          {currentQuestionIndex > 0 && (
            <ElderlyButton
              title="← ANTERIOR"
              onPress={goToPreviousQuestion}
              variant="secondary"
              size="medium"
              style={styles.navButton}
            />
          )}
        </View>
      </View>
    );
  };

  // Modal de envio de respostas
  const renderSubmittingModal = () => (
    <Modal
      visible={isSubmitting}
      transparent={true}
      animationType="fade"
    >
      <View style={styles.modalOverlay}>
        <View style={styles.submittingModal}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.submittingTitle}>Enviando Respostas</Text>
          <Text style={styles.submittingText}>{submitProgress}</Text>
          <Text style={styles.submittingHint}>Por favor, aguarde...</Text>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      {renderSubmittingModal()}
      {showIntro ? renderIntro() : renderQuestion()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.elderlyBackground,
  },
  introContainer: {
    flexGrow: 1,
    padding: theme.spacing.lg,
  },
  welcomeTitle: {
    fontSize: theme.fonts.elderlyLarge,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  welcomeSubtitle: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  infoForm: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginBottom: theme.spacing.md,
  },
  questionnaireCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.xlarge,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    ...theme.shadow.medium,
  },
  questionnaireTitle: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginBottom: theme.spacing.sm,
  },
  questionnaireDescription: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  emptyStateText: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  questionContainer: {
    flex: 1,
    padding: theme.spacing.lg,
  },
  progressContainer: {
    marginBottom: theme.spacing.lg,
  },
  progressBar: {
    height: 12,
    backgroundColor: theme.colors.surface,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.elderlyPrimary,
  },
  progressText: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  questionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: theme.borderRadius.xlarge,
    padding: theme.spacing.lg,
    ...theme.shadow.large,
  },
  questionText: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  optionsContainer: {
    marginTop: theme.spacing.md,
  },
  optionButton: {
    marginBottom: theme.spacing.md,
  },
  // Estilos para escala numérica (0-10)
  numericScaleContainer: {
    marginTop: theme.spacing.md,
  },
  scaleLabelsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
    paddingHorizontal: 5,
  },
  scaleLabel: {
    fontSize: theme.fonts.small || 14,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  numericButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  numericButtonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  numericButton: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: theme.colors.elderlySecondary, // Laranja do tema
    justifyContent: 'center',
    alignItems: 'center',
    margin: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  numericButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  // Grid para muitas opções de texto
  manyOptionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: theme.spacing.sm,
  },
  gridOptionButton: {
    backgroundColor: theme.colors.elderlySecondary, // Laranja do tema
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    margin: 5,
    minWidth: 70,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  gridOptionText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  yesNoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: theme.spacing.lg,
  },
  yesNoButton: {
    flex: 0.45,
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: theme.spacing.lg,
    flexWrap: 'wrap',
  },
  starButton: {
    alignItems: 'center',
    padding: theme.spacing.md,
    minWidth: 60,
  },
  starText: {
    fontSize: theme.fonts.elderlyLarge,
    marginBottom: theme.spacing.sm,
  },
  starLabel: {
    fontSize: theme.fonts.elderlyRegular,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
  },
  textInputContainer: {
    marginTop: theme.spacing.md,
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.lg,
  },
  navButton: {
    flex: 0.45,
  },
  singleQuestionnaireContainer: {
    marginTop: theme.spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: theme.spacing.sm,
  },
  // Estilos do Modal de Envio
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submittingModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    width: '85%',
    maxWidth: 350,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  submittingTitle: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  submittingText: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.elderlyText,
    textAlign: 'center',
    marginBottom: 10,
  },
  submittingHint: {
    fontSize: theme.fonts.small,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default SurveyScreen;