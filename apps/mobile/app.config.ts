import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';

/**
 * app.json plus the sign-in providers, which are added only when they are
 * set up (docs/sign-in-providers.md), so a plain checkout builds without them.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const plugins = [...(config.plugins ?? [])];
  const ios = { ...config.ios };

  const googleIosClientId = process.env.EXPO_PUBLIC_LOOPI_GOOGLE_IOS_CLIENT_ID;
  if (googleIosClientId) {
    // "123-abc.apps.googleusercontent.com" → "com.googleusercontent.apps.123-abc"
    const iosUrlScheme = googleIosClientId.split('.').reverse().join('.');
    plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme }]);
  }

  // Sign in with Apple needs a paid Apple Developer membership. Without one,
  // the entitlement Expo adds for the installed package is taken out again,
  // so the app can be signed with a free Apple ID.
  const appleSignIn = process.env.LOOPI_APPLE_SIGN_IN === '1';
  if (appleSignIn) {
    plugins.push('expo-apple-authentication');
    ios.usesAppleSignIn = true;
  }

  const result = {
    ...config,
    name: config.name ?? 'Loopi',
    slug: config.slug ?? 'loopi',
    ios,
    plugins,
  };
  return appleSignIn ? result : withoutAppleSignIn(result);
};

function withoutAppleSignIn(config: ExpoConfig): ExpoConfig {
  return withEntitlementsPlist(config, (mod) => {
    delete mod.modResults['com.apple.developer.applesignin'];
    return mod;
  });
}
