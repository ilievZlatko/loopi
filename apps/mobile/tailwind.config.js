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
        accent: color('accent'),
        'on-accent': color('on-accent'),
        cta: color('cta'),
        'on-cta': color('on-cta'),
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
        // Inter, loaded in the root layout. React Native needs one family per weight.
        'inter-light': ['Inter_300Light'],
        inter: ['Inter_400Regular'],
        'inter-medium': ['Inter_500Medium'],
        'inter-semibold': ['Inter_600SemiBold'],
        // Only the "loopi" wordmark: rounded and playful.
        wordmark: ['Nunito_900Black'],
      },
      borderRadius: {
        tile: '12px',
        inner: '16px',
        field: '18px',
        control: '20px',
        card: '28px',
        sheet: '32px',
      },
    },
  },
  plugins: [],
};
