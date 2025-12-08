import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  FlatList,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import ElderlyButton from '../components/ElderlyButton';
import { theme } from '../styles/theme';
import {
  getAllQuestionnaires,
  getResponseStatistics,
} from '../database/firebaseDatabase';

const AdminDashboard = ({ navigation }) => {
  const { signOut, user } = useAuth();
  const [questionnaires, setQuestionnaires] = useState([]);
  const [statistics, setStatistics] = useState({});
  const [loading, setLoading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // PROTEÇÃO: Redirecionar para login se não estiver autenticado ou não for admin
  useEffect(() => {
    if (!user && !isLoggingOut) {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } else if (user && user.role !== 'admin' && !isLoggingOut) {
      Alert.alert(
        'Acesso Negado',
        'Você não tem permissão para acessar esta área.',
        [
          {
            text: 'OK',
            onPress: () => navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            })
          }
        ]
      );
    }
  }, [user, navigation, isLoggingOut]);

  useFocusEffect(
    React.useCallback(() => {
      // Só carregar se usuário estiver logado e não estiver fazendo logout
      if (user && user.role === 'admin' && !isLoggingOut) {
        loadDashboardData();
      }
    }, [user, isLoggingOut])
  );

  const loadDashboardData = async () => {
    // Não carregar se estiver fazendo logout ou usuário não logado
    if (isLoggingOut || !user) {
      return;
    }
    
    try {
      setLoading(true);
      const questionnaireData = await getAllQuestionnaires();
      setQuestionnaires(questionnaireData);

      // Carregar estatísticas para cada questionário
      const stats = {};
      for (const q of questionnaireData) {
        try {
          const stat = await getResponseStatistics(q.id);
          stats[q.id] = stat;
        } catch (error) {
          console.error(`Erro ao carregar estatísticas do questionário ${q.id}:`, error);
          stats[q.id] = { total_responses: 0 };
        }
      }
      setStatistics(stats);
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
      // Só mostrar alerta se não estiver fazendo logout
      if (!isLoggingOut && user) {
        if (!error.message.includes('401') && !error.message.includes('autenticação')) {
          Alert.alert('Erro', 'Não foi possível carregar os dados');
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
            setStatistics({});
            await signOut();
          }, 
          style: 'destructive' 
        },
      ]
    );
  };

  const renderQuestionnaireCard = ({ item }) => {
    const stats = statistics[item.id] || { total_responses: 0 };
    
    return (
      <View style={styles.questionnaireCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.questionnaireTitle}>{item.title}</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: item.is_active ? theme.colors.success : theme.colors.warning }
          ]}>
            <Text style={styles.statusText}>
              {item.is_active ? 'Ativo' : 'Inativo'}
            </Text>
          </View>
        </View>
        
        <Text style={styles.questionnaireDescription}>{item.description}</Text>
        
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.total_responses}</Text>
            <Text style={styles.statLabel}>Respostas</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {stats.avg_age ? Math.round(stats.avg_age) : 0}
            </Text>
            <Text style={styles.statLabel}>Idade Média</Text>
          </View>
        </View>
        
        <View style={styles.cardActions}>
          <View style={styles.adminInfo}>
            <Text style={styles.adminInfoText}>
              ℹ️ Use "Gerenciar" para editar este questionário
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Limpo */}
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
            <Text style={styles.headerSubtitle}>Painel Administrativo</Text>
          </View>
        </View>
        <ElderlyButton
          title="Sair"
          onPress={handleLogout}
          style={styles.logoutButton}
          size="small"
        />
      </View>

      {/* Conteúdo Principal - Lista de Questionários */}
      <View style={styles.mainContent}>
        <Text style={styles.sectionTitle}>
          Questionários Disponíveis ({questionnaires.length})
        </Text>
        
        {questionnaires.length > 0 ? (
          <FlatList
            data={questionnaires}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderQuestionnaireCard}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              Nenhum questionário encontrado
            </Text>
            <Text style={styles.emptyStateSubtext}>
              Use o menu "Gerenciar" para criar um novo
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Navigation com Ícones */}
      <View style={styles.bottomNavigation}>
        <View style={styles.navItem}>
          <ElderlyButton
            title="📝"
            onPress={() => navigation.navigate('QuestionnaireManager')}
            style={styles.navButton}
            textStyle={styles.navButtonText}
            size="small"
          />
          <Text style={styles.navLabel}>Gerenciar</Text>
        </View>
        
        <View style={styles.navItem}>
          <ElderlyButton
            title="📊"
            onPress={() => navigation.navigate('Reports')}
            style={styles.navButton}
            textStyle={styles.navButtonText}
            size="small"
          />
          <Text style={styles.navLabel}>Relatórios</Text>
        </View>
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
    backgroundColor: theme.colors.primary, // Verde VidaMais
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
    backgroundColor: 'red', // Cinza mais suave
    minWidth: 50,
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
  },
  mainContent: {
    flex: 1,
    padding: theme.spacing.md,
  },
  bottomNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.elderlyBorder,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  navItem: {
    alignItems: 'center',
    flex: 1,
  },
  navButton: {
    backgroundColor: theme.colors.primary,
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: theme.spacing.xs,
  },
  navButtonText: {
    fontSize: 24,
  },
  navLabel: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.elderlyText,
    textAlign: 'center',
    fontWeight: '600',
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
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    elevation: 2,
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
    marginRight: theme.spacing.md,
  },
  statusBadge: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: 16,
  },
  statusText: {
    fontSize: theme.fonts.elderlySmall,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  questionnaireDescription: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.elderlyMedium,
    lineHeight: 24,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.elderlyMedium,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: 8,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: theme.fonts.elderlyLarge,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  statLabel: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  adminInfo: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  adminInfoText: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  actionButton: {
    flex: 1,
    maxWidth: 200,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: theme.spacing.xl,
  },
  emptyStateText: {
    fontSize: theme.fonts.elderlyMedium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  emptyStateSubtext: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default AdminDashboard;