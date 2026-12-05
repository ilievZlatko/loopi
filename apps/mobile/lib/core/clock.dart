import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Returns the current time. Tests override [clockProvider] with a fixed one.
typedef Clock = DateTime Function();

final clockProvider = Provider<Clock>((ref) => DateTime.now);

/// The current time, ticking every few seconds so countdowns stay fresh.
final nowProvider = StreamProvider<DateTime>((ref) async* {
  final clock = ref.watch(clockProvider);
  yield clock();
  yield* Stream.periodic(const Duration(seconds: 10), (_) => clock());
});

/// The current time to the minute. Changes once a minute, so providers that
/// watch it reload once a minute rather than on every tick.
final currentMinuteProvider = Provider<DateTime>((ref) {
  final now = ref.watch(nowProvider).value ?? ref.read(clockProvider)();
  final ms = now.millisecondsSinceEpoch;
  return DateTime.fromMillisecondsSinceEpoch(ms - ms % 60000, isUtc: true);
});
