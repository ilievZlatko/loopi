import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/fakes.dart';

void main() {
  const taglines = {'en': 'Hop on. Loop in.', 'bg': 'Качи се. Влез в крачка.'};
  const guest = {'en': 'Continue as guest', 'bg': 'Продължи като гост'};

  for (final entry in taglines.entries) {
    testWidgets('home screen shows the ${entry.key} tagline to a guest', (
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
