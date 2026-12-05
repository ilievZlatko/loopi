import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/features/explore/data/location.dart';
import 'package:material_ui/material_ui.dart';

import '../../helpers/fakes.dart';

void main() {
  Future<void> openAsGuest(
    WidgetTester tester, {
    FakeLocationService? location,
    Locale locale = const Locale('en'),
  }) async {
    await pumpLoopi(
      tester,
      api: FakeAuthApi(),
      location: location,
      locale: locale,
    );
    await tester.tap(
      find.text(
        locale.languageCode == 'bg'
            ? 'Продължи като гост'
            : 'Continue as guest',
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('home shows the search bar, places and sample departures', (
    tester,
  ) async {
    await openAsGuest(tester);

    expect(find.text('Where to?'), findsOneWidget);
    expect(find.text('From the city centre'), findsOneWidget);
    expect(find.text('Home'), findsOneWidget);
    expect(find.text('Departures in the centre'), findsOneWidget);
    expect(find.text('Sample times'), findsOneWidget);
    expect(find.text('→ Central Post'), findsOneWidget);
    expect(
      find.bySemanticsLabel(RegExp(r'^Line 9 to Central Post, from Cathedral')),
      findsOneWidget,
    );
    expect(find.text('Cathedral'), findsWidgets);
    expect(tester.takeException(), isNull);
  });

  testWidgets('my location shows walking times to nearby stops', (
    tester,
  ) async {
    final location = FakeLocationService();
    await openAsGuest(tester, location: location);

    await tester.tap(find.byTooltip('My location'));
    await tester.pumpAndSettle();

    expect(location.requests, 1);
    expect(find.text('Nearby departures'), findsOneWidget);
    expect(find.text('From my location'), findsOneWidget);
    expect(find.text('Cathedral · 1 min walk'), findsWidgets);
  });

  testWidgets('a lasting refusal offers Settings', (tester) async {
    final location = FakeLocationService()
      ..accessNow = LocationAccess.deniedForever;
    await openAsGuest(tester, location: location);

    await tester.tap(find.byTooltip('My location'));
    await tester.pumpAndSettle();
    expect(
      find.text("Loopi can't see your location. You can allow it in Settings."),
      findsOneWidget,
    );

    await tester.tap(find.text('Settings'));
    await tester.pumpAndSettle();
    expect(location.appSettingsOpened, 1);
  });

  testWidgets('features still to come say so', (tester) async {
    await openAsGuest(tester);

    await tester.tap(find.text('Where to?'));
    await tester.pumpAndSettle();
    expect(
      find.text('Journey planning arrives in the next phase.'),
      findsOneWidget,
    );
  });

  testWidgets('the tabs switch screens', (tester) async {
    await openAsGuest(tester);

    await tester.tap(find.text('Tickets'));
    await tester.pumpAndSettle();
    expect(find.text('No tickets yet'), findsOneWidget);

    await tester.tap(find.text('Lines'));
    await tester.pumpAndSettle();
    expect(find.text('Lines are on their way'), findsOneWidget);

    await tester.tap(find.text('Explore'));
    await tester.pumpAndSettle();
    expect(find.text('Where to?'), findsOneWidget);
  });

  testWidgets('home in Bulgarian, dark theme', (tester) async {
    tester.platformDispatcher.platformBrightnessTestValue = Brightness.dark;
    addTearDown(tester.platformDispatcher.clearPlatformBrightnessTestValue);
    await openAsGuest(tester, locale: const Locale('bg'));

    expect(find.text('Накъде?'), findsOneWidget);
    expect(find.text('→ Централна поща'), findsOneWidget);
    expect(find.text('Разгледай'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
