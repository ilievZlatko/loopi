import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/fakes.dart';

void main() {
  const searchBar = {'en': 'Where to?', 'bg': 'Накъде?'};
  const guest = {'en': 'Continue as guest', 'bg': 'Продължи като гост'};

  for (final entry in searchBar.entries) {
    testWidgets('home screen opens in ${entry.key} for a guest', (
      tester,
    ) async {
      await pumpLoopi(tester, api: FakeAuthApi(), locale: Locale(entry.key));
      await tester.tap(find.text(guest[entry.key]!));
      await tester.pumpAndSettle();

      expect(find.text(entry.value), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }
}
