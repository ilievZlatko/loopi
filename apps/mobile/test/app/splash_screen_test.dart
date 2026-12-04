import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/app/splash_screen.dart';
import 'package:loopi/design/components/loopi_logo.dart';
import 'package:loopi/design/theme.dart';
import 'package:loopi/l10n/app_localizations.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  Future<void> pumpSplash(
    WidgetTester tester, {
    Locale locale = const Locale('en'),
    bool reduceMotion = false,
    Brightness brightness = Brightness.light,
  }) => tester.pumpWidget(
    MaterialApp(
      theme: loopiTheme(brightness),
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: const [
        AppLocalizations.delegate,
        ...GlobalMaterialLocalizations.delegates,
      ],
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(disableAnimations: reduceMotion),
        child: child!,
      ),
      home: const SplashScreen(),
    ),
  );

  double markProgress(WidgetTester tester) =>
      tester.widget<LoopiMark>(find.byType(LoopiMark)).progress;

  testWidgets('shows the tagline and footer in English and Bulgarian', (
    tester,
  ) async {
    await pumpSplash(tester);
    expect(find.text('Hop on. Loop in.'), findsOneWidget);
    expect(find.text('Portfolio demo · Varna'), findsOneWidget);
    expect(find.bySemanticsLabel('Loopi. Hop on. Loop in.'), findsOneWidget);

    await pumpSplash(tester, locale: const Locale('bg'));
    expect(find.text('Качи се. Влез в крачка.'), findsOneWidget);
    expect(find.text('Портфолио демо · Варна'), findsOneWidget);
  });

  testWidgets('the mark draws itself within the animation time', (
    tester,
  ) async {
    await pumpSplash(tester);
    expect(markProgress(tester), 0);

    await tester.pump(SplashScreen.animation ~/ 2);
    expect(markProgress(tester), inExclusiveRange(0, 1));

    await tester.pump(SplashScreen.animation);
    expect(markProgress(tester), 1);
  });

  testWidgets('reduce motion shows the finished mark at once', (tester) async {
    await pumpSplash(tester, reduceMotion: true);
    await tester.pump();
    expect(markProgress(tester), 1);
    expect(tester.hasRunningAnimations, isFalse);
  });

  testWidgets('renders in the dark theme', (tester) async {
    await pumpSplash(tester, brightness: Brightness.dark);
    await tester.pumpAndSettle();
    expect(find.byType(LoopiWordmark), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
