/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Alterra Primary Palette Tokens
        brand: {
          50: '#F4F6F4',
          100: '#E5EAE5',
          200: '#CBD6CB',
          300: '#AABCA9',
          400: '#8B9F8A',
          500: '#6B7F6B', // Alterra Sage Green (Primary Accent)
          600: '#556855',
          700: '#415141',
          800: '#2E3A32',
          900: '#1B2A26', // Alterra Deep Forest Green
          950: '#14201D',
        },
        forest: {
          50: '#E9EFEB',
          100: '#C9D7CE',
          200: '#A3BBAE',
          300: '#7C9E8C',
          400: '#57806B',
          500: '#1B2A26', // Alterra Deep Forest Green
          600: '#172521',
          700: '#131F1C',
          800: '#0F1816',
          900: '#0B1210',
        },
        ivory: {
          50: '#FCFAF7',
          100: '#F5F1EB',
          200: '#E8E2D9', // Alterra Warm Ivory
          300: '#DDD4C7',
          400: '#CBBFAf',
          500: '#AC9F8E',
          600: '#8D7F6E',
          700: '#6D6050',
          800: '#4C4235',
          900: '#2A241C',
        },
        sage: {
          50: '#F4F6F4',
          100: '#E5EAE5',
          200: '#CBD6CB',
          300: '#AABCA9',
          400: '#8B9F8A',
          500: '#6B7F6B', // Alterra Sage Green
          600: '#556855',
          700: '#415141',
          800: '#2E3A32',
          900: '#1F2722',
        },
        terracotta: {
          50: '#FBF4F1',
          100: '#F5E5DE',
          200: '#EAC9BC',
          300: '#DCAB97',
          400: '#CA8B70',
          500: '#B76E4D', // Alterra Terracotta
          600: '#A15D3E',
          700: '#83482F',
          800: '#673723',
          900: '#4F2B1C',
        },
        'slate-blue': {
          50: '#F2F4F7',
          100: '#E3E7ED',
          200: '#C6CFDC',
          300: '#A4B2C5',
          400: '#6E839E',
          500: '#3E4A5A', // Alterra Slate Blue
          600: '#333D4B',
          700: '#28313D',
          800: '#1F2630',
          900: '#161C24',
        },
        'earth-brown': {
          50: '#F8F6F4',
          100: '#EFECE7',
          200: '#DFD8CE',
          300: '#CBC0B1',
          400: '#B5A593',
          500: '#A18B70', // Alterra Earth Brown
          600: '#8A735A',
          700: '#6F5B46',
          800: '#554534',
          900: '#3C3023',
        },
        // Graceful aliasing of legacy slate/gray/zinc to Warm Ivory and Forest tones
        slate: {
          50: '#F5F1EB',
          100: '#EFEAE1',
          200: 'rgba(27, 42, 38, 0.12)',
          300: '#C8BFB0',
          400: '#8A9690',
          500: '#60716B',
          600: '#4A5B55',
          700: '#344540',
          800: '#23342F',
          900: '#1B2A26',
          950: '#14201D',
        },
        // Semantic Token Bindings
        background: 'var(--bg-main)',
        foreground: 'var(--text-primary)',
        'muted-foreground': 'var(--text-muted)',
        'primary-foreground': '#FFFFFF',
        card: {
          DEFAULT: 'var(--bg-surface)',
          foreground: 'var(--text-primary)',
        },
        surface: {
          DEFAULT: 'var(--bg-surface)',
          elevated: 'var(--bg-surface-elevated)',
        },
        border: 'var(--border-color)',
        muted: {
          DEFAULT: 'var(--bg-surface-elevated)',
          foreground: 'var(--text-muted)',
        },
        primary: {
          DEFAULT: 'var(--color-primary, #6B7F6B)', // Alterra Sage Green
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: 'var(--bg-surface-elevated)',
          foreground: 'var(--text-secondary)',
        },
        accent: {
          DEFAULT: 'var(--color-accent, #B76E4D)', // Alterra Terracotta
          foreground: '#FFFFFF',
        },
        // Standard Alterra Semantic Tokens
        success: {
          DEFAULT: 'var(--color-success, #66856A)',
          foreground: '#FFFFFF',
        },
        warning: {
          DEFAULT: 'var(--color-warning, #C18B49)',
          foreground: '#FFFFFF',
        },
        danger: {
          DEFAULT: 'var(--color-danger, #B85D55)',
          foreground: '#FFFFFF',
        },
        info: {
          DEFAULT: 'var(--color-info, #66899A)',
          foreground: '#FFFFFF',
        },
        neutral: {
          DEFAULT: 'var(--color-neutral, #8C9188)',
          foreground: '#FFFFFF',
        },
        // Legacy electric mappings gracefully aliased to palette
        electric: {
          indigo: '#6B7F6B',
          violet: '#3E4A5A',
          purple: '#B76E4D',
          cyan: '#3E4A5A',
          emerald: '#6B7F6B',
          amber: '#B76E4D',
          rose: '#A15D3E',
        },
        // Dynamic Semantic Dark Mode Surfaces (Reads Centralized CSS Custom Properties)
        dark: {
          bg: 'var(--bg-main, #111B18)',
          card: 'var(--bg-surface, #1B2A26)',
          surface: 'var(--bg-surface, #1B2A26)',
          elevated: 'var(--bg-surface-elevated, #22332E)',
          border: 'var(--border-color, rgba(232, 226, 217, 0.12))',
          hover: 'var(--border-hover, rgba(232, 226, 217, 0.16))',
          text: {
            primary: 'var(--text-primary, #E8E2D9)',
            secondary: 'var(--text-secondary, #C8C0B2)',
            muted: 'var(--text-muted, #968F83)',
          },
        },
        // Dynamic Semantic Light Mode Surfaces (Reads Centralized CSS Custom Properties)
        light: {
          bg: 'var(--bg-main, #F5F3ED)',
          card: 'var(--bg-surface, #FFFDF8)',
          surface: 'var(--bg-surface, #FFFDF8)',
          elevated: 'var(--bg-surface-elevated, #ECE8DF)',
          border: 'var(--border-color, rgba(27, 42, 38, 0.10))',
          hover: 'var(--border-hover, rgba(107, 127, 107, 0.16))',
          text: {
            primary: 'var(--text-primary, #1B2A26)',
            secondary: 'var(--text-secondary, #3D4E49)',
            muted: 'var(--text-muted, #60716B)',
          },
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        'xs': '0.25rem',
        'sm': '0.375rem',
        'md': '0.5rem',
        'lg': '0.625rem',
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        'subtle': '0 2px 10px -1px rgba(27, 42, 38, 0.06), 0 1px 3px 0 rgba(27, 42, 38, 0.03)',
        'card': '0 4px 20px -2px rgba(27, 42, 38, 0.08), 0 0 1px 1px rgba(27, 42, 38, 0.04)',
        'floating': '0 20px 40px -15px rgba(27, 42, 38, 0.16), 0 0 1px 1px rgba(27, 42, 38, 0.06)',
        'floating-dark': '0 24px 48px -12px rgba(10, 18, 15, 0.85), 0 0 0 1px rgba(232, 226, 217, 0.10)',
        'glow-sm': '0 0 15px -3px rgba(107, 127, 107, 0.35)',
        'glow-md': '0 0 25px -5px rgba(107, 127, 107, 0.4), 0 0 10px -3px rgba(183, 110, 77, 0.25)',
        'glow-lg': '0 0 35px -5px rgba(107, 127, 107, 0.45), 0 0 15px -3px rgba(62, 74, 90, 0.3)',
        'glow-terracotta': '0 0 20px -3px rgba(183, 110, 77, 0.35)',
      },
      animation: {
        'pulse-subtle': 'pulseSubtle 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.65' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-5px)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
