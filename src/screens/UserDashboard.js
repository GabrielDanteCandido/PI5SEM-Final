import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import ElderlyButton from '../components/ElderlyButton';
import { theme } from '../styles/theme';
import { getAllQuestionnaires, hasUserAnsweredQuestionnaire } from '../database/firebaseDatabase';

const UserDashboard = ({ navigation, route }) => {
  const { signOut, user } = useAuth();
  const [questionnaires, setQuestionnaires] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // PROTEÇÃO: Redirecionar para login se não estiver autenticado
  useEffect(() => {
    if (!user && !isLoggingOut) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    }
  }, [user, navigation, isLoggingOut]);

  useFocusEffect(
    React.useCallback(() => {
      // Só carregar se usuário estiver logado e não estiver fazendo logout
      if (user && user.id && !isLoggingOut) {
        loadAvailableQuestionnaires();
      }
    }, [user?.id, route?.params?.refresh, isLoggingOut])
  );

  // Função inline para verificar se usuário respondeu (bypass cache)
  const checkUserAnswer = async (userId, questionnaireId) => {
    // Não fazer requisição se estiver fazendo logout
    if (isLoggingOut || !userId) {
      return false;
    }
    
    try {
      console.log(`🔄 FUNÇÃO INLINE - Verificando ${userId} x ${questionnaireId}`);
      
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      
      const apiUrl = 'http://192.168.3.134:3000/api';
      const url = `${apiUrl}/users/${userId}/questionnaires/${questionnaireId}/answered`;
      
      console.log(`🌐 URL COMPLETA: ${url}`);
      
      const token = await AsyncStorage.getItem('@token') || await AsyncStorage.getItem('token');
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      
      console.log(`📡 Status da resposta: ${response.status}`);
      
      if (!response.ok) {
        console.error('❌ Resposta não OK:', response.status);
        return false;
      }
      
      const result = await response.json();
      console.log(`🔄 RESULTADO COMPLETO:`, JSON.stringify(result, null, 2));
      console.log(`🔄 RESULTADO INLINE: ${result.answered ? 'JÁ RESPONDEU' : 'DISPONÍVEL'}`);
      
      return result.answered === true;
    } catch (error) {
      console.error('🔄 ERRO INLINE:', error);
      return false;
    }
  };

  const loadAvailableQuestionnaires = async () => {
    // Não carregar se estiver fazendo logout ou usuário não logado
    if (isLoggingOut || !user || !user.id) {
      return;
    }
    
    try {
      setLoading(true);
      
      console.log('🔄 UserDashboard - Carregando questionários para user:', user?.id);
      
      // 1. Buscar todos os questionários ativos
      const allQuestionnaires = await getAllQuestionnaires();
      const activeQuestionnaires = allQuestionnaires.filter(q => 
        q.is_active !== false && q.questions && q.questions.length > 0
      );
      
      console.log('📋 Total de questionários ativos:', activeQuestionnaires.length);
      
      // 2. Filtrar os que o usuário NÃO respondeu
      const availableQuestionnaires = [];
      
      if (user && user.id) {
        for (const questionnaire of activeQuestionnaires) {
          console.log(`📋 Verificando questionário: ${questionnaire.title}`);
          
          // Usar função inline em vez da importada
          const hasAnswered = await checkUserAnswer(user.id, questionnaire.id);
          console.log(`🔍 Resultado: ${hasAnswered ? 'JÁ RESPONDIDO' : 'DISPONÍVEL'}`);
          
          if (!hasAnswered) {
            availableQuestionnaires.push({
              ...questionnaire,
              question_count: questionnaire.questions?.length || 0
            });
          }
        }
      } else {
        // Se não tem usuário logado, mostrar todos
        availableQuestionnaires.push(...activeQuestionnaires);
      }
      
      console.log('✅ Questionários disponíveis:', availableQuestionnaires.length);
      setQuestionnaires(availableQuestionnaires);
    } catch (error) {
      console.error('Erro ao carregar questionários:', error);
      // Só mostrar alerta se não estiver fazendo logout e for um erro real
      if (!isLoggingOut && user) {
        // Não mostrar alerta para erro 401 (vai redirecionar para login)
        if (!error.message.includes('401') && !error.message.includes('autenticação')) {
          Alert.alert('Erro', 'Não foi possível carregar os questionários');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sair',
      'Tem certeza que deseja sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Sair', 
          onPress: async () => {
            setIsLoggingOut(true);
            setQuestionnaires([]); // Limpar dados antes de sair
            await signOut();
          }, 
          style: 'destructive' 
        },
      ]
    );
  };

  const navigateToSurvey = (questionnaire) => {
    navigation.navigate('Survey', { questionnaire });
  };

  const renderQuestionnaireCard = ({ item }) => {
    return (
      <View style={styles.questionnaireCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.questionnaireTitle}>{item.title}</Text>
          <View style={styles.activeBadge}>
            <Text style={styles.activeText}>Disponível</Text>
          </View>
        </View>
        
        <Text style={styles.questionnaireDescription}>{item.description}</Text>
        
        <View style={styles.cardInfo}>
          <Text style={styles.infoText}>
            📅 Criado em: {new Date(item.created_at).toLocaleDateString('pt-BR')}
          </Text>
          <Text style={styles.infoText}>
            📝 {item.question_count || 0} questões
          </Text>
        </View>
        
        <View style={styles.cardActions}>
          <ElderlyButton
            title="Responder Pesquisa"
            onPress={() => navigateToSurvey(item)}
            style={styles.answerButton}
          />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoContainer}>
            <Image 
              source={require('../../assets/logo-sem-fundo.png')} 
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>VidaMais</Text>
            <Text style={styles.headerSubtitle}>Aplicativo de Pesquisas</Text>
          </View>
        </View>
        <ElderlyButton
          title="Sair"
          onPress={handleLogout}
          style={styles.logoutButton}
          size="small"
        />
      </View>

      {/* Conteúdo Principal */}
      <View style={styles.mainContent}>
        
        <Text style={styles.sectionTitle}>
          Pesquisas Disponíveis ({questionnaires.length})
        </Text>
        
        {questionnaires.length > 0 ? (
          <FlatList
            data={questionnaires}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderQuestionnaireCard}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
            refreshing={loading}
            onRefresh={loadAvailableQuestionnaires}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>🎉</Text>
            <Text style={styles.emptyStateText}>
              Parabéns! Você respondeu todas as pesquisas disponíveis
            </Text>
            <Text style={styles.emptyStateSubtext}>
              Volte mais tarde para verificar novas pesquisas
            </Text>
          </View>
        )}
      </View>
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
    backgroundColor: theme.colors.primary,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  logo: {
    width: 35,
    height: 35,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: theme.fonts.small,
    color: '#FFFFFF',
    opacity: 0.95,
  },
  logoutButton: {
    backgroundColor: 'red',
    minWidth: 50,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
  },
  mainContent: {
    flex: 1,
    padding: theme.spacing.md,
  },
  welcomeText: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.elderlyText,
    textAlign: 'center',
    marginBottom: theme.spacing.elderlyMedium,
    lineHeight: 24,
  },
  sectionTitle: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginBottom: theme.spacing.elderlyMedium,
  },
  listContainer: {
    paddingBottom: theme.spacing.md,
  },
  questionnaireCard: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.elderlyMedium,
    marginBottom: theme.spacing.elderlyMedium,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  questionnaireTitle: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  activeBadge: {
    backgroundColor: theme.colors.success,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: 16,
  },
  activeText: {
    fontSize: theme.fonts.elderlySmall,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  questionnaireDescription: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.elderlyMedium,
    lineHeight: 22,
  },
  cardInfo: {
    marginBottom: theme.spacing.elderlyMedium,
  },
  infoText: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
  },
  cardActions: {
    alignItems: 'center',
  },
  answerButton: {
    backgroundColor: theme.colors.tertiary, // Laranja para CTA
    minWidth: 200,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: theme.spacing.md,
  },
  emptyStateText: {
    fontSize: theme.fonts.elderlyMedium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
    fontWeight: 'bold',
  },
  emptyStateSubtext: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  answeredBadge: {
    backgroundColor: theme.colors.disabled,
  },
  answeredText: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.success,
    fontWeight: 'bold',
    marginTop: theme.spacing.xs,
  },
  disabledButton: {
    backgroundColor: theme.colors.disabled,
    opacity: 0.6,
  },
});

export default UserDashboard;