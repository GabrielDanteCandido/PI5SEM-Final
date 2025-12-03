export const theme = {
  colors: {
    // Cores melhoradas baseadas na sugestão do usuário
    primary: '#2E7D32', // Verde mais escuro e elegante
    secondary: '#4A90E2', // Azul do ícone
    tertiary: '#F57C00', // Laranja para CTAs
    accent: '#A5D6A7', // Verde claro para destaques
    background: '#FFFFFF',
    surface: '#F8F9FA',
    text: '#424242', // Cinza escuro
    textSecondary: '#6C757D',
    error: '#DC3545',
    success: '#2E7D32', // Verde principal para sucesso
    warning: '#FFC107',
    disabled: '#E0E0E0', // Cinza claro
    // Cores para idosos - com a nova paleta melhorada
    elderlyPrimary: '#2E7D32', // Verde escuro principal
    elderlySecondary: '#F57C00', // Laranja para CTAs importantes
    elderlyAccent: '#A5D6A7', // Verde claro para destaques suaves
    elderlyBackground: '#FFFFFF', // Branco puro
    elderlyText: '#424242', // Cinza escuro para ótimo contraste
    elderlyTextLight: '#FFFFFF', // Texto branco para botões coloridos
    elderlyBorder: '#E0E0E0', // Cinza claro para bordas
  },
  
  fonts: {
    // Tamanhos ajustados para telas móveis
    tiny: 12,
    small: 14,
    regular: 16,
    medium: 18,
    large: 20,
    xlarge: 22,
    xxlarge: 24,
    huge: 26,
    // Tamanhos específicos para idosos - reduzidos
    elderlySmall: 16,
    elderlyRegular: 18,
    elderlyMedium: 20,
    elderlyLarge: 22,
    elderlyHuge: 24,
  },
  
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    // Espaçamentos ajustados para idosos
    elderlySmall: 8,
    elderlyMedium: 12,
    elderlyLarge: 16,
    elderlyXLarge: 20,
  },
  
  borderRadius: {
    small: 4,
    medium: 8,
    large: 12,
    xlarge: 16,
    round: 50,
  },
  
  // Tamanhos mínimos para elementos tocáveis (WCAG recomenda 44x44)
  touchableSize: {
    small: 44,
    medium: 48,
    large: 56,
    elderly: 60, // Reduzido de 80 para 60
  },
  
  shadow: {
    small: {
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 4,
    },
    large: {
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 6,
      },
      shadowOpacity: 0.2,
      shadowRadius: 6,
      elevation: 6,
    },
  },
};