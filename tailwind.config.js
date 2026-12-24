/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Remap slate to zinc so existing slate-* utility classes have ZERO blue tint
        slate: {
          50: '#fafafa',
          100: '#f4f4f5',
          200: '#e4e4e7',
          300: '#d4d4d8',
          400: '#a1a1aa',
          500: '#71717a',
          600: '#52525b',
          700: '#3f3f46',
          800: '#27272a',
          900: '#18181b',
          950: '#09090b',
        },
        dark: {
          bg: '#09090b',
          card: '#121214',
          border: '#27272a',
          hover: '#18181b',
        },
        light: {
          bg: '#f4f4f5',
          card: '#ffffff',
          border: '#e4e4e7',
          hover: '#f4f4f5',
        },
        navy: {
          950: '#09090b',
          900: '#121214',
          800: '#18181b',
          700: '#27272a',
        },
        brand: {
          blue: '#2563eb',
          emerald: '#10b981',
          amber: '#f59e0b',
          rose: '#f43f5e',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Consolas', 'monospace']
      },
    },
  },
  plugins: [],
}
