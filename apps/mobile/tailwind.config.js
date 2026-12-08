/** @type {import('tailwindcss').Config} */
const color = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: color('primary'),
        'primary-text': color('primary-text'),
        'primary-soft': color('primary-soft'),
        lime: color('lime'),
        'on-lime': color('on-lime'),
        coral: color('coral'),
        danger: color('danger'),
        ink: color('ink'),
        text: color('text'),
        'text-muted': color('text-muted'),
        bg: color('bg'),
        surface: color('surface'),
        field: color('field'),
        line: color('line'),
        logo: color('logo'),
      },
      fontFamily: {
        // Nunito, loaded in the root layout. React Native needs one family per weight.
        nunito: ['Nunito_500Medium'],
        'nunito-semibold': ['Nunito_600SemiBold'],
        'nunito-bold': ['Nunito_700Bold'],
        'nunito-extrabold': ['Nunito_800ExtraBold'],
        'nunito-black': ['Nunito_900Black'],
      },
      borderRadius: {
        field: '18px',
        control: '20px',
        card: '24px',
        sheet: '32px',
      },
    },
  },
  plugins: [],
};
