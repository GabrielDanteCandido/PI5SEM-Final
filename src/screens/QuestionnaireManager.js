import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  FlatList,
  Modal,
  TouchableWithoutFeedback,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import ElderlyButton from '../components/ElderlyButton';
import ElderlyInput from '../components/ElderlyInput';
import { theme } from '../styles/theme';
import {
  createQuestionnaire,
  getAllQuestionnaires,
  createQuestion,
  getQuestionsByQuestionnaire,
  getResponseStatistics,
  deleteQuestionnaire,
  getCurrentUser,
} from '../database/firebaseDatabase';

const QuestionnaireManager = ({ navigation }) => {
  const { user } = useAuth();
  const [questionnaires, setQuestionnaires] = useState([]);
  const [questionnaireQuestions, setQuestionnaireQuestions] = useState({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [selectedQuestionnaire, setSelectedQuestionnaire] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [questionType, setQuestionType] = useState('multiple_choice');
  const [options, setOptions] = useState(['']);
  const [loading, setLoading] = useState(false);

  // PROTEÇÃO: Redirecionar para login se não estiver autenticado ou não for admin
  useEffect(() => {
    if (!user) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } else if (user.role !== 'admin') {
      Alert.alert('Acesso Negado', 'Você não tem permissão para acessar esta área.');
      navigation.goBack();
    }
  }, [user, navigation]);

  useEffect(() => {
    loadQuestionnaires();
  }, []);

  const loadQuestionnaires = async () => {
    try {
      console.log('🔄 Carregando questionários...');
      
      // Verificar se o usuário está autenticado
      try {
        const currentUser = await getCurrentUser();
        if (!currentUser) {
          throw new Error('Usuário não autenticado');
        }
        console.log('👤 Usuário autenticado:', currentUser.username);
      } catch (authError) {
        console.error('❌ Erro de autenticação:', authError);
        Alert.alert('Erro de Autenticação', 'Você precisa fazer login novamente.');
        // navigation.navigate('Login'); // Comentado temporariamente para evitar erro de navegação
        return;
      }
      
      const data = await getAllQuestionnaires();
      console.log('✅ Questionários carregados:', data.length);
      setQuestionnaires(data);
      
      // 🔥 NOVA LÓGICA: Verificar questões embedded diretamente
      const questionsCheck = {};
      for (const q of data) {
        // Verificar se tem questões embedded no questionário
        const hasQuestions = q.questions && q.questions.length > 0;
        questionsCheck[q.id] = hasQuestions;
        console.log(`📝 Questionário ${q.title}: ${hasQuestions ? q.questions.length : 0} questões embedded`);
      }
      setQuestionnaireQuestions(questionsCheck);
      console.log('✅ Verificação de questões embedded concluída');
    } catch (error) {
      console.error('❌ Erro ao carregar questionários:', error);
      Alert.alert('Erro', `Não foi possível carregar os questionários: ${error.message}`);
    }
  };

  const handleCreateQuestionnaire = async () => {
    if (!title.trim()) {
      Alert.alert('Erro', 'Digite um título para o questionário');
      return;
    }

    setLoading(true);
    try {
      // Criar o questionário primeiro
      const questionnaireId = await createQuestionnaire(title, description);
      
      // Criar objeto temporário do questionário para usar no modal de perguntas
      const newQuestionnaire = {
        id: questionnaireId,
        title: title,
        description: description
      };

      // Limpar formulário de criação
      setTitle('');
      setDescription('');
      setShowCreateModal(false);
      
      // Redirecionar automaticamente para adicionar perguntas
      setSelectedQuestionnaire(newQuestionnaire);
      setShowQuestionModal(true);
      
      Alert.alert('Sucesso', 'Questionário criado! Agora adicione pelo menos uma pergunta.');
    } catch (error) {
      console.error('Erro ao criar questionário:', error);
      Alert.alert('Erro', 'Não foi possível criar o questionário');
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuestion = async () => {
    if (!questionText.trim()) {
      Alert.alert('Erro', 'Digite uma pergunta');
      return;
    }

    setLoading(true);
    try {
      const questionOptions = (questionType === 'multiple_choice') ? 
        options.filter(opt => opt.trim()) : null;
      
      console.log('🔥 Adicionando questão ao questionário:', selectedQuestionnaire.id);
      console.log('📝 Dados da questão:', { questionText, questionType, questionOptions });
      
      await createQuestion(
        selectedQuestionnaire.id,
        questionText,
        questionType,
        questionOptions,
        0,
        true
      );

      setQuestionText('');
      setOptions(['']);
      setShowQuestionModal(false);
      loadQuestionnaires(); // Recarregar para atualizar status
      Alert.alert('Sucesso', 'Pergunta adicionada com sucesso! Questionário ativo.');
    } catch (error) {
      console.error('Erro ao criar pergunta:', error);
      Alert.alert('Erro', 'Não foi possível criar a pergunta');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAddQuestion = () => {
    // 🔥 NOVA LÓGICA: Verificar questões embedded
    const hasQuestions = selectedQuestionnaire.questions && selectedQuestionnaire.questions.length > 0;
    
    if (!hasQuestions) {
      Alert.alert(
        'Atenção',
        'Este questionário ainda não possui perguntas. Adicione pelo menos uma pergunta antes de sair.',
        [{ text: 'OK' }]
      );
      return;
    }
    
    setQuestionText('');
    setOptions(['']);
    setShowQuestionModal(false);
  };

  const handleDeleteQuestionnaire = (questionnaire) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Tem certeza que deseja excluir o questionário "${questionnaire.title}"?\n\nEsta ação não pode ser desfeita e todas as perguntas e respostas relacionadas serão perdidas.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel'
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => confirmDeleteQuestionnaire(questionnaire.id)
        }
      ]
    );
  };

  const confirmDeleteQuestionnaire = async (questionnaireId) => {
    setLoading(true);
    try {
      const success = await deleteQuestionnaire(questionnaireId);
      if (success) {
        Alert.alert('Sucesso', 'Questionário excluído com sucesso');
        loadQuestionnaires(); // Recarregar a lista
      } else {
        Alert.alert('Erro', 'Não foi possível excluir o questionário');
      }
    } catch (error) {
      console.error('Erro ao excluir questionário:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao excluir o questionário');
    } finally {
      setLoading(false);
    }
  };

  const addOption = () => {
    setOptions([...options, '']);
  };

  const updateOption = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const removeOption = (index) => {
    if (options.length > 1) {
      const newOptions = options.filter((_, i) => i !== index);
      setOptions(newOptions);
    }
  };

  const renderQuestionnaire = ({ item }) => {
    const hasQuestions = questionnaireQuestions[item.id];
    
    return (
      <View style={styles.questionnaireCard}>
        <Text style={styles.questionnaireTitle}>{item.title}</Text>
        <Text style={styles.questionnaireDescription}>{item.description}</Text>
        <Text style={styles.questionnaireDate}>
          Criado em: {new Date(item.created_at).toLocaleDateString('pt-BR')}
        </Text>
        <Text style={styles.questionnaireStatus}>
          Status: {item.is_active ? 'Ativo' : 'Inativo'}
        </Text>
        
        {!hasQuestions && (
          <View style={styles.warningContainer}>
            <Text style={styles.warningText}>
              ⚠️ Este questionário não possui perguntas ainda
            </Text>
          </View>
        )}
        
        <View style={styles.cardButtons}>
          <ElderlyButton
            title="Adicionar Perguntas"
            onPress={() => {
              setSelectedQuestionnaire(item);
              setShowQuestionModal(true);
            }}
            style={[styles.cardButton, { backgroundColor: theme.colors.secondary }]}
            size="small"
          />
          <ElderlyButton
            title="Excluir"
            onPress={() => handleDeleteQuestionnaire(item)}
            style={[styles.cardButton, { backgroundColor: theme.colors.error }]}
            size="small"
          />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Gerenciar Questionários</Text>
        </View>
        <View style={styles.buttonContainer}>
          <ElderlyButton
            title="Novo"
            onPress={() => setShowCreateModal(true)}
            style={styles.addButton}
            size="small"
          />
        </View>
      </View>

      <FlatList
        data={questionnaires}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderQuestionnaire}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />

      {/* Modal para criar questionário */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent={true}
      >
        <KeyboardAvoidingView 
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={styles.modalContent}>
                  <Text style={styles.modalTitle}>Novo Questionário</Text>
                  
                  <ElderlyInput
                    label="Título"
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Digite o título do questionário"
                  />
                  
                  <ElderlyInput
                    label="Descrição"
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Digite uma descrição (opcional)"
                    multiline
                    numberOfLines={3}
                  />
                  
                  <View style={styles.modalButtons}>
                    <ElderlyButton
                      title="Cancelar"
                      onPress={() => setShowCreateModal(false)}
                      style={[styles.modalButton, { backgroundColor: theme.colors.disabled }]}
                    />
                    <ElderlyButton
                      title="Criar"
                      onPress={handleCreateQuestionnaire}
                      loading={loading}
                      style={styles.modalButton}
                    />
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal para adicionar pergunta */}
      <Modal
        visible={showQuestionModal}
        animationType="slide"
        transparent={true}
      >
        <KeyboardAvoidingView 
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={() => {}}>
                <ScrollView style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Adicionar Pergunta - {selectedQuestionnaire?.title}
            </Text>
            
            <ElderlyInput
              label="Pergunta"
              value={questionText}
              onChangeText={setQuestionText}
              placeholder="Digite a pergunta"
              multiline
              numberOfLines={2}
            />
            
            <Text style={styles.sectionTitle}>Tipo de Pergunta</Text>
            <View style={styles.typeButtons}>
              {[
                { key: 'multiple_choice', label: 'Múltipla Escolha' },
                { key: 'rating', label: 'Avaliação (1-5)' },
                { key: 'yes_no', label: 'Sim ou Não' },
                { key: 'text', label: 'Texto Livre' },
              ].map((type) => (
                <ElderlyButton
                  key={type.key}
                  title={type.label}
                  onPress={() => setQuestionType(type.key)}
                  style={[
                    styles.typeButton,
                    questionType === type.key && styles.typeButtonActive
                  ]}
                />
              ))}
            </View>
            
            {questionType === 'multiple_choice' && (
              <View style={styles.optionsSection}>
                <Text style={styles.sectionTitle}>Opções de Resposta</Text>
                {options.map((option, index) => (
                  <View key={index} style={styles.optionRow}>
                    <ElderlyInput
                      value={option}
                      onChangeText={(value) => updateOption(index, value)}
                      placeholder={`Opção ${index + 1}`}
                      style={styles.optionInput}
                    />
                    {options.length > 1 && (
                      <ElderlyButton
                        title="X"
                        onPress={() => removeOption(index)}
                        style={styles.removeButton}
                      />
                    )}
                  </View>
                ))}
                <ElderlyButton
                  title="Adicionar Opção"
                  onPress={addOption}
                  style={styles.addOptionButton}
                />
              </View>
            )}
            
            <View style={styles.modalButtons}>
              <ElderlyButton
                title="Cancelar"
                onPress={handleCancelAddQuestion}
                style={[styles.modalButton, { backgroundColor: theme.colors.disabled }]}
              />
              <ElderlyButton
                title="Adicionar"
                onPress={handleAddQuestion}
                loading={loading}
                style={styles.modalButton}
              />
            </View>
          </ScrollView>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.elderlyBackground,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
  },
  titleContainer: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  title: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    flexWrap: 'wrap',
  },
  buttonContainer: {
    flexShrink: 0,
  },
  addButton: {
    minWidth: 80,
    paddingHorizontal: theme.spacing.sm,
  },
  listContainer: {
    padding: theme.spacing.md,
  },
  questionnaireCard: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  questionnaireTitle: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginBottom: theme.spacing.sm,
  },
  questionnaireDescription: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  questionnaireDate: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  questionnaireStatus: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.success,
    fontWeight: 'bold',
    marginBottom: theme.spacing.md,
  },
  warningContainer: {
    backgroundColor: '#FFF3CD',
    borderColor: '#FFEAA7',
    borderWidth: 1,
    borderRadius: 8,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  warningText: {
    fontSize: theme.fonts.elderlySmall,
    color: '#856404',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  cardButtons: {
    flexDirection: 'column',
    gap: theme.spacing.xs,
  },
  cardButton: {
    width: '100%',
    paddingVertical: theme.spacing.xs,
    minHeight: 40,
  },
  modalContainer: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: theme.colors.background,
    margin: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: 12,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: theme.fonts.elderlyRegular,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: theme.spacing.md,
  },
  modalButton: {
    flex: 1,
    marginHorizontal: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.fonts.elderlyRegular,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginVertical: theme.spacing.md,
  },
  typeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  typeButton: {
    minWidth: '45%',
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.disabled,
  },
  typeButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  optionsSection: {
    marginTop: theme.spacing.md,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  optionInput: {
    flex: 1,
  },
  removeButton: {
    backgroundColor: theme.colors.error,
    minWidth: 40,
    marginLeft: theme.spacing.sm,
  },
  addOptionButton: {
    backgroundColor: theme.colors.secondary,
    marginTop: theme.spacing.sm,
  },
  // Novos estilos para criação com perguntas
  questionsSection: {
    marginTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.elderlyBorder,
    paddingTop: theme.spacing.md,
  },
  requiredText: {
    color: theme.colors.error,
    fontWeight: 'normal',
    fontSize: theme.fonts.elderlySmall,
  },
  questionItem: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  questionText: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.elderlyText,
    fontWeight: 'bold',
    marginBottom: theme.spacing.xs,
  },
  questionType: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
  },
  removeQuestionButton: {
    backgroundColor: theme.colors.error,
    alignSelf: 'flex-end',
    minWidth: 80,
  },
  addQuestionButton: {
    backgroundColor: theme.colors.primary,
    marginTop: theme.spacing.sm,
  },
  addQuestionForm: {
    backgroundColor: '#F8F9FA',
    padding: theme.spacing.md,
    borderRadius: 8,
    marginTop: theme.spacing.sm,
  },
  typeLabel: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.elderlyText,
    fontWeight: 'bold',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  typeButtonsSmall: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  typeButtonSmall: {
    minWidth: '48%',
    marginBottom: theme.spacing.xs,
    backgroundColor: theme.colors.disabled,
  },
  questionFormButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: theme.spacing.md,
  },
  questionFormButton: {
    flex: 1,
    marginHorizontal: theme.spacing.xs,
  },
});

export default QuestionnaireManager;