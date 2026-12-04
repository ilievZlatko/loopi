import 'package:flutter_test/flutter_test.dart';
import 'package:loopi/core/storage/key_value_store.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/fakes.dart';

void main() {
  const taglines = {'en': 'Hop on. Loop in.', 'bg': 'Качи се. Влез в крачка.'};

  for (final entry in taglines.entries) {
    testWidgets('home screen shows the ${entry.key} tagline to a guest', (
      tester,
    ) async {
      await pumpLoopi(
        tester,
        api: FakeAuthApi(),
        store: MemoryKeyValueStore({'auth.guest': 'true'}),
        locale: Locale(entry.key),
      );

      expect(find.text(entry.value), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }
}
