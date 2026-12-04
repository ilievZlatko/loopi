/// A Loopi account, as the API returns it.
class User {
  const User({
    required this.id,
    required this.role,
    required this.locale,
    this.email,
    this.displayName,
  });

  factory User.fromJson(Map<String, dynamic> json) => User(
    id: json['id'] as String,
    email: json['email'] as String?,
    displayName: json['display_name'] as String?,
    role: json['role'] as String? ?? 'rider',
    locale: json['locale'] as String? ?? 'en',
  );

  final String id;
  final String? email;
  final String? displayName;
  final String role;
  final String locale;

  /// What to call the user: their name, else their email.
  String? get label => displayName ?? email;

  Map<String, dynamic> toJson() => {
    'id': id,
    'email': email,
    'display_name': displayName,
    'role': role,
    'locale': locale,
  };
}
