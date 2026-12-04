import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'config/app_config.dart';
import 'storage/key_value_store.dart';

/// Build settings. Tests override it.
final appConfigProvider = Provider<AppConfig>(
  (ref) => AppConfig.fromEnvironment(),
);

/// Secure storage. Tests override it with MemoryKeyValueStore.
final keyValueStoreProvider = Provider<KeyValueStore>(
  (ref) => SecureKeyValueStore(),
);
