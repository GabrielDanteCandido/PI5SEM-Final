import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ElderlyButton from '../components/ElderlyButton';
import ElderlyInput from '../components/ElderlyInput';
import { theme } from '../styles/theme';
import { registerUser } from '../database/firebaseDatabase';

const RegisterScreen = ({ navigation }) => {
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};
    
    if (!fullName.trim()) {
      newErrors.fullName = 'Por favor, digite seu nome completo';
    } else if (fullName.trim().length < 3) {
      newErrors.fullName = 'Nome deve ter pelo menos 3 caracteres';
    }
    
    if (!password) {
      newErrors.password = 'Por favor, digite uma senha';
    } else if (password.length < 6) {
      newErrors.password = 'Senha deve ter pelo menos 6 caracteres';
    }
    
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Por favor, confirme sua senha';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Senhas não coincidem';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const generateUsername = (name) => {
    return name.toLowerCase().replace(/\s+/g, '');
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      // Gerar username baseado no nome (sem números aleatórios)
      const username = fullName.trim()
        .toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // Remove acentos
        .replace(/[^a-z0-9]/g, '') // Remove caracteres especiais e espaços
        .substring(0, 30); // Limita a 30 caracteres
      
      // Criar email baseado no username
      const email = `${username}@vivamais.com`;
      
      const result = await registerUser(username, fullName.trim(), email, password, 'user');
      
      if (result.success) {
        Alert.alert(
          'Cadastro Realizado com Sucesso!',
          `Seu usuário foi criado com sucesso!\n\n` +
          `👤 Nome: ${fullName}\n` +
          `🎯 Username para login: "${result.user.username}"\n` +
          `� Email: ${result.user.email}\n\n` +
          `💡 Use o USERNAME acima para fazer login no aplicativo.\n\n` +
          `✅ Agora você já pode fazer login!`,
          [
            {
              text: 'Entendi, fazer login agora',
              onPress: () => {
                navigation.goBack();
                // Opcional: pré-preencher o usuário na tela de login
                navigation.navigate('Login', { prefilledUsername: result.username });
              }
            }
          ]
        );
      } else {
        Alert.alert(
          'Erro no Cadastro',
          result.error || 'Não foi possível criar sua conta. Tente novamente.',
          [{ text: 'OK', style: 'default' }]
        );
      }
    } catch (error) {
      Alert.alert(
        'Erro',
        'Ocorreu um erro ao tentar criar sua conta. Tente novamente.',
        [{ text: 'OK', style: 'default' }]
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerContainer}>
            <View style={styles.logoContainer}>
              <Image 
                source={require('../../assets/logo-sem-fundo.png')} 
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.title}>Criar Nova Conta</Text>
            <Text style={styles.subtitle}>Cadastre-se para usar o aplicativo</Text>
          </View>

          <View style={styles.formContainer}>
            <Text style={styles.welcomeText}>Bem-vindo!</Text>
            <Text style={styles.instructionText}>
              Preencha os dados abaixo para criar sua conta
            </Text>

            <ElderlyInput
              label="Nome Completo"
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                if (errors.fullName) {
                  setErrors({ ...errors, fullName: '' });
                }
              }}
              placeholder="Digite seu nome completo"
              error={errors.fullName}
              editable={!loading}
            />

            {fullName.trim() && (
              <View style={styles.usernamePreview}>
                <Text style={styles.usernameLabel}>Seu usuário será:</Text>
                <Text style={styles.usernameText}>"{generateUsername(fullName.trim())}"</Text>
              </View>
            )}

            <ElderlyInput
              label="Senha"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) {
                  setErrors({ ...errors, password: '' });
                }
              }}
              placeholder="Digite uma senha"
              error={errors.password}
              secureTextEntry
              editable={!loading}
            />

            <ElderlyInput
              label="Confirmar Senha"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) {
                  setErrors({ ...errors, confirmPassword: '' });
                }
              }}
              placeholder="Digite a senha novamente"
              error={errors.confirmPassword}
              secureTextEntry
              editable={!loading}
            />

            <ElderlyButton
              title="CRIAR CONTA"
              onPress={handleRegister}
              loading={loading}
              style={styles.registerButton}
            />

            <ElderlyButton
              title="Já tenho conta - Fazer Login"
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            />
          </View>

          <View style={styles.infoContainer}>
            <Text style={styles.infoText}>
              💡 Seu usuário será gerado automaticamente baseado no seu nome
            </Text>
            <Text style={styles.infoText}>
              🔒 Sua senha deve ter pelo menos 4 caracteres
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.elderlyBackground,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  headerContainer: {
    alignItems: 'center',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    ...theme.shadow.large,
    borderWidth: 3,
    borderColor: theme.colors.primary,
  },
  logo: {
    width: 80,
    height: 80,
  },
  title: {
    fontSize: theme.fonts.elderlyLarge,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  formContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  welcomeText: {
    fontSize: theme.fonts.elderlyMedium,
    fontWeight: 'bold',
    color: theme.colors.elderlyText,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  instructionText: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  usernamePreview: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.medium,
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  usernameLabel: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  usernameText: {
    fontSize: theme.fonts.elderlyRegular,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  registerButton: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.primary,
  },
  backButton: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.disabled,
  },
  infoContainer: {
    marginTop: theme.spacing.xl,
    alignItems: 'center',
  },
  infoText: {
    fontSize: theme.fonts.elderlySmall,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
});

export default RegisterScreen;