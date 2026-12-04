import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'package:loopi/app/app.dart';

void main() {
  const taglines = {'en': 'Hop on. Loop in.', 'bg': 'Качи се. Влез в крачка.'};

  for (final entry in taglines.entries) {
    testWidgets('home screen shows the ${entry.key} tagline', (tester) async {
      await tester.pumpWidget(
        ProviderScope(child: LoopiApp(locale: Locale(entry.key))),
      );
      await tester.pumpAndSettle();

      expect(find.text(entry.value), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }
}
