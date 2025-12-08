import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  FlatList,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useAuth } from '../context/AuthContext';
import ElderlyButton from '../components/ElderlyButton';
import { theme } from '../styles/theme';
import {
  getAllQuestionnaires,
  getQuestionsByQuestionnaire,
  getQuestionStatistics,
  exportResponsesToCSV,
} from '../database/firebaseDatabase';

const { width } = Dimensions.get('window');

const ReportsScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [questionnaires, setQuestionnaires] = useState([]);
  const [selectedQuestionnaire, setSelectedQuestionnaire] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionStats, setQuestionStats] = useState({});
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
      const data = await getAllQuestionnaires();
      setQuestionnaires(data);
      if (data.length > 0) {
        setSelectedQuestionnaire(data[0]);
        loadQuestionnaireData(data[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar questionários:', error);
      Alert.alert('Erro', 'Não foi possível carregar os questionários');
    }
  };

  const loadQuestionnaireData = async (questionnaire) => {
    try {
      setLoading(true);
      console.log(`📊 Carregando dados do questionário: ${questionnaire.title}`);
      
      // Carregar perguntas
      try {
        console.log('📝 Carregando perguntas...');
        const questionsList = await getQuestionsByQuestionnaire(questionnaire.id);
        setQuestions(questionsList);
        console.log(`✅ ${questionsList.length} perguntas carregadas`);
        
        // Marcar que temos dados para exibir
        setStatistics({ loaded: true });
        
        // Carregar estatísticas por pergunta
        console.log('📊 Carregando estatísticas por pergunta...');
        const questionStatsData = {};
        for (const question of questionsList) {
          try {
            const questionStat = await getQuestionStatistics(question.id);
            questionStatsData[question.id] = questionStat;
            console.log(`✅ Estatísticas da pergunta ${question.id} carregadas`);
          } catch (questionError) {
            console.warn(`⚠️ Erro nas estatísticas da pergunta ${question.id}:`, questionError);
            questionStatsData[question.id] = { statistics: [] }; // Dados vazios em caso de erro
          }
        }
        setQuestionStats(questionStatsData);
        console.log('✅ Todas as estatísticas carregadas');
        
      } catch (questionsError) {
        console.error('❌ Erro ao carregar perguntas:', questionsError);
        Alert.alert('Erro', `Erro ao carregar perguntas: ${questionsError.message}`);
        return;
      }
      
    } catch (error) {
      console.error('❌ Erro geral ao carregar dados:', error);
      Alert.alert('Erro', `Erro geral: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    if (!selectedQuestionnaire) {
      Alert.alert('Erro', 'Selecione um questionário');
      return;
    }

    try {
      setLoading(true);
      const csvContent = await exportResponsesToCSV(selectedQuestionnaire.id);
      
      const fileName = `respostas_${selectedQuestionnaire.title.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().getTime()}.csv`;
      const fileUri = FileSystem.documentDirectory + fileName;
      
      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Alert.alert('Sucesso', `Arquivo salvo em: ${fileUri}`);
      }
      
    } catch (error) {
      console.error('Erro ao exportar:', error);
      Alert.alert('Erro', 'Não foi possível exportar os dados');
    } finally {
      setLoading(false);
    }
  };

  const chartConfig = {
    backgroundColor: theme.colors.background,
    backgroundGradientFrom: theme.colors.background,
    backgroundGradientTo: theme.colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`, // Verde escuro melhorado
    labelColor: (opacity = 1) => `rgba(66, 66, 66, ${opacity})`, // Cinza escuro
    style: {
      borderRadius: 16,
    },
    propsForLabels: {
      fontSize: theme.fonts.small,
    },
  };

  const generatePieChartData = (questionId) => {
    const questionData = questionStats[questionId] || {};
    const stats = questionData.statistics || [];
    
    console.log(`📊 Gerando dados do gráfico para questão ${questionId}:`, stats);
    
    // Paleta harmoniosa com as novas cores
    const colors = ['#2E7D32', '#F57C00', '#4A90E2', '#A5D6A7', '#8E24AA', '#FFD54F'];
    
    return stats.map((stat, index) => ({
      name: stat.response, // Nome simples já que não haverá legenda lateral
      population: stat.count,
      color: colors[index % colors.length],
    }));
  };

  const generateBarChartData = (questionId) => {
    const questionData = questionStats[questionId] || {};
    const stats = questionData.statistics || [];
    
    console.log(`📊 Gerando dados do gráfico de barras para questão ${questionId}:`, stats);
    
    // Preparar labels (respostas) e dados (contagens)
    const labels = stats.map(stat => {
      let label = stat.response;
      // Encurtar labels muito longos
      if (label.length > 15) {
        label = label.substring(0, 12) + '...';
      }
      return label;
    });
    
    const data = stats.map(stat => stat.count);
    
    return {
      labels: labels,
      datasets: [{
        data: data,
        colors: stats.map((_, idx) => {
          const colorPalette = [
            (opacity = 1) => `rgba(46, 125, 50, ${opacity})`,    // Verde
            (opacity = 1) => `rgba(245, 124, 0, ${opacity})`,    // Laranja
            (opacity = 1) => `rgba(74, 144, 226, ${opacity})`,   // Azul
            (opacity = 1) => `rgba(165, 214, 167, ${opacity})`,  // Verde claro
            (opacity = 1) => `rgba(142, 36, 170, ${opacity})`,   // Roxo
            (opacity = 1) => `rgba(255, 213, 79, ${opacity})`,   // Amarelo
          ];
          return colorPalette[idx % colorPalette.length];
        })
      }]
    };
  };

  const renderQuestionChart = ({ item, index }) => {
    const questionData = questionStats[item.id] || {};
    const stats = questionData.statistics || [];
    
    console.log(`📊 Renderizando gráfico para questão ${item.id}:`, {
      questionData,
      stats,
      totalResponses: questionData.totalResponses
    });
    
    if (stats.length === 0) {
      return (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>{item.text}</Text>
          <Text style={styles.noDataText}>Nenhuma resposta encontrada</Text>
        </View>
      );
    }

    if (item.type === 'rating' || item.type === 'multiple_choice') {
      const barData = generateBarChartData(item.id);
      
      return (
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>{item.text}</Text>
          <View style={styles.barChartWrapper}>
            <BarChart
              data={barData}
              width={width - 60}
              height={280}
              chartConfig={{
                backgroundColor: theme.colors.background,
                backgroundGradientFrom: theme.colors.background,
                backgroundGradientTo: theme.colors.background,
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`,
                labelColor: (opacity = 1) => theme.colors.elderlyText,
                style: {
                  borderRadius: 16,
                },
                barPercentage: 0.7,
                propsForLabels: {
                  fontSize: theme.fonts.elderlySmall,
                },
              }}
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
              fromZero
              showValuesOnTopOfBars
              withInnerLines={false}
            />
          </View>
          <Text style={styles.chartSubtitle}>
            Total de respostas: {questionData.totalResponses || 0}
          </Text>
          
          {/* Legenda detalhada */}
          <View style={styles.legendContainer}>
            <Text style={styles.legendTitle}>Detalhamento das Respostas:</Text>
            {stats.map((stat, idx) => {
              // Melhorar a formatação da resposta na legenda também
              let displayResponse = stat.response;
              
              if (displayResponse && displayResponse.includes('estrela')) {
                displayResponse = displayResponse; // Manter como está
              } else if (!isNaN(stat.response) && parseInt(stat.response) <= 5) {
                displayResponse = `⭐ Avaliação ${stat.response} de 5`;
              }
              
              return (
                <View key={idx} style={styles.legendRow}>
                  <View 
                    style={[
                      styles.legendColorBox, 
                      { backgroundColor: '#2E7D32' }
                    ]} 
                  />
                  <Text style={styles.legendText}>
                    <Text style={styles.legendResponse}>{displayResponse}</Text>
                    <Text style={styles.legendCount}> • {stat.count} {stat.count === 1 ? 'resposta' : 'respostas'}</Text>
                    <Text style={styles.legendPercentage}> • {stat.percentage}%</Text>
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      );
    }

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>{item.text}</Text>
        <Text style={styles.chartSubtitle}>
          Total de respostas: {questionData.totalResponses || 0}
        </Text>
        <View style={styles.statisticsContainer}>
          {stats.map((stat, idx) => {
            // Melhorar a formatação da resposta
            let displayResponse = stat.response;
            
            if (displayResponse && displayResponse.includes('estrela')) {
              displayResponse = displayResponse; // Manter como está
            } else if (!isNaN(stat.response) && parseInt(stat.response) <= 5) {
              displayResponse = `⭐ Avaliação ${stat.response} de 5`;
            }
            
            return (
              <View key={idx} style={styles.statRow}>
                <View style={styles.statResponseContainer}>
                  <Text style={styles.statResponseLabel}>Resposta:</Text>
                  <Text style={styles.statResponseValue}>{displayResponse}</Text>
                </View>
                <View style={styles.statCountContainer}>
                  <Text style={styles.statCountLabel}>Quantidade:</Text>
                  <Text style={styles.statCountValue}>{stat.count}</Text>
                </View>
                <View style={styles.statPercentageContainer}>
                  <Text style={styles.statPercentageValue}>{stat.percentage}%</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Relatórios e Estatísticas</Text>
        </View>
        <View style={styles.buttonContainer}>
          <ElderlyButton
            title="Exportar"
            onPress={handleExportCSV}
            loading={loading}
            style={styles.exportButton}
            size="small"
          />
        </View>
      </View>

      {questionnaires.length > 0 && (
        <View style={styles.selectorContainer}>
          <Text style={styles.selectorLabel}>Questionário:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {questionnaires.map((q) => (
              <ElderlyButton
                key={q.id}
                title={q.title}
                onPress={() => {
                  setSelectedQuestionnaire(q);
                  loadQuestionnaireData(q);
                }}
                style={[
                  styles.selectorButton,
                  selectedQuestionnaire?.id === q.id && styles.selectorButtonActive
                ]}
                size="small"
              />
            ))}
          </ScrollView>
        </View>
      )}

      {selectedQuestionnaire && statistics && questions.length > 0 && (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Gráficos por Pergunta */}
          <View style={styles.chartsSection}>
            <Text style={styles.sectionTitle}>Análise por Pergunta</Text>
            <FlatList
              data={questions}
              keyExtractor={(item) => item.id.toString()}
              renderItem={renderQuestionChart}
              scrollEnabled={false}
            />
          </View>
        </ScrollView>
      )}

      {(!selectedQuestionnaire || !statistics) && !loading && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            Selecione um questionário para ver os relatórios
          </Text>
        </View>
      )}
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
  exportButton: {
    backgroundColor: theme.colors.tertiary, // Laranja para CTA
    minWidth: 80,
    paddingHorizontal: theme.spacing.sm,
  },
  selectorContainer: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.disabled,
  },
  selectorLabel: {
    fontSize: theme.fonts.elderlyRegular,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginBottom: theme.spacing.md,
  },
  selectorButton: {
    marginRight: theme.spacing.md,
    backgroundColor: theme.colors.disabled,
  },
  selectorButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    padding: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginBottom: theme.spacing.elderlyMedium,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.elderlyMedium,
    borderRadius: 12,
    width: '48%',
    marginBottom: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  statNumber: {
    fontSize: theme.fonts.elderlyHuge,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  statLabel: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  chartsSection: {
    padding: theme.spacing.elderlyMedium,
  },
  chartContainer: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.elderlyMedium,
    marginBottom: theme.spacing.elderlyMedium,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    alignItems: 'center',
  },
  pieChartWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: theme.spacing.md,
  },
  pieChartInnerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  barChartWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: theme.spacing.md,
  },
  chartTitle: {
    fontSize: theme.fonts.elderlyRegular,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  chartSubtitle: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  noDataText: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  statText: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.elderlyText,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  statisticsContainer: {
    width: '100%',
    marginTop: theme.spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.lightGray,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  statResponseContainer: {
    flex: 2,
    alignItems: 'flex-start',
  },
  statResponseLabel: {
    fontSize: theme.fonts.small,
    color: theme.colors.textSecondary,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statResponseValue: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.elderlyText,
    fontWeight: 'bold',
  },
  statCountContainer: {
    flex: 1,
    alignItems: 'center',
  },
  statCountLabel: {
    fontSize: theme.fonts.small,
    color: theme.colors.textSecondary,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statCountValue: {
    fontSize: theme.fonts.elderlyLarge,
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  statPercentageContainer: {
    flex: 0.8,
    alignItems: 'flex-end',
  },
  statPercentageValue: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.accent,
    fontWeight: 'bold',
    backgroundColor: theme.colors.accent + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  legendContainer: {
    width: '100%',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  legendTitle: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.elderlyText,
    fontWeight: 'bold',
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  legendColorBox: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: theme.spacing.sm,
  },
  legendText: {
    flex: 1,
  },
  legendResponse: {
    fontSize: theme.fonts.elderlyRegular,
    color: theme.colors.elderlyText,
    fontWeight: 'bold',
  },
  legendCount: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  legendPercentage: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.elderlyXLarge,
  },
  emptyStateText: {
    fontSize: theme.fonts.elderlyMedium,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
});

export default ReportsScreen;